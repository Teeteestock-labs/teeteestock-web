import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import Link from 'next/link';
import AdminLoginForm from '../AdminLoginForm';
import AdminLogoutButton from '../AdminLogoutButton';
import { AUTH_COOKIE_NAME, getExpectedAuthToken } from '@/app/api/admin-auth/route';
import {
  HOLO_KOUSHIEN_EVENT_ID,
  JUMP_KING_EVENT_ID,
  YUBI_SUMO_EVENT_ID,
  HOLO_TRIATHLON_EVENT_ID,
  HOLO_YEAR_END_CUP_EVENT_ID,
  HOLO_NEW_YEAR_GAME_FEST_EVENT_ID,
  JUMP_KING_LIVE_URL,
  YUBI_SUMO_LIVE_URL,
  HOLO_TRIATHLON_LIVE_URL,
  HOLO_YEAR_END_CUP_LIVE_URL,
  HOLO_NEW_YEAR_GAME_FEST_LIVE_URL,
  HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE,
  HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE,
  NEW_YEAR_GAME_FEST_CHOICES,
  JUMP_KING_CHOICES,
  YUBI_SUMO_CHOICES,
  TRIATHLON_CONTESTANT_NAMES,
  YEAR_END_CUP_GROUPS,
  VALID_SCHOOL_CHOICES,
  calculateDynamicEventPool,
  parseTriathlonTrifecta,
  parseYearEndCupUserPredictions,
  parseNewYearGameFestSelections,
} from '@/utils/eventDeadline';
import { getOrSyncSpecialEvent } from '@/lib/specialEvent';
import AdminEventsClient, { type EventData } from './AdminEventsClient';

export const dynamic = 'force-dynamic';

async function loadEventData(
  eventId: string,
  choices: readonly string[],
  isDynamic: boolean = false,
  liveUrl?: string | null
): Promise<EventData> {
  const specialEvent = await getOrSyncSpecialEvent(eventId);

  const allPredictions = await prisma.eventPrediction.findMany({
    where: { eventId },
    orderBy: { createdAt: 'desc' },
  });

  const totalPredictions = allPredictions.length;

  const countsMap = new Map<string, number>();
  for (const choice of choices) {
    countsMap.set(choice, 0);
  }
  const isNewYearGameFest = eventId === HOLO_NEW_YEAR_GAME_FEST_EVENT_ID;
  const isYearEndCup = eventId === HOLO_YEAR_END_CUP_EVENT_ID;
  const isTriathlon = eventId === HOLO_TRIATHLON_EVENT_ID;
  for (const p of allPredictions) {
    if (isNewYearGameFest) {
      const parsed = parseNewYearGameFestSelections(p.choice);
      if (parsed) {
        countsMap.set(parsed.champion, (countsMap.get(parsed.champion) || 0) + 1);
      }
    } else if (isYearEndCup) {
      const parsed = parseYearEndCupUserPredictions(p.choice);
      for (const group of YEAR_END_CUP_GROUPS) {
        if (parsed[group.key]) {
          countsMap.set(group.label, (countsMap.get(group.label) || 0) + 1);
        }
      }
    } else if (isTriathlon) {
      const parsed = parseTriathlonTrifecta(p.choice);
      if (parsed) {
        for (const name of parsed) {
          countsMap.set(name, (countsMap.get(name) || 0) + 1);
        }
      }
    } else {
      countsMap.set(p.choice, (countsMap.get(p.choice) || 0) + 1);
    }
  }

  const options = choices.map((choiceName) => {
    const count = countsMap.get(choiceName) || 0;
    const percentage = totalPredictions > 0 ? Math.round((count / totalPredictions) * 100) : 0;
    return {
      name: choiceName,
      count,
      percentage,
    };
  });

  const recentPredictions = allPredictions.slice(0, 50).map((p) => ({
    userId: p.userId,
    choice: p.choice,
    createdAt: p.createdAt.toISOString(),
  }));

  const totalPool = isNewYearGameFest
    ? HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE
    : isYearEndCup
    ? HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE
    : isTriathlon
    ? 15000
    : isDynamic
    ? calculateDynamicEventPool(totalPredictions)
    : specialEvent.totalPayout || specialEvent.prize || 500.0;

  return {
    id: specialEvent.id,
    title: specialEvent.title,
    prize: specialEvent.prize,
    totalPool,
    isDynamicPool: isDynamic,
    liveStreamUrl: liveUrl || null,
    isLocked: specialEvent.isLocked,
    lockedAt: specialEvent.lockedAt?.toISOString() || null,
    isSettled: specialEvent.isSettled,
    isArchived: Boolean(specialEvent.isArchived),
    winningChoice: specialEvent.winningChoice,
    settledAt: specialEvent.settledAt?.toISOString() || null,
    winnerCount: specialEvent.winnerCount,
    totalPayout: specialEvent.totalPayout,
    totalPredictions,
    options,
    recentPredictions,
    ...(isNewYearGameFest || isTriathlon || isYearEndCup
      ? { allPredictionChoices: allPredictions.map((p) => p.choice) }
      : {}),
  };
}

export default async function AdminEventsPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const isAuthenticated = sessionToken === getExpectedAuthToken();

  if (!isAuthenticated) {
    return <AdminLoginForm />;
  }

  // 0. 取得 ホロ新春ゲーム祭2027（當前進行中企劃）
  const newYearGameFestData = await loadEventData(
    HOLO_NEW_YEAR_GAME_FEST_EVENT_ID,
    NEW_YEAR_GAME_FEST_CHOICES,
    false,
    HOLO_NEW_YEAR_GAME_FEST_LIVE_URL
  );

  // 1. 取得 [ホロ年末CUP2026] 預測（歷屆企劃）
  const yearEndCupData = await loadEventData(
    HOLO_YEAR_END_CUP_EVENT_ID,
    YEAR_END_CUP_GROUPS.map((g) => g.label),
    false,
    HOLO_YEAR_END_CUP_LIVE_URL
  );

  // 2. 取得 ホロドリトライアスロン 三連單（歷屆企劃）
  const triathlonData = await loadEventData(
    HOLO_TRIATHLON_EVENT_ID,
    TRIATHLON_CONTESTANT_NAMES,
    false,
    HOLO_TRIATHLON_LIVE_URL
  );

  // 3. 取得 ゆび相撲大会 預測（歷屆企劃）
  const yubiSumoData = await loadEventData(
    YUBI_SUMO_EVENT_ID,
    YUBI_SUMO_CHOICES,
    true,
    YUBI_SUMO_LIVE_URL
  );

  // 4. 取得 JUMP KING HOLORACE（歷屆企劃）
  const jumpKingData = await loadEventData(
    JUMP_KING_EVENT_ID,
    JUMP_KING_CHOICES,
    true,
    JUMP_KING_LIVE_URL
  );

  // 5. 取得甲子園 2026（歷屆已結束企劃）
  const holoKoushienData = await loadEventData(
    HOLO_KOUSHIEN_EVENT_ID,
    VALID_SCHOOL_CHOICES,
    false,
    null
  );

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-4 md:p-8 font-sans select-none selection:bg-pink-500/30 selection:text-pink-200">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Navigation & Logout */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link
              href="/quantum-nexus-77/review"
              className="text-sm font-semibold text-gray-400 hover:text-pink-400 flex items-center gap-1 transition-colors"
            >
              ← 返回情報審查中樞
            </Link>
            <span className="text-gray-700">|</span>
            <Link
              href="/events"
              target="_blank"
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              前台企劃頁面 ↗
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-gray-600 hidden sm:inline">
              台北時間: {new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}
            </span>
            <AdminLogoutButton />
          </div>
        </div>

        {/* Header */}
        <header className="bg-gray-900/40 border border-gray-800/80 p-6 rounded-2xl backdrop-blur-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-amber-400 via-pink-400 to-purple-400 tracking-tight">
              特別企劃管理中樞
            </h1>
            <p className="text-xs text-gray-400 mt-1 font-mono">
              社群重大賽事預測 · ホロ新春ゲーム祭2027 &amp; 歷屆企劃派彩管理
            </p>
          </div>
        </header>

        {/* Client Interface */}
        <AdminEventsClient events={[newYearGameFestData, yearEndCupData, triathlonData, yubiSumoData, jumpKingData, holoKoushienData]} />
      </div>
    </div>
  );
}
