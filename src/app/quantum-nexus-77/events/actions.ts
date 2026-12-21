'use server';

import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME, getExpectedAuthToken } from '@/app/api/admin-auth/route';
import {
  HOLO_KOUSHIEN_EVENT_ID,
  JUMP_KING_EVENT_ID,
  YUBI_SUMO_EVENT_ID,
  HOLO_TRIATHLON_EVENT_ID,
  HOLO_YEAR_END_CUP_EVENT_ID,
  HOLO_NEW_YEAR_GAME_FEST_EVENT_ID,
  HOLO_TRIATHLON_TITLE,
  HOLO_YEAR_END_CUP_TITLE,
  HOLO_NEW_YEAR_GAME_FEST_TITLE,
  HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE,
  HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE,
  getValidChoicesForEvent,
  calculateDynamicEventPool,
  calculatePrizePerWinner,
  normalizeEventChoice,
  parseTriathlonTrifecta,
  formatTriathlonTrifecta,
  evaluateTriathlonPayout,
  parseYearEndCupWinningResult,
  parseYearEndCupOverallTop3,
  parseYearEndCupUserPredictions,
  evaluateYearEndCupGroupPayout,
  evaluateYearEndCupTotalPayout,
  formatYearEndCupChoiceSummary,
  parseNewYearGameFestSelections,
  evaluateNewYearGameFestPayout,
  formatNewYearGameFestSummary,
  type YearEndCupWinningResult,
} from '@/utils/eventDeadline';
import { revalidatePath } from 'next/cache';
import { patchSpecialEventSchemaIfNeeded } from '@/lib/specialEvent';

function getDefaultEventTitle(eventId: string): string {
  if (eventId === HOLO_NEW_YEAR_GAME_FEST_EVENT_ID) return HOLO_NEW_YEAR_GAME_FEST_TITLE;
  if (eventId === HOLO_YEAR_END_CUP_EVENT_ID) return HOLO_YEAR_END_CUP_TITLE;
  if (eventId === HOLO_TRIATHLON_EVENT_ID) return HOLO_TRIATHLON_TITLE;
  if (eventId === YUBI_SUMO_EVENT_ID) return 'ゆび相撲大会 預測';
  if (eventId === JUMP_KING_EVENT_ID) return 'JUMP KING HOLORACE 優勝者到達地點預測';
  return 'ホロライブ甲子園2026 冠軍預測';
}

/**
 * 管理員確認結果並發放獎金
 */
export async function settleChampionAction(
  eventId: string = HOLO_NEW_YEAR_GAME_FEST_EVENT_ID,
  champion: string
) {
  // 1. 驗證管理員身份
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (sessionToken !== getExpectedAuthToken()) {
    return { success: false, error: '未授權的管理員操作。' };
  }

  const isNewYearGameFest = eventId === HOLO_NEW_YEAR_GAME_FEST_EVENT_ID;
  const isYearEndCup = eventId === HOLO_YEAR_END_CUP_EVENT_ID;
  const isTriathlon = eventId === HOLO_TRIATHLON_EVENT_ID;

  // 2. 驗證選項（新春遊戲祭 9 項 / 年末盃四組 / 三連單 / 一般單選）
  let normalizedChampion = '';
  let parsedNewYearGameFestWinning: ReturnType<typeof parseNewYearGameFestSelections> = null;
  if (isNewYearGameFest) {
    parsedNewYearGameFestWinning = parseNewYearGameFestSelections(champion);
    if (!parsedNewYearGameFestWinning) {
      return { success: false, error: '請為全部 9 個項目選擇有效的結果（春／夏／秋／冬）。' };
    }
    normalizedChampion = JSON.stringify(parsedNewYearGameFestWinning);
  } else if (isYearEndCup) {
    const parsedWinning = parseYearEndCupWinningResult(champion);
    if (!parsedWinning) {
      return { success: false, error: '請為 A組、B組、C組 各選出 3 位不重複的最終前三名。' };
    }
    normalizedChampion = JSON.stringify(parsedWinning);
  } else if (isTriathlon) {
    const parsed = parseTriathlonTrifecta(champion);
    if (!parsed) {
      return { success: false, error: '請選擇 3 位不同的參賽者作為 1st、2nd、3rd 最終結果。' };
    }
    normalizedChampion = formatTriathlonTrifecta(parsed);
  } else {
    normalizedChampion = normalizeEventChoice(champion);
    const validChoices = getValidChoicesForEvent(eventId);
    if (!validChoices.includes(normalizedChampion)) {
      return { success: false, error: `無效的優勝選項：${champion}` };
    }
  }

  // 3. 事務處理：防重複結算、發放獎金、紀錄日誌
  try {
    const result = await prisma.$transaction(async (tx) => {
      // 檢查是否已結算
      const existing = await tx.specialEvent.findUnique({
        where: { id: eventId },
      });

      if (existing && existing.isSettled) {
        throw new Error(`該企劃已於 ${existing.settledAt?.toLocaleString('zh-TW')} 結算公佈，無法重複結算。`);
      }

      const defaultTitle = getDefaultEventTitle(eventId);

      if (isNewYearGameFest && parsedNewYearGameFestWinning) {
        const allPredictions = await tx.eventPrediction.findMany({
          where: { eventId },
        });

        let winnerCount = 0;
        let totalPayout = 0;

        for (const pred of allPredictions) {
          const evalRes = evaluateNewYearGameFestPayout(pred.choice, parsedNewYearGameFestWinning);
          if (evalRes.amount <= 0) continue;

          winnerCount += 1;
          totalPayout += evalRes.amount;

          await tx.userAccount.upsert({
            where: { userId: pred.userId },
            create: {
              userId: pred.userId,
              balance: 10000.0 + evalRes.amount,
            },
            update: {
              balance: { increment: evalRes.amount },
            },
          });

          await tx.eventRewardLog.upsert({
            where: {
              eventId_userId: {
                eventId,
                userId: pred.userId,
              },
            },
            create: {
              eventId,
              userId: pred.userId,
              amount: evalRes.amount,
              choice: formatNewYearGameFestSummary(pred.choice),
            },
            update: {
              amount: evalRes.amount,
              choice: formatNewYearGameFestSummary(pred.choice),
            },
          });
        }

        const settledEvent = await tx.specialEvent.upsert({
          where: { id: eventId },
          create: {
            id: eventId,
            title: existing?.title || HOLO_NEW_YEAR_GAME_FEST_TITLE,
            prize: HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE,
            winningChoice: normalizedChampion,
            isLocked: true,
            isSettled: true,
            settledAt: new Date(),
            winnerCount,
            totalPayout,
          },
          update: {
            winningChoice: normalizedChampion,
            prize: HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE,
            isLocked: true,
            isSettled: true,
            settledAt: new Date(),
            winnerCount,
            totalPayout,
          },
        });

        return {
          winnerCount,
          totalPayout,
          winningChoice: normalizedChampion,
          settledAt: settledEvent.settledAt,
        };
      }

      if (isYearEndCup) {
        const allPredictions = await tx.eventPrediction.findMany({
          where: { eventId },
        });

        let winnerCount = 0;
        let totalPayout = 0;

        for (const pred of allPredictions) {
          const evalRes = evaluateYearEndCupTotalPayout(pred.choice, normalizedChampion);
          if (evalRes.totalAmount <= 0) continue;

          winnerCount += 1;
          totalPayout += evalRes.totalAmount;

          await tx.userAccount.upsert({
            where: { userId: pred.userId },
            create: {
              userId: pred.userId,
              balance: 10000.0 + evalRes.totalAmount,
            },
            update: {
              balance: { increment: evalRes.totalAmount },
            },
          });

          await tx.eventRewardLog.upsert({
            where: {
              eventId_userId: {
                eventId,
                userId: pred.userId,
              },
            },
            create: {
              eventId,
              userId: pred.userId,
              amount: evalRes.totalAmount,
              choice: formatYearEndCupChoiceSummary(pred.choice),
            },
            update: {
              amount: evalRes.totalAmount,
              choice: formatYearEndCupChoiceSummary(pred.choice),
            },
          });
        }

        const settledEvent = await tx.specialEvent.upsert({
          where: { id: eventId },
          create: {
            id: eventId,
            title: existing?.title || defaultTitle,
            prize: HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE,
            winningChoice: normalizedChampion,
            isLocked: true,
            isSettled: true,
            settledAt: new Date(),
            winnerCount,
            totalPayout,
          },
          update: {
            winningChoice: normalizedChampion,
            prize: HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE,
            isLocked: true,
            isSettled: true,
            settledAt: new Date(),
            winnerCount,
            totalPayout,
          },
        });

        return {
          winnerCount,
          totalPayout,
          winningChoice: normalizedChampion,
          settledAt: settledEvent.settledAt,
        };
      }

      if (isTriathlon) {
        const allPredictions = await tx.eventPrediction.findMany({
          where: { eventId },
        });

        let winnerCount = 0;
        let totalPayout = 0;

        for (const pred of allPredictions) {
          const payout = evaluateTriathlonPayout(pred.choice, normalizedChampion);
          if (payout.amount <= 0) continue;

          winnerCount += 1;
          totalPayout += payout.amount;

          await tx.userAccount.upsert({
            where: { userId: pred.userId },
            create: {
              userId: pred.userId,
              balance: 10000.0 + payout.amount,
            },
            update: {
              balance: { increment: payout.amount },
            },
          });

          await tx.eventRewardLog.upsert({
            where: {
              eventId_userId: {
                eventId,
                userId: pred.userId,
              },
            },
            create: {
              eventId,
              userId: pred.userId,
              amount: payout.amount,
              choice: `${pred.choice}（${payout.label}）`,
            },
            update: {
              amount: payout.amount,
              choice: `${pred.choice}（${payout.label}）`,
            },
          });
        }

        const settledEvent = await tx.specialEvent.upsert({
          where: { id: eventId },
          create: {
            id: eventId,
            title: existing?.title || defaultTitle,
            prize: 15000.0,
            winningChoice: normalizedChampion,
            isLocked: true,
            isSettled: true,
            settledAt: new Date(),
            winnerCount,
            totalPayout,
          },
          update: {
            winningChoice: normalizedChampion,
            prize: 15000.0,
            isLocked: true,
            isSettled: true,
            settledAt: new Date(),
            winnerCount,
            totalPayout,
          },
        });

        return {
          winnerCount,
          totalPayout,
          winningChoice: normalizedChampion,
          settledAt: settledEvent.settledAt,
        };
      }

      const isSpecialPriorityChoice =
        eventId === YUBI_SUMO_EVENT_ID &&
        normalizedChampion === 'PekoViVi決賽對決（優先選項）';

      // 找出所有獲獎者：若開出優先選項，則為所有參與預測者；否則為猜中該選項者（相容校正前之選字）
      const winningPredictions = isSpecialPriorityChoice
        ? await tx.eventPrediction.findMany({
            where: { eventId },
          })
        : await tx.eventPrediction.findMany({
            where: {
              eventId,
              OR: [
                { choice: normalizedChampion },
                ...(normalizedChampion === '兎田ぺこら初戰敗退' ? [{ choice: '兎田ぺこら初戰敗隊' }] : []),
              ],
            },
          });

      const winnerCount = winningPredictions.length;
      let prizePerUser = 0;
      let totalPayout = 0;

      if (isSpecialPriorityChoice) {
        // 開出優先選項時參加者全員給予 1,000 $TEE
        prizePerUser = 1000.0;
        totalPayout = winnerCount * 1000.0;
      } else if (eventId === YUBI_SUMO_EVENT_ID || eventId === JUMP_KING_EVENT_ID) {
        const totalPredictions = await tx.eventPrediction.count({ where: { eventId } });
        const totalPool = calculateDynamicEventPool(totalPredictions);
        prizePerUser = calculatePrizePerWinner(totalPool, winnerCount);
        totalPayout = winnerCount * prizePerUser;
      } else {
        prizePerUser = existing?.prize || 500.0;
        totalPayout = winnerCount * prizePerUser;
      }

      // 發放獎金給每位猜中者 (若 prizePerUser > 0)
      if (prizePerUser > 0) {
        for (const pred of winningPredictions) {
          // 加值使用者的 UserAccount
          await tx.userAccount.upsert({
            where: { userId: pred.userId },
            create: {
              userId: pred.userId,
              balance: 10000.0 + prizePerUser,
            },
            update: {
              balance: { increment: prizePerUser },
            },
          });

          // 記錄發放日誌 (具備 @@unique([eventId, userId]) 防重複發放)
          await tx.eventRewardLog.upsert({
            where: {
              eventId_userId: {
                eventId,
                userId: pred.userId,
              },
            },
            create: {
              eventId,
              userId: pred.userId,
              amount: prizePerUser,
              choice: normalizedChampion,
            },
            update: {
              amount: prizePerUser,
              choice: normalizedChampion,
            },
          });
        }
      }

      // 更新 SpecialEvent 狀態
      const settledEvent = await tx.specialEvent.upsert({
        where: { id: eventId },
        create: {
          id: eventId,
          title: existing?.title || defaultTitle,
          prize: prizePerUser,
          winningChoice: normalizedChampion,
          isLocked: true,
          isSettled: true,
          settledAt: new Date(),
          winnerCount,
          totalPayout,
        },
        update: {
          winningChoice: normalizedChampion,
          prize: prizePerUser,
          isLocked: true,
          isSettled: true,
          settledAt: new Date(),
          winnerCount,
          totalPayout,
        },
      });

      return {
        winnerCount,
        totalPayout,
        winningChoice: champion,
        settledAt: settledEvent.settledAt,
      };
    });

    revalidatePath('/events');
    revalidatePath('/quantum-nexus-77/events');

    return {
      success: true,
      data: result,
    };
  } catch (err: any) {
    console.error('[Admin Settle Champion Error]:', err);
    return {
      success: false,
      error: err.message || '結算發放過程中發生錯誤。',
    };
  }
}

/**
 * 管理員手動開關企劃截止鎖定
 */
export async function toggleEventLockAction(eventId: string = HOLO_NEW_YEAR_GAME_FEST_EVENT_ID, lock: boolean) {
  // 1. 驗證管理員身份
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (sessionToken !== getExpectedAuthToken()) {
    return { success: false, error: '未授權的管理員操作。' };
  }

  try {
    const existing = await prisma.specialEvent.findUnique({
      where: { id: eventId },
    });

    if (existing && existing.isSettled) {
      return { success: false, error: '該企劃已結算，無法再變更鎖定狀態。' };
    }

    const defaultTitle = getDefaultEventTitle(eventId);

    const updated = await prisma.specialEvent.upsert({
      where: { id: eventId },
      create: {
        id: eventId,
        title: existing?.title || defaultTitle,
        isLocked: lock,
        lockedAt: lock ? new Date() : null,
      },
      update: {
        isLocked: lock,
        lockedAt: lock ? new Date() : null,
      },
    });

    revalidatePath('/events');
    revalidatePath('/quantum-nexus-77/events');
    revalidatePath('/quantum-nexus-77/review');

    return {
      success: true,
      isLocked: updated.isLocked,
      lockedAt: updated.lockedAt,
    };
  } catch (err: any) {
    console.error('[Admin Toggle Lock Error]:', err);
    return {
      success: false,
      error: err.message || '更新鎖定狀態時發生錯誤。',
    };
  }
}

/**
 * 管理員切換特別企劃歸檔狀態
 */
export async function toggleEventArchiveAction(eventId: string = HOLO_NEW_YEAR_GAME_FEST_EVENT_ID, archive: boolean) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (sessionToken !== getExpectedAuthToken()) {
    return { success: false, error: '未授權的管理員操作。' };
  }

  try {
    await patchSpecialEventSchemaIfNeeded();

    const existing = await prisma.specialEvent.findUnique({
      where: { id: eventId },
    });

    const defaultTitle = getDefaultEventTitle(eventId);

    const updated = await prisma.specialEvent.upsert({
      where: { id: eventId },
      create: {
        id: eventId,
        title: existing?.title || defaultTitle,
        isLocked: archive ? true : false,
        isArchived: archive,
      },
      update: {
        isArchived: archive,
        ...(archive ? { isLocked: true } : {}),
      },
    });

    revalidatePath('/events');
    revalidatePath('/quantum-nexus-77/events');
    revalidatePath('/quantum-nexus-77/review');

    return {
      success: true,
      isArchived: updated.isArchived,
      isLocked: updated.isLocked,
    };
  } catch (err: any) {
    console.error('[Admin Toggle Archive Error]:', err);
    return {
      success: false,
      error: err.message || '更新歸檔狀態時發生錯誤。',
    };
  }
}

/**
 * 補結算 [ホロ年末CUP2026] 預測之「總預測」組別（不動 A/B/C 已發放金額與紀錄）
 */
export async function settleYearEndCupOverallAction(
  eventId: string,
  overallTop3Raw: [string, string, string] | string
) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (sessionToken !== getExpectedAuthToken()) {
    return { success: false, error: '未授權的管理員操作。' };
  }

  if (eventId !== HOLO_YEAR_END_CUP_EVENT_ID) {
    return { success: false, error: '此操作僅適用於 [ホロ年末CUP2026] 預測。' };
  }

  const overallTop3 = parseYearEndCupOverallTop3(overallTop3Raw);
  if (!overallTop3) {
    return { success: false, error: '請為總預測選出 3 位不重複的最終前三名。' };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.specialEvent.findUnique({
        where: { id: eventId },
      });

      if (!existing || !existing.isSettled) {
        throw new Error('請先完成 A、B、C 組結算。');
      }

      const existingWinning = parseYearEndCupWinningResult(existing.winningChoice);
      if (!existingWinning || existingWinning.overall !== null) {
        throw new Error('總預測已完成結算發放，無法重複補發。');
      }

      const updatedWinning: YearEndCupWinningResult = {
        ...existingWinning,
        overall: overallTop3,
      };
      const normalizedWinning = JSON.stringify(updatedWinning);

      const allPredictions = await tx.eventPrediction.findMany({
        where: { eventId },
      });
      const existingLogs = await tx.eventRewardLog.findMany({
        where: { eventId },
        select: { userId: true },
      });

      const winnerUserIds = new Set(existingLogs.map((l) => l.userId));
      let overallWinnerCount = 0;
      let overallPayout = 0;

      for (const pred of allPredictions) {
        const preds = parseYearEndCupUserPredictions(pred.choice);
        const overallEval = evaluateYearEndCupGroupPayout('overall', preds.overall, overallTop3);
        if (!overallEval.won || overallEval.amount <= 0) continue;

        overallWinnerCount += 1;
        overallPayout += overallEval.amount;
        winnerUserIds.add(pred.userId);

        await tx.userAccount.upsert({
          where: { userId: pred.userId },
          create: {
            userId: pred.userId,
            balance: 10000.0 + overallEval.amount,
          },
          update: {
            balance: { increment: overallEval.amount },
          },
        });

        await tx.eventRewardLog.upsert({
          where: {
            eventId_userId: {
              eventId,
              userId: pred.userId,
            },
          },
          create: {
            eventId,
            userId: pred.userId,
            amount: overallEval.amount,
            choice: formatYearEndCupChoiceSummary(pred.choice),
          },
          update: {
            amount: { increment: overallEval.amount },
            choice: formatYearEndCupChoiceSummary(pred.choice),
          },
        });
      }

      const updatedEvent = await tx.specialEvent.update({
        where: { id: eventId },
        data: {
          winningChoice: normalizedWinning,
          totalPayout: (existing.totalPayout || 0) + overallPayout,
          winnerCount: winnerUserIds.size,
        },
      });

      return {
        overallWinnerCount,
        overallPayout,
        totalWinnerCount: updatedEvent.winnerCount,
        totalPayout: updatedEvent.totalPayout,
        winningChoice: normalizedWinning,
      };
    });

    revalidatePath('/events');
    revalidatePath('/quantum-nexus-77/events');
    revalidatePath('/');

    return {
      success: true,
      data: result,
    };
  } catch (err: any) {
    console.error('[Admin Settle YearEndCup Overall Error]:', err);
    return {
      success: false,
      error: err.message || '補發總預測獎金時發生錯誤。',
    };
  }
}

