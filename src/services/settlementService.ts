import { prisma } from '../lib/prisma';
import { MarketStatus, EventType, ReviewStatus, OrderSide, UserChoice } from '../types/enums';
import { alignToTick, getTickSize, generateMMFiveBidsAndAsks, generateMMLevelOrders } from '../utils/validatePrice';
import { getTaipeiTime } from '../utils/marketHours';

const WARNING_LINE = 10;          // 警戒線
const NO_DIVIDEND_NV_LINE = 8.0;  // 淨值未達 8.0 則當週不參與除息
const MIN_VALUE = 0.1;            // 淨值/價格最低值

/**
 * Acquire a row-level lock on a CpPairs row to defend against late-arriving transactions.
 * Postgres/MySQL will execute SELECT ... FOR UPDATE. SQLite will execute a dummy update to force a write/reserved lock.
 */
async function lockCpPairRow(tx: any, pairId: string) {
  const provider = (prisma as any)._activeProvider;
  
  if (provider === 'postgresql' || provider === 'postgres') {
    await tx.$executeRawUnsafe(`SELECT 1 FROM "CpPairs" WHERE "id" = $1 FOR UPDATE`, pairId);
  } else if (provider === 'mysql') {
    await tx.$executeRawUnsafe(`SELECT 1 FROM CpPairs WHERE id = ? FOR UPDATE`, pairId);
  } else {
    // For SQLite, perform a dummy update to immediately lock the row
    await tx.cpPairs.update({
      where: { id: pairId },
      data: { updatedAt: new Date() }
    });
  }
}

/**
 * Acquire an exclusive row-level lock on SystemConfig (id = 1) to prevent concurrent settlement/rollover.
 */
async function lockSystemConfigRow(tx: any) {
  const provider = (prisma as any)._activeProvider;
  if (provider === 'postgresql' || provider === 'postgres') {
    await tx.$executeRawUnsafe(`SELECT 1 FROM "SystemConfig" WHERE "id" = 1 FOR UPDATE`);
  } else if (provider === 'mysql') {
    await tx.$executeRawUnsafe(`SELECT 1 FROM SystemConfig WHERE id = 1 FOR UPDATE`);
  } else {
    // For SQLite, perform a dummy update to immediately lock the row
    await tx.systemConfig.update({
      where: { id: 1 },
      data: { id: 1 }
    });
  }
}

/**
 * Expire all pending orders in the OrderBook for a given trading pair.
 * No database refunds are needed because order placement does not deduct balance/shares from the database.
 */
async function expireAndRefundOrders(tx: any, pairId: string) {
  // Delete all orders for this pair
  await tx.orderBook.deleteMany({
    where: { pairId }
  });
}

/**
 * 部署影子造市商（Market Maker）委託單 - 依據玩家持股比例或警戒模式執行控盤演算法
 */
async function deployMarketMakerOrders(tx: any, pair: any, openingPrice: number, alertPairIds: string[]) {
  // 1. 全面撤銷對應交易對舊的造市委託單
  await tx.orderBook.deleteMany({
    where: {
      pairId: pair.id,
      userId: 'MARKET_MAKER'
    }
  });

  // 確保造市商帳號存在且有足額資金
  await tx.userAccount.upsert({
    where: { userId: 'MARKET_MAKER' },
    update: {},
    create: { userId: 'MARKET_MAKER', balance: 999999999.0 }
  });

  // 確保造市商在 UserPortfolios 中擁有該組合的持股紀錄（預設 500,000 股），確保掛出賣單時可交割
  const mmPortfolio = await tx.userPortfolios.findUnique({
    where: {
      userId_pairId: {
        userId: 'MARKET_MAKER',
        pairId: pair.id,
      }
    }
  });

  let mmCurrentShares = 0;
  if (!mmPortfolio) {
    await tx.userPortfolios.create({
      data: {
        userId: 'MARKET_MAKER',
        pairId: pair.id,
        shares_owned: BigInt(500000),
        average_cost: openingPrice || 100.0,
        initial_choice: UserChoice.CASH_ONLY,
      }
    });
    mmCurrentShares = 500000;
  } else {
    // 依規則：耗盡後不自動補足，尊重現有剩餘持股
    mmCurrentShares = Number(mmPortfolio.shares_owned);
  }

  const isAlertMode = alertPairIds.includes(pair.id);

  if (isAlertMode) {
    // ── 進入 國家隊（Alert Mode 警戒模式）：【遵守漲停限制 ── 漲停板向下 5 檔階梯式佈單】 ──
    const nvThreshold = parseFloat((pair.netValue * 0.10).toFixed(2));
    // 計算漲停價 (+20% limit up) 並對齊 Tick Size
    const limitUpPrice = alignToTick(openingPrice * 1.20);

    console.log(`[🚨 國家隊 AlertMode] ${pair.id} 股價/跌停低於淨值 10% 門檻 ${nvThreshold.toFixed(2)} (淨值: ${pair.netValue.toFixed(2)})，啟動國家隊強勢拉抬護盤！開盤基準價: ${openingPrice.toFixed(2)}，漲停上限 LimitUp: ${limitUpPrice.toFixed(2)}`);

    // 取得國家隊（造市商）可用資金
    const mmAccount = await tx.userAccount.findUnique({
      where: { userId: 'MARKET_MAKER' }
    });
    const totalMMCash = mmAccount ? Number(mmAccount.balance) : 999999999.0;
    
    // 依據觸發國家隊護盤的交易對總數，平均分配可用護盤資金
    const alertCount = Math.max(1, alertPairIds.length);
    const allocatedCash = totalMMCash / alertCount;

    // 計算漲停價 ($P_1$) 以及漲停價向下延伸的 4 檔價格 ($P_2, P_3, P_4, P_5$)
    const prices: number[] = [];
    let currentP = limitUpPrice;
    prices.push(currentP);

    for (let i = 0; i < 4; i++) {
      const tick = getTickSize(currentP);
      currentP = alignToTick(Math.max(0.01, currentP - tick));
      prices.push(currentP);
    }

    // 資金分配比例：漲停價 ($P_1$) 佈最多 (80% 資金)，其餘 4 檔各佈約 5% 資金 (合計 20%)
    const ratios = [0.80, 0.05, 0.05, 0.05, 0.05];

    let deployedCount = 0;
    for (let i = 0; i < prices.length; i++) {
      const targetPrice = prices[i];
      const targetRatio = ratios[i];
      const cashForPrice = allocatedCash * targetRatio;
      const vol = Math.floor(cashForPrice / targetPrice);

      if (vol > 0) {
        await tx.orderBook.create({
          data: {
            userId: 'MARKET_MAKER',
            pairId: pair.id,
            side: OrderSide.BUY,
            price: targetPrice,
            volume: vol
          }
        });
        deployedCount++;
      }
    }

    console.log(`[🤖 國家隊 MarketMaker] ${pair.id} 成功部署漲停限制防線：漲停價 ${limitUpPrice.toFixed(2)} 佈最多 (80% 資金)，向下 4 檔各佈約 5% 資金，共掛入 ${deployedCount} 檔護盤買單。`);
    return;
  }

  // 2. 計算「當前交易對的玩家總持股比例 = 玩家總股數 / 全市場發行總股數」
  const portfolioSum = await tx.userPortfolios.aggregate({
    where: {
      pairId: pair.id,
      userId: { notIn: ['MARKET_MAKER', 'SYSTEM'] }
    },
    _sum: {
      shares_owned: true
    }
  });
  const playerShares = Number(portfolioSum._sum.shares_owned || BigInt(0));
  const totalShares = Number(pair.total_shares || BigInt(1000000));
  const ratio = playerShares / totalShares;

  console.log(`[🤖 MarketMaker] ${pair.id} 進行盤前驚醒。玩家總股數: ${playerShares}, 全市場發行總股數: ${totalShares}, 持股比例: ${(ratio * 100).toFixed(2)}%`);

  // 3. 依據玩家持股數執行 MMlevelrule 7 階段造市控盤演算法
  const plan = generateMMLevelOrders(openingPrice, playerShares);

  // 部署買單
  let deployedBids = 0;
  for (const b of plan.bids) {
    if (b.volume > 0 && b.price > 0) {
      await tx.orderBook.create({
        data: {
          userId: 'MARKET_MAKER',
          pairId: pair.id,
          side: OrderSide.BUY,
          price: b.price,
          volume: b.volume
        }
      });
      deployedBids++;
    }
  }

  // 部署賣單（受造市商持股庫存限制，耗盡為止不透支）
  let availableToSell = mmCurrentShares;
  let deployedAsks = 0;
  for (const a of plan.asks) {
    if (availableToSell <= 0) break;
    const sellVol = Math.min(a.volume, availableToSell);
    if (sellVol > 0 && a.price > 0) {
      await tx.orderBook.create({
        data: {
          userId: 'MARKET_MAKER',
          pairId: pair.id,
          side: OrderSide.SELL,
          price: a.price,
          volume: sellVol
        }
      });
      availableToSell -= sellVol;
      deployedAsks++;
    }
  }

  console.log(`[🤖 MarketMaker] ${pair.id} 啟動【${plan.levelName}】(玩家已持股: ${playerShares} 股)：成功掛出 ${deployedBids} 檔買單、${deployedAsks} 檔賣單。`);
}

export interface SettlementServiceResult {
  actionExecuted: 'settle' | 'rollover' | 'none';
  results: any[];
  delistedPairs?: string[];
  message: string;
}

/**
 * Main service to handle either daily close price inheritance (rollover) or Sunday dividend settlement.
 */
export async function runDailyRolloverOrSettlement(options?: {
  forceAction?: 'settle' | 'rollover';
  targetDate?: Date;
}): Promise<SettlementServiceResult> {
  const now = options?.targetDate || new Date();
  const tzTime = getTaipeiTime(now);

  // Monday Guard: Monday is a trading holiday. Automatic rollover/settlement occurs on Tuesday 18:30.
  if (tzTime.dayOfWeek === 1 && !options?.forceAction) {
    console.log('[Rollover/Settlement] Skipping: Monday is a trading holiday; rollover/settlement is scheduled for Tuesday 18:30.');
    return {
      actionExecuted: 'none' as any,
      results: [],
      message: 'Monday is a trading holiday; rollover/settlement is scheduled for Tuesday 18:30.'
    };
  }

  // Determine the logical trading day ending.
  const logicalDayOfWeek = (tzTime.dayOfWeek - 1 + 7) % 7;

  // Determine action:
  // 0 is Sunday. End of Sunday logical day (Sunday 24:00 / Monday 00:00) = Weekly Settlement.
  // Other days (Tuesday to Sunday close) = Daily Rollover.
  let action: 'settle' | 'rollover' = 'rollover';

  if (options?.forceAction) {
    action = options.forceAction;
  } else {
    // Automatic execution: check if admin manually staged dividend settlement
    const config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
    if (config?.pendingDividendSettle) {
      action = 'settle';
    } else {
      action = 'rollover';
    }
  }

  // Guard against duplicate settlement（無論自動或手動觸發皆適用）
  if (action === 'settle') {
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    const recentSettlement = await prisma.settlementLog.findFirst({
      where: { createdAt: { gte: fortyEightHoursAgo } },
      orderBy: { createdAt: 'desc' }
    });
    if (recentSettlement) {
      const hoursSinceLastSettlement = (now.getTime() - recentSettlement.createdAt.getTime()) / (1000 * 60 * 60);
      console.log(`[Settlement] Skipping: last settlement was ${hoursSinceLastSettlement.toFixed(1)} hours ago (< 48h guard).`);
      return {
        actionExecuted: 'none' as any,
        results: [],
        message: `Settlement skipped: already settled ${hoursSinceLastSettlement.toFixed(1)} hours ago.`
      };
    }
  }

  // 維護：清理過期或已使用的密碼重設 Token（防止資料庫堆積）
  try {
    const deleted = await prisma.passwordResetToken.deleteMany({
      where: { OR: [{ used: true }, { expiresAt: { lt: now } }] },
    });
    if (deleted.count > 0) {
      console.log(`[Settlement] Cleaned up ${deleted.count} expired/used password reset tokens.`);
    }
  } catch (e) {
    console.warn('[Settlement] Failed to cleanup password reset tokens:', e);
  }

  if (action === 'rollover') {
    // ── Scenario 1: Weekday Rollover (Tue-Sat 24:00) ──
    const results = await prisma.$transaction(async (tx) => {
      // Lock SystemConfig row to prevent concurrent rollover execution
      await lockSystemConfigRow(tx);

      const pairs = await tx.cpPairs.findMany({
        where: { status: { not: MarketStatus.DELISTED }, id: { not: 'hololive' } }
      });

      const rolloverLogs = [];

      for (const pair of pairs) {
        // Lock row to prevent race conditions
        await lockCpPairRow(tx, pair.id);

        // Fetch latest state after lock
        const latestPair = await tx.cpPairs.findUnique({
          where: { id: pair.id }
        });
        if (!latestPair) continue;

        const closingPrice = latestPair.currentPrice;

        // Expire all pending orders first
        await expireAndRefundOrders(tx, pair.id);

        // 永久保留真實玩家交易紀錄（供還原成本與持股週期計算使用），僅清理 30 天前的測試機器人／造市商內部交易
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        await tx.trades.deleteMany({
          where: {
            pairId: pair.id,
            createdAt: { lt: thirtyDaysAgo },
            AND: [
              { OR: [{ buyerId: { startsWith: 'TEST_BOT_' } }, { buyerId: 'MARKET_MAKER' }] },
              { OR: [{ sellerId: { startsWith: 'TEST_BOT_' } }, { sellerId: 'MARKET_MAKER' }] },
            ],
          },
        });

        // Write closingPrice directly to currentPrice, openingPrice, last_close_price and next_open_price, and reset todayOpenPrice
        await tx.cpPairs.update({
          where: { id: pair.id },
          data: {
            currentPrice: closingPrice,
            openingPrice: closingPrice,
            last_close_price: closingPrice,
            next_open_price: closingPrice,
            todayOpenPrice: null
          }
        });

        rolloverLogs.push({
          pairId: pair.id,
          closingPrice,
          openingPrice: latestPair.openingPrice
        });
      }

      return rolloverLogs;
    }, { timeout: 15000 });

    return {
      actionExecuted: 'rollover',
      results,
      message: `Daily close price inheritance (rollover) completed successfully for ${results.length} pairs.`
    };
  } else {
    // ── Scenario 2: Sunday Settlement (Sun 24:00) ──
    const result = await prisma.$transaction(async (tx) => {
      // 1. Acquire exclusive lock on SystemConfig to serialize concurrent settlements
      await lockSystemConfigRow(tx);

      // 2. Atomic In-Transaction Idempotency Guard: Check if settlement already executed in the last 48 hours
      const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
      const recentSettlement = await tx.settlementLog.findFirst({
        where: { createdAt: { gte: fortyEightHoursAgo } },
        orderBy: { createdAt: 'desc' }
      });

      if (recentSettlement) {
        const hoursSinceLastSettlement = (now.getTime() - recentSettlement.createdAt.getTime()) / (1000 * 60 * 60);
        console.log(`[Settlement] Aborting inside transaction: already settled ${hoursSinceLastSettlement.toFixed(1)} hours ago (< 48h guard).`);
        await tx.systemConfig.update({
          where: { id: 1 },
          data: { pendingDividendSettle: false }
        });
        return { aborted: true, reason: `Settlement skipped: already settled ${hoursSinceLastSettlement.toFixed(1)} hours ago.` };
      }

      const pairs = await tx.cpPairs.findMany({
        where: { status: { not: MarketStatus.DELISTED }, id: { not: 'hololive' } }
      });

      const settlementLogs: any[] = [];
      const delistedPairIds: string[] = [];

      for (const pair of pairs) {
        // Lock row to prevent race conditions
        await lockCpPairRow(tx, pair.id);

        // Fetch latest state after lock
        const latestPair = await tx.cpPairs.findUnique({
          where: { id: pair.id }
        });
        if (!latestPair) continue;

        const statusBefore = latestPair.status;
        const currentNV = latestPair.netValue;
        const lastPrice = latestPair.currentPrice;

        // 1. Calculate Collab_Bonus_Sum from approved events
        const approvedEvents = await tx.teeteeEvents.findMany({
          where: {
            pairId: latestPair.id,
            status: ReviewStatus.APPROVED,
            isSettled: false
          }
        });

        const activeOverrides = approvedEvents.filter(e => e.type.startsWith('OVERRIDE:'));
        const adminAdjustReason = activeOverrides.map(e => e.title.replace('[行政干預] ', '')).join(', ');

        const collabBonusSum = approvedEvents.reduce(
          (sum: number, evt: any) => {
            if (evt.type === EventType.STREAM) return sum + 0.09;
            if (evt.type === EventType.STREAM_3D) return sum + 0.15;
            if (evt.type === EventType.VIDEO) return sum + 0.30;
            if (evt.type.startsWith('OVERRIDE:')) {
              const val = parseFloat(evt.type.split(':')[1]) || 0;
              return sum + val;
            }
            return sum;
          },
          0
        );

        // 2. Calculate weekly new Net Value
        const settledNV = currentNV * (1 + collabBonusSum);

        // 3. Option A: Check if settledNV < 8.0 (No dividend payout or price deduction)
        let dividendPerShare = 0;
        let nextWeekNV = settledNV;
        let newPrice = alignToTick(Math.max(MIN_VALUE, lastPrice));
        let statusAfter = statusBefore as MarketStatus;

        if (settledNV < NO_DIVIDEND_NV_LINE) {
          // 淨值低於 8.0 時，當週不參與除息（不發放股利、不扣減開盤價、淨值不進行 8% 扣減折損）
          dividendPerShare = 0;
          nextWeekNV = Math.max(MIN_VALUE, parseFloat(settledNV.toFixed(2)));
          newPrice = alignToTick(Math.max(MIN_VALUE, lastPrice));
          statusAfter = MarketStatus.WARNING;
        } else {
          // 淨值 >= 8.0 時，正常參與除息發放
          dividendPerShare = parseFloat((settledNV * 0.08).toFixed(2));
          nextWeekNV = Math.max(MIN_VALUE, parseFloat((settledNV * 0.92).toFixed(2)));
          const rawOpeningPrice = lastPrice - dividendPerShare;
          newPrice = alignToTick(Math.max(MIN_VALUE, rawOpeningPrice));
          statusAfter = nextWeekNV <= WARNING_LINE ? MarketStatus.WARNING : MarketStatus.NORMAL;
        }

        // 取消下市機制：不再進入 DELISTED 狀態，wasDelisted 恆為 false
        const wasDelisted = false;

        const warningWeeks = statusAfter === MarketStatus.WARNING
          ? (latestPair.warningWeeks + 1)
          : 0;

        // 7. Expire all pending orders first (refunds to players)
        await expireAndRefundOrders(tx, latestPair.id);

        // 永久保留真實玩家交易紀錄（供還原成本與持股週期計算使用），僅清理 30 天前的測試機器人／造市商內部交易
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        await tx.trades.deleteMany({
          where: {
            pairId: latestPair.id,
            createdAt: { lt: thirtyDaysAgo },
            AND: [
              { OR: [{ buyerId: { startsWith: 'TEST_BOT_' } }, { buyerId: 'MARKET_MAKER' }] },
              { OR: [{ sellerId: { startsWith: 'TEST_BOT_' } }, { sellerId: 'MARKET_MAKER' }] },
            ],
          },
        });

        // 8. Update CP Pair in database (write currentPrice, openingPrice, last_close_price, next_open_price, and reset todayOpenPrice)
        const _updatedPair = await tx.cpPairs.update({
          where: { id: latestPair.id },
          data: {
            netValue: nextWeekNV,
            currentPrice: newPrice,
            openingPrice: newPrice,
            last_close_price: lastPrice,
            next_open_price: newPrice,
            todayOpenPrice: null,
            status: statusAfter,
            warningWeeks: warningWeeks,
            adminAdjust: 0.0,
            adminAdjustReason: "",
            lastSettledAt: new Date()
          }
        });

        // 9. Pay dividend & liquidation return to players
        const holdings = await tx.userPortfolios.findMany({
          where: { pairId: latestPair.id }
        });

        for (const holding of holdings) {
          const shares = Number(holding.shares_owned);
          if (shares > 0) {
            const dividendCash = parseFloat((shares * dividendPerShare).toFixed(2));
            let cashTotal = dividendCash;

            if (wasDelisted) {
              const liquidationReturn = parseFloat((shares * nextWeekNV).toFixed(2));
              cashTotal += liquidationReturn;
            }

            if (cashTotal > 0) {
              await tx.userAccount.upsert({
                where: { userId: holding.userId },
                update: { balance: { increment: cashTotal } },
                create: { userId: holding.userId, balance: 10000.0 + cashTotal }
              });

              await tx.userDividendLog.create({
                data: {
                  userId: holding.userId,
                  pairId: latestPair.id,
                  sharesOwned: holding.shares_owned,
                  dividendPerShare,
                  totalPayout: dividendCash,
                  createdAt: new Date()
                }
              });
            }

            if (wasDelisted) {
              await tx.userPortfolios.delete({
                where: { id: holding.id }
              });
            }
          }
        }

        // 10. Archive approved events
        for (const evt of approvedEvents) {
          const exists = await tx.archivedEvents.findUnique({
            where: {
              pairId_url: {
                pairId: evt.pairId,
                url: evt.url
              }
            }
          });
          if (!exists) {
            await tx.archivedEvents.create({
              data: {
                id: evt.id,
                pairId: evt.pairId,
                url: evt.url,
                type: evt.type,
                title: evt.title,
                timestamp: evt.timestamp,
                reporter: evt.reporter,
                status: 'APPROVED',
                createdAt: evt.createdAt,
                reason: evt.reason || ""
              }
            });
          }

          await tx.teeteeEvents.delete({
            where: { id: evt.id }
          });
        }

        // Archive rejected events (already reviewed as REJECTED). PENDING events remain intact in teeteeEvents for future review.
        const rejectedEvents = await tx.teeteeEvents.findMany({
          where: {
            pairId: latestPair.id,
            status: ReviewStatus.REJECTED
          }
        });

        for (const evt of rejectedEvents) {
          const exists = await tx.archivedEvents.findUnique({
            where: {
              pairId_url: {
                pairId: evt.pairId,
                url: evt.url
              }
            }
          });
          if (!exists) {
            await tx.archivedEvents.create({
              data: {
                id: evt.id,
                pairId: evt.pairId,
                url: evt.url,
                type: evt.type,
                title: evt.title,
                timestamp: evt.timestamp,
                reporter: evt.reporter,
                status: ReviewStatus.REJECTED,
                createdAt: evt.createdAt,
                reason: evt.reason || ""
              }
            });
          }

          await tx.teeteeEvents.delete({
            where: { id: evt.id }
          });
        }

        // 11. Record Settlement Log
        await tx.settlementLog.create({
          data: {
            pairId: latestPair.id,
            previousNV: currentNV,
            newNV: nextWeekNV,
            collabBonusSum,
            dividendPerShare,
            previousPrice: lastPrice,
            newPrice,
            statusBefore,
            statusAfter,
            wasDelisted,
            adminAdjustReason: adminAdjustReason
          }
        });

        settlementLogs.push({
          pairId: latestPair.id,
          newPrice,
          dividendPerShare,
          statusAfter,
          wasDelisted
        });
      }

      // 12. Archive reviewed events for hololive channel (APPROVED and REJECTED)
      // Unreviewed PENDING events remain intact in teeteeEvents for future review.
      const reviewedHololiveEvents = await tx.teeteeEvents.findMany({
        where: {
          pairId: 'hololive',
          status: { in: [ReviewStatus.APPROVED, ReviewStatus.REJECTED] }
        }
      });

      for (const evt of reviewedHololiveEvents) {
        const exists = await tx.archivedEvents.findUnique({
          where: {
            pairId_url: {
              pairId: evt.pairId,
              url: evt.url
            }
          }
        });
        if (!exists) {
          await tx.archivedEvents.create({
            data: {
              id: evt.id,
              pairId: evt.pairId,
              url: evt.url,
              type: evt.type,
              title: evt.title,
              timestamp: evt.timestamp,
              reporter: evt.reporter,
              status: evt.status,
              createdAt: evt.createdAt,
              reason: evt.reason || ""
            }
          });
        }

        await tx.teeteeEvents.delete({
          where: { id: evt.id }
        });
      }

      // Reset pending dividend settle status and clear manual trigger timestamp
      await tx.systemConfig.update({
        where: { id: 1 },
        data: {
          pendingDividendSettle: false,
          lastDividendTriggeredAt: null
        }
      });

      return { aborted: false, results: settlementLogs, delistedPairIds };
    }, { timeout: 25000 });

    if ((result as any).aborted) {
      return {
        actionExecuted: 'none' as any,
        results: [],
        message: (result as any).reason
      };
    }

    return {
      actionExecuted: 'settle',
      results: (result as any).results,
      delistedPairs: (result as any).delistedPairIds,
      message: `Weekly Sunday settlement and dividend payout completed successfully for ${(result as any).results.length} pairs.`
    };
  }
}

export async function runPreMarketMMDeployment(_now: Date = new Date()) {
  const result = await prisma.$transaction(async (tx) => {
    const pairs = await tx.cpPairs.findMany({
      where: { status: { not: MarketStatus.DELISTED }, id: { not: 'hololive' } }
    });

    const updatedPairs = [];
    for (const pair of pairs) {
      const nextOpen = pair.next_open_price;
      const updated = await tx.cpPairs.update({
        where: { id: pair.id },
        data: {
          currentPrice: nextOpen,
          openingPrice: nextOpen
        }
      });
      updatedPairs.push(updated);
    }

    const alertPairIds: string[] = [];
    for (const p of updatedPairs) {
      const nvThreshold = parseFloat((p.netValue * 0.10).toFixed(2));
      const limitDownPrice = p.currentPrice * 0.80;
      if (p.currentPrice < nvThreshold || p.openingPrice < nvThreshold || limitDownPrice < nvThreshold) {
        alertPairIds.push(p.id);
      }
    }

    for (const pair of updatedPairs) {
      await deployMarketMakerOrders(tx, pair, pair.openingPrice, alertPairIds);
    }

    return updatedPairs;
  }, { timeout: 15000 });

  return result;
}

export async function checkAndTickMarketStatus(now: Date = new Date()): Promise<string> {
  const config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
  if (!config) return 'CLOSED';

  if (config.marketStatus === 'MAINTENANCE') {
    return 'MAINTENANCE';
  }

  const tz = getTaipeiTime(now);
  const totalMinutes = tz.hour * 60 + tz.minute;

  let clockStatus: 'CLOSED' | 'ROLLOVER' | 'PRE_MARKET' | 'OPEN' | 'SETTLING' = 'CLOSED';
  
  if (tz.dayOfWeek === 1) {
    // Monday: Holiday (SETTLING) for the entire 24 hours. No trading, price mutation or rollover on Monday.
    clockStatus = 'SETTLING';

    // Monday 24:00 Auto-stage Guard: If manual dividend button is not in cooldown, auto-trigger the button's stage action
    if (totalMinutes >= 1438) {
      try {
        const cooldown = await getDividendCooldownInfo();
        if (cooldown.canTrigger) {
          console.log('[State Machine] Monday 24:00: Manual dividend button is not in cooldown. Auto-triggering button stage action...');
          await stageManualDividendSettlement();
        }
      } catch (err) {
        console.error('[State Machine Monday 24:00 Auto Stage Error]:', err);
      }
    }
  } else if (tz.dayOfWeek === 2) {
    // Tuesday: SETTLING until 18:30, ROLLOVER at 18:30 - 18:45, PRE_MARKET at 18:45 - 19:00, OPEN at 19:00 - 24:00
    if (totalMinutes < 1110) {
      clockStatus = 'SETTLING';
    } else if (totalMinutes >= 1110 && totalMinutes < 1125) {
      clockStatus = 'ROLLOVER';
    } else if (totalMinutes >= 1125 && totalMinutes < 1140) {
      clockStatus = 'PRE_MARKET';
    } else {
      clockStatus = 'OPEN';
    }
  } else {
    // Wednesday to Sunday: CLOSED until 18:30, ROLLOVER at 18:30 - 18:45, PRE_MARKET at 18:45 - 19:00, OPEN at 19:00 - 24:00
    if (totalMinutes < 1110) {
      clockStatus = 'CLOSED';
    } else if (totalMinutes >= 1110 && totalMinutes < 1125) {
      clockStatus = 'ROLLOVER';
    } else if (totalMinutes >= 1125 && totalMinutes < 1140) {
      clockStatus = 'PRE_MARKET';
    } else {
      clockStatus = 'OPEN';
    }
  }

  const currentStatus = config.marketStatus || 'CLOSED';

  // 1. Transition from OPEN to CLOSED/SETTLING (Session end at 24:00)
  // We preserve all orders, trades, and board data until 18:30 rollover!
  if (currentStatus === 'OPEN' && (clockStatus === 'CLOSED' || clockStatus === 'SETTLING')) {
    const nextStatus = clockStatus === 'SETTLING' ? 'SETTLING' : 'CLOSED';
    await prisma.systemConfig.updateMany({
      where: { id: 1, marketStatus: currentStatus },
      data: { marketStatus: nextStatus }
    });
    console.log(`[State Machine] Transitioning OPEN -> ${nextStatus} at 24:00 (Data preserved)`);
    return nextStatus;
  }

  // 2. Transition from CLOSED/SETTLING to CLOSED_SETTLED (Daily Rollover / Weekly Settlement at 18:30)
  if ((currentStatus === 'CLOSED' || currentStatus === 'SETTLING') && clockStatus === 'ROLLOVER') {
    console.log(`[State Machine] Transitioning ${currentStatus} -> ROLLOVER_IN_PROGRESS (Executing Rollover/Settlement) at ${now.toISOString()}`);
    
    // Atomic check-and-set: 先設為 ROLLOVER_IN_PROGRESS 表示進行中，防止並發 tick 重複進入
    const updatedSettled = await prisma.systemConfig.updateMany({
      where: { id: 1, marketStatus: currentStatus },
      data: { marketStatus: 'ROLLOVER_IN_PROGRESS' }
    });
    
    if (updatedSettled.count > 0) {
      try {
        // Check if weekly settlement has been manually staged (pendingDividendSettle)
        const sysConf = await prisma.systemConfig.findUnique({ where: { id: 1 } });
        const action: 'settle' | 'rollover' = (sysConf?.pendingDividendSettle) ? 'settle' : 'rollover';
        await runDailyRolloverOrSettlement({ forceAction: action, targetDate: now });
        // 成功後才轉換到 CLOSED_SETTLED
        await prisma.systemConfig.updateMany({
          where: { id: 1, marketStatus: 'ROLLOVER_IN_PROGRESS' },
          data: { marketStatus: 'CLOSED_SETTLED' }
        });
      } catch (err) {
        console.error('[Rollover/Settlement Error]:', err);
        // 失敗時回滾到 CLOSED，讓下次 tick 可以重試
        await prisma.systemConfig.updateMany({
          where: { id: 1, marketStatus: 'ROLLOVER_IN_PROGRESS' },
          data: { marketStatus: 'CLOSED' }
        });
        return 'CLOSED';
      }
      return 'CLOSED_SETTLED';
    }
  }

  // 3. Transition from CLOSED_SETTLED to PRE_MARKET (18:45)
  if (currentStatus === 'CLOSED_SETTLED' && clockStatus === 'PRE_MARKET') {
    console.log(`[State Machine] Transitioning CLOSED_SETTLED -> PRE_MARKET at ${now.toISOString()}`);
    const updatedPre = await prisma.systemConfig.updateMany({
      where: { id: 1, marketStatus: currentStatus },
      data: { marketStatus: 'PRE_MARKET' }
    });
    if (updatedPre.count > 0) {
      await runPreMarketMMDeployment(now);
    }
    return 'PRE_MARKET';
  }

  // 4. Transition from PRE_MARKET to OPEN (19:00)
  if (currentStatus === 'PRE_MARKET' && clockStatus === 'OPEN') {
    console.log(`[State Machine] Transitioning PRE_MARKET -> OPEN at ${now.toISOString()}`);
    await prisma.systemConfig.updateMany({
      where: { id: 1, marketStatus: currentStatus },
      data: { marketStatus: 'OPEN' }
    });
    return 'OPEN';
  }

  // 5. Missed Transition Recovery logic
  if (clockStatus === 'PRE_MARKET' && (currentStatus === 'CLOSED' || currentStatus === 'SETTLING' || currentStatus === 'ROLLOVER_IN_PROGRESS')) {
    // Rollover was missed
    console.log(`[State Machine] Recovering missed Rollover at PRE_MARKET.`);
    const updatedRecover = await prisma.systemConfig.updateMany({
      where: { id: 1, marketStatus: currentStatus },
      data: { marketStatus: 'CLOSED_SETTLED' }
    });
    if (updatedRecover.count > 0) {
      try {
        const recentSettlement = await prisma.settlementLog.findFirst({
          orderBy: { createdAt: 'desc' }
        });
        const hoursSinceLastSettle = recentSettlement?.createdAt
          ? (now.getTime() - recentSettlement.createdAt.getTime()) / (1000 * 60 * 60)
          : 999;
        const isWeeklyWindow = (tz.dayOfWeek === 1 && totalMinutes >= 1430) || (tz.dayOfWeek === 2 && totalMinutes >= 1110);
        const action: 'settle' | 'rollover' = (isWeeklyWindow && hoursSinceLastSettle >= 48) ? 'settle' : 'rollover';
        await runDailyRolloverOrSettlement({ forceAction: action, targetDate: now });
      } catch (err) {
        console.error(err);
      }
      await prisma.systemConfig.updateMany({
        where: { id: 1, marketStatus: 'CLOSED_SETTLED' },
        data: { marketStatus: 'PRE_MARKET' }
      });
      await runPreMarketMMDeployment(now);
    }
    return 'PRE_MARKET';
  }

  if (clockStatus === 'OPEN' && (currentStatus === 'CLOSED' || currentStatus === 'SETTLING' || currentStatus === 'ROLLOVER_IN_PROGRESS' || currentStatus === 'CLOSED_SETTLED' || currentStatus === 'PRE_MARKET')) {
    console.log(`[State Machine] Recovering missed open transition.`);
    let finalStatus = currentStatus;
    if (finalStatus === 'CLOSED' || finalStatus === 'SETTLING' || finalStatus === 'ROLLOVER_IN_PROGRESS') {
      // Run missed rollover first
      const updatedRecover = await prisma.systemConfig.updateMany({
        where: { id: 1, marketStatus: finalStatus },
        data: { marketStatus: 'CLOSED_SETTLED' }
      });
      if (updatedRecover.count > 0) {
        try {
          const recentSettlement = await prisma.settlementLog.findFirst({
            orderBy: { createdAt: 'desc' }
          });
          const hoursSinceLastSettle = recentSettlement?.createdAt
            ? (now.getTime() - recentSettlement.createdAt.getTime()) / (1000 * 60 * 60)
            : 999;
          const isWeeklyWindow = (tz.dayOfWeek === 1 && totalMinutes >= 1430) || (tz.dayOfWeek === 2 && totalMinutes >= 1110);
          const action: 'settle' | 'rollover' = (isWeeklyWindow && hoursSinceLastSettle >= 48) ? 'settle' : 'rollover';
          await runDailyRolloverOrSettlement({ forceAction: action, targetDate: now });
        } catch (err) {
          console.error(err);
        }
        finalStatus = 'CLOSED_SETTLED';
      }
    }
    if (finalStatus === 'CLOSED_SETTLED') {
      const updatedPre = await prisma.systemConfig.updateMany({
        where: { id: 1, marketStatus: finalStatus },
        data: { marketStatus: 'PRE_MARKET' }
      });
      if (updatedPre.count > 0) {
        await runPreMarketMMDeployment(now);
      }
      finalStatus = 'PRE_MARKET';
    }
    if (finalStatus === 'PRE_MARKET') {
      await prisma.systemConfig.updateMany({
        where: { id: 1, marketStatus: finalStatus },
        data: { marketStatus: 'OPEN' }
      });
    }
    return 'OPEN';
  }

  return currentStatus;
}

export async function getDividendCooldownInfo() {
  let config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
  if (!config) {
    config = await prisma.systemConfig.create({
      data: { id: 1, marketStatus: 'CLOSED' }
    });
  }
  const COOLDOWN_MS = 156 * 3600 * 1000; // 156 hours = 6.5 days
  const lastTriggered = config?.lastDividendTriggeredAt || null;
  const nowMs = Date.now();
  let remainingMs = 0;
  if (lastTriggered) {
    const lastTriggeredDate = new Date(lastTriggered);
    const elapsed = nowMs - lastTriggeredDate.getTime();
    remainingMs = Math.max(0, COOLDOWN_MS - elapsed);
  }
  return {
    lastDividendTriggeredAt: lastTriggered,
    cooldownHoursTotal: 156,
    remainingMs,
    canTrigger: remainingMs === 0,
    pendingDividendSettle: config?.pendingDividendSettle || false
  };
}

export async function stageManualDividendSettlement() {
  const cooldown = await getDividendCooldownInfo();
  if (!cooldown.canTrigger) {
    const hours = Math.floor(cooldown.remainingMs / (3600 * 1000));
    const mins = Math.floor((cooldown.remainingMs % (3600 * 1000)) / (60 * 1000));
    throw new Error(`除息功能尚在冷卻中（156小時冷卻機制），距離下次可除息尚需 ${hours} 小時 ${mins} 分鐘。`);
  }

  // 原子鎖：防止並發觸發（使用 pendingDividendSettle 作為互斥鎖）
  const lockResult = await prisma.systemConfig.updateMany({
    where: { id: 1, pendingDividendSettle: false },
    data: { pendingDividendSettle: true }
  });
  if (lockResult.count === 0) {
    throw new Error('除息排程已在進行中，請勿重複觸發。');
  }

  try {
  const stagedResults = await prisma.$transaction(async (tx) => {
    const pairs = await tx.cpPairs.findMany({
      where: { status: { not: MarketStatus.DELISTED } }
    });

    const results = [];
    for (const pair of pairs) {
      if (pair.id === 'hololive') continue;
      const currentNV = pair.netValue;
      const lastPrice = pair.currentPrice;

      const approvedEvents = await tx.teeteeEvents.findMany({
        where: {
          pairId: pair.id,
          status: ReviewStatus.APPROVED,
          isSettled: false
        }
      });

      const collabBonusSum = approvedEvents.reduce((sum, evt) => {
        if (evt.type === EventType.STREAM) return sum + 0.09;
        if (evt.type === EventType.STREAM_3D) return sum + 0.15;
        if (evt.type === EventType.VIDEO) return sum + 0.30;
        if (evt.type.startsWith('OVERRIDE:')) {
          const val = parseFloat(evt.type.split(':')[1]) || 0;
          return sum + val;
        }
        return sum;
      }, 0);

      const settledNV = currentNV * (1 + collabBonusSum);
      const dividendPerShare = settledNV >= NO_DIVIDEND_NV_LINE ? parseFloat((settledNV * 0.08).toFixed(2)) : 0;
      const rawRefPrice = lastPrice - dividendPerShare;
      const exDividendRefPrice = alignToTick(Math.max(MIN_VALUE, rawRefPrice));

      await tx.cpPairs.update({
        where: { id: pair.id },
        data: {
          next_open_price: exDividendRefPrice
        }
      });

      results.push({
        pairId: pair.id,
        name: pair.name,
        currentPrice: lastPrice,
        dividendPerShare,
        exDividendRefPrice
      });
    }

    await tx.systemConfig.upsert({
      where: { id: 1 },
      update: {
        lastDividendTriggeredAt: new Date(),
        pendingDividendSettle: true
      },
      create: {
        id: 1,
        marketStatus: 'CLOSED',
        lastDividendTriggeredAt: new Date(),
        pendingDividendSettle: true
      }
    });

    return results;
  });

  return {
    success: true,
    message: '已成功試算除息參考價並完成暫存！股利發放、單簿清空與實際價格調整將於週二 18:30 (ROLLOVER) 自動劃轉生效。',
    stagedResults
  };
  } catch (err) {
    // 失敗時釋放原子鎖，允許重試
    await prisma.systemConfig.updateMany({
      where: { id: 1 },
      data: { pendingDividendSettle: false }
    });
    throw err;
  }
}
