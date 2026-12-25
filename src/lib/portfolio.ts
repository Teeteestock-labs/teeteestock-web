export interface TradeRecord {
  pairId: string;
  buyerId: string;
  sellerId: string;
  volume: number;
  price: number;
  createdAt: Date;
}

export interface DividendRecord {
  pairId: string;
  sharesOwned: bigint | number;
  dividendPerShare: number;
  totalPayout: number;
  createdAt: Date;
}

export interface HoldingInput {
  pairId: string;
  shares: number;
  avgCost: number;
}

export interface AdjustedCostResult {
  adjustedAvgCost: number;
  effectiveDividendPerShare: number;
  cycleStart: Date | null;
}

/**
 * 計算特定持股在當前持股週期的真實還原成本（Adjusted Cost Basis）
 * 遵循金融移動加權平均與持倉週期歸零（Cycle Reset）原則：
 * 1. 依時序重構持股歷程，若持股曾減至 0（清倉賣光），則結束舊週期，新買進為獨立新持股週期。
 * 2. 舊部位領過的股息與歷史除息，絕不扣減新持股的成本。
 * 3. 當前週期內若有除息或加碼買進，按移動加權平均計算折抵後的還原均價。
 */
export function calculateHoldingAdjustedCost(
  userId: string,
  holding: HoldingInput,
  allTrades: TradeRecord[],
  dividendLogs: DividendRecord[]
): AdjustedCostResult {
  if (holding.shares <= 0) {
    return {
      adjustedAvgCost: 0,
      effectiveDividendPerShare: 0,
      cycleStart: null,
    };
  }

  const p = holding.pairId.toLowerCase();

  // 1. 篩選出該標的所有相關交易（排除自買自賣異常紀錄），依時間由舊到新排序
  const pairTrades = (allTrades || [])
    .filter(
      t =>
        t.pairId.toLowerCase() === p &&
        (t.buyerId === userId || t.sellerId === userId) &&
        t.buyerId !== t.sellerId
    )
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  // 2. 篩選出該標的所有相關個人除息紀錄，依時間由舊到新排序
  const pairDivs = (dividendLogs || [])
    .filter(d => d.pairId.toLowerCase() === p)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  // 3. 由當前持股股數往回回推持股週期起點，避免舊交易已被清理時誤截斷更早的配息紀錄
  let sharesAfter = holding.shares;
  let cycleStartIndex = pairTrades.length > 0 ? 0 : -1;
  let openingSharesBeforeTrades = Math.max(0, holding.shares);

  for (let i = pairTrades.length - 1; i >= 0; i--) {
    const t = pairTrades[i];
    if (t.buyerId === userId) {
      const sharesBefore = sharesAfter - t.volume;
      if (sharesBefore <= 1e-6) {
        cycleStartIndex = i;
        openingSharesBeforeTrades = 0;
        break;
      }
      sharesAfter = sharesBefore;
    } else if (t.sellerId === userId) {
      sharesAfter += t.volume;
    }
  }

  if (openingSharesBeforeTrades > 1e-6) {
    openingSharesBeforeTrades = Math.max(0, sharesAfter);
  }

  const isTruncatedHistory = openingSharesBeforeTrades > 1e-6;

  type TimelineEvent =
    | { type: 'BUY'; volume: number; price: number; time: number }
    | { type: 'SELL'; volume: number; price: number; time: number }
    | { type: 'DIVIDEND'; dividendPerShare: number; time: number };

  const eventOrder: Record<TimelineEvent['type'], number> = {
    SELL: 0,
    DIVIDEND: 1,
    BUY: 2,
  };

  let finalAdjCost = holding.avgCost;
  let cycleStartTime: Date | null = null;

  if (!isTruncatedHistory && cycleStartIndex >= 0) {
    // 完整未截斷週期：依金融加權移動平均順向重構
    cycleStartTime = pairTrades[cycleStartIndex].createdAt;
    const activeTrades = pairTrades.slice(cycleStartIndex);
    const activeDivs = pairDivs.filter(d => d.createdAt.getTime() >= cycleStartTime!.getTime());

    const events: TimelineEvent[] = [];
    activeTrades.forEach(t => {
      if (t.buyerId === userId) {
        events.push({ type: 'BUY', volume: t.volume, price: t.price, time: t.createdAt.getTime() });
      } else if (t.sellerId === userId) {
        events.push({ type: 'SELL', volume: t.volume, price: t.price, time: t.createdAt.getTime() });
      }
    });
    activeDivs.forEach(d => {
      events.push({
        type: 'DIVIDEND',
        dividendPerShare: d.dividendPerShare,
        time: d.createdAt.getTime(),
      });
    });

    events.sort((a, b) => a.time - b.time || eventOrder[a.type] - eventOrder[b.type]);

    let currentShares = 0;
    let currentAvgCost = 0;
    let currentAdjCost = 0;

    for (const e of events) {
      if (e.type === 'BUY') {
        const newShares = currentShares + e.volume;
        if (newShares > 0) {
          currentAvgCost = (currentShares * currentAvgCost + e.volume * e.price) / newShares;
          currentAdjCost = (currentShares * currentAdjCost + e.volume * e.price) / newShares;
        }
        currentShares = newShares;
      } else if (e.type === 'DIVIDEND') {
        if (currentShares > 0) {
          currentAdjCost = Math.max(0, currentAdjCost - e.dividendPerShare);
        }
      } else if (e.type === 'SELL') {
        currentShares = Math.max(0, currentShares - e.volume);
        if (currentShares <= 0) {
          currentShares = 0;
          currentAvgCost = 0;
          currentAdjCost = 0;
        }
      }
    }

    finalAdjCost = currentAdjCost;
    if (currentAvgCost > 0 && Math.abs(currentShares - holding.shares) > 0.001) {
      const diff = Math.max(0, currentAvgCost - currentAdjCost);
      finalAdjCost = Math.max(0, holding.avgCost - diff);
    }
  } else {
    // 歷史交易已被部分或全部截斷：保留更早的除息紀錄，以每股折抵額 delta 加權追蹤
    const activeTrades = pairTrades;
    const activeDivs = pairDivs;
    const firstTradeTime =
      activeTrades.length > 0 ? activeTrades[0].createdAt.getTime() : Number.POSITIVE_INFINITY;

    let currentShares = openingSharesBeforeTrades;
    let delta = 0;

    for (const d of activeDivs) {
      if (d.createdAt.getTime() >= firstTradeTime) break;
      const ownedAtDiv = Number(d.sharesOwned);
      const ratio =
        ownedAtDiv > 0 && currentShares > 0
          ? Math.min(ownedAtDiv, currentShares) / currentShares
          : 1;
      delta += d.dividendPerShare * ratio;
    }

    const postEvents: TimelineEvent[] = [];
    activeTrades.forEach(t => {
      if (t.buyerId === userId) {
        postEvents.push({ type: 'BUY', volume: t.volume, price: t.price, time: t.createdAt.getTime() });
      } else if (t.sellerId === userId) {
        postEvents.push({ type: 'SELL', volume: t.volume, price: t.price, time: t.createdAt.getTime() });
      }
    });
    activeDivs.forEach(d => {
      if (d.createdAt.getTime() >= firstTradeTime) {
        postEvents.push({
          type: 'DIVIDEND',
          dividendPerShare: d.dividendPerShare,
          time: d.createdAt.getTime(),
        });
      }
    });

    postEvents.sort((a, b) => a.time - b.time || eventOrder[a.type] - eventOrder[b.type]);

    for (const e of postEvents) {
      if (e.type === 'BUY') {
        const newShares = currentShares + e.volume;
        if (newShares > 0) {
          delta = (currentShares * delta) / newShares;
        }
        currentShares = newShares;
      } else if (e.type === 'DIVIDEND') {
        if (currentShares > 0) {
          delta += e.dividendPerShare;
        }
      } else if (e.type === 'SELL') {
        currentShares = Math.max(0, currentShares - e.volume);
        if (currentShares <= 0) {
          currentShares = 0;
          delta = 0;
        }
      }
    }

    finalAdjCost = Math.max(0, holding.avgCost - delta);

    const earliestDiv = activeDivs[0]?.createdAt ?? null;
    const earliestTrade = activeTrades[0]?.createdAt ?? null;
    if (earliestDiv && earliestTrade) {
      cycleStartTime =
        earliestDiv.getTime() <= earliestTrade.getTime() ? earliestDiv : earliestTrade;
    } else {
      cycleStartTime = earliestDiv || earliestTrade;
    }
  }

  // 還原成本不可低於 0，亦不可高於原始買入成本
  finalAdjCost = Math.max(0, Math.min(finalAdjCost, holding.avgCost));
  const effectiveDiv = Math.max(0, holding.avgCost - finalAdjCost);

  return {
    adjustedAvgCost: parseFloat(finalAdjCost.toFixed(4)),
    effectiveDividendPerShare: parseFloat(effectiveDiv.toFixed(4)),
    cycleStart: cycleStartTime,
  };
}
