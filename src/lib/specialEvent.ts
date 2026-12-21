import { prisma } from '@/lib/prisma';
import {
  HOLO_KOUSHIEN_EVENT_ID,
  JUMP_KING_EVENT_ID,
  YUBI_SUMO_EVENT_ID,
  HOLO_TRIATHLON_EVENT_ID,
  HOLO_TRIATHLON_TITLE,
  HOLO_YEAR_END_CUP_EVENT_ID,
  HOLO_YEAR_END_CUP_TITLE,
  HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE,
  HOLO_NEW_YEAR_GAME_FEST_EVENT_ID,
  HOLO_NEW_YEAR_GAME_FEST_TITLE,
  HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE,
} from '@/utils/eventDeadline';

let isSchemaPatched = false;

/**
 * 確保線上 SQLite 資料表安全相容 isArchived 欄位
 */
export async function patchSpecialEventSchemaIfNeeded() {
  if (isSchemaPatched) return;
  try {
    // 若線上資料庫尚未執行 prisma db push，自動補齊 isArchived 欄位
    await prisma.$executeRawUnsafe(
      'ALTER TABLE SpecialEvent ADD COLUMN isArchived BOOLEAN NOT NULL DEFAULT 0;'
    );
  } catch {
    // 欄位已存在或非 SQLite，忽略
  }
  isSchemaPatched = true;
}

/**
 * 取得特別企劃資料，並針對已結束之歷屆企劃自動同步結束折疊與鎖定
 */
export async function getOrSyncSpecialEvent(eventId: string = HOLO_NEW_YEAR_GAME_FEST_EVENT_ID) {
  await patchSpecialEventSchemaIfNeeded();

  let specialEvent: any = null;
  try {
    specialEvent = await prisma.specialEvent.findUnique({
      where: { id: eventId },
    });
  } catch (err) {
    console.warn('[SpecialEvent] findUnique failed:', err);
  }

  const isNewYearGameFest = eventId === HOLO_NEW_YEAR_GAME_FEST_EVENT_ID;
  const isYearEndCup = eventId === HOLO_YEAR_END_CUP_EVENT_ID;
  const isTriathlon = eventId === HOLO_TRIATHLON_EVENT_ID;
  const isYubiSumo = eventId === YUBI_SUMO_EVENT_ID;
  const isJumpKing = eventId === JUMP_KING_EVENT_ID;

  let defaultTitle = '特別企劃';
  if (isNewYearGameFest) {
    defaultTitle = HOLO_NEW_YEAR_GAME_FEST_TITLE;
  } else if (isYearEndCup) {
    defaultTitle = HOLO_YEAR_END_CUP_TITLE;
  } else if (isTriathlon) {
    defaultTitle = HOLO_TRIATHLON_TITLE;
  } else if (isYubiSumo) {
    defaultTitle = 'ゆび相撲大会 預測';
  } else if (isJumpKing) {
    defaultTitle = 'JUMP KING HOLORACE 優勝者到達地點預測';
  } else {
    defaultTitle = 'ホロライブ甲子園2026 冠軍預測';
  }

  const defaultPrize = isNewYearGameFest
    ? HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE
    : isYearEndCup
    ? HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE
    : isTriathlon
    ? 15000.0
    : isYubiSumo || isJumpKing
    ? 5000.0
    : 500.0;
  // ホロ新春ゲーム祭2027 預設開放；其餘歷屆企劃皆已結束歸檔並鎖定
  const defaultLocked = isNewYearGameFest ? false : true;
  const defaultArchived = isNewYearGameFest ? false : true;

  // 1. 若資料庫尚無此企劃紀錄，自動初始化
  if (!specialEvent) {
    try {
      specialEvent = await prisma.specialEvent.create({
        data: {
          id: eventId,
          title: defaultTitle,
          prize: defaultPrize,
          isLocked: defaultLocked,
          isArchived: defaultArchived,
        },
      });
    } catch {
      specialEvent = {
        id: eventId,
        title: defaultTitle,
        prize: defaultPrize,
        winningChoice: null,
        isLocked: defaultLocked,
        lockedAt: null,
        isSettled: false,
        settledAt: null,
        totalPayout: 0,
        winnerCount: 0,
        isArchived: defaultArchived,
      };
    }
  } else if (
    (!specialEvent.isArchived &&
      (specialEvent.id === HOLO_KOUSHIEN_EVENT_ID ||
        specialEvent.id === JUMP_KING_EVENT_ID ||
        specialEvent.id === YUBI_SUMO_EVENT_ID ||
        specialEvent.id === HOLO_TRIATHLON_EVENT_ID ||
        specialEvent.id === HOLO_YEAR_END_CUP_EVENT_ID)) ||
    (isYubiSumo && specialEvent.title !== defaultTitle)
  ) {
    // 2. 若線上既有資料庫活動尚未標記為結束，或 ゆび相撲大会 名稱尚未更新，自動同步為已結束(折疊)、鎖定與新名稱
    try {
      specialEvent = await prisma.specialEvent.update({
        where: { id: eventId },
        data: {
          isArchived: true,
          isLocked: true,
          ...(isYubiSumo || (specialEvent.title !== defaultTitle && !specialEvent.isSettled)
            ? { title: defaultTitle }
            : {}),
        },
      });
    } catch {
      specialEvent = {
        ...specialEvent,
        isArchived: true,
        isLocked: true,
        title: defaultTitle,
      };
    }
  } else if (isJumpKing && specialEvent && specialEvent.title !== defaultTitle && !specialEvent.isSettled) {
    // 3. 若標題需要更新且尚未結算，自動同步新標題
    try {
      specialEvent = await prisma.specialEvent.update({
        where: { id: eventId },
        data: {
          title: defaultTitle,
        },
      });
    } catch {
      specialEvent = {
        ...specialEvent,
        title: defaultTitle,
      };
    }
  } else if (isYearEndCup && specialEvent && !specialEvent.isSettled && specialEvent.prize !== defaultPrize) {
    // 4. 同步尚未結算的 [ホロ年末CUP2026] 最高單組參考獎金
    try {
      specialEvent = await prisma.specialEvent.update({
        where: { id: eventId },
        data: {
          prize: defaultPrize,
        },
      });
    } catch {
      specialEvent = {
        ...specialEvent,
        prize: defaultPrize,
      };
    }
  }

  return specialEvent;
}
