"use client";

import { useState } from "react";
import { Trophy, Coins, Users, CheckCircle2, Circle, AlertTriangle, ShieldCheck, Lock, Unlock, FolderArchive, ChevronDown, ExternalLink } from "lucide-react";
import {
  settleChampionAction,
  settleYearEndCupOverallAction,
  toggleEventLockAction,
  toggleEventArchiveAction,
} from "./actions";
import {
  HOLO_TRIATHLON_EVENT_ID,
  HOLO_YEAR_END_CUP_EVENT_ID,
  HOLO_NEW_YEAR_GAME_FEST_EVENT_ID,
  HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE,
  HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE,
  NEW_YEAR_GAME_FEST_ITEMS,
  NEW_YEAR_GAME_FEST_CHOICES,
  type NewYearGameFestItemKey,
  formatNewYearGameFestOptionLabel,
  parseNewYearGameFestSelections,
  evaluateNewYearGameFestPayout,
  computeNewYearGameFestBreakdown,
  formatNewYearGameFestSummary,
  TRIATHLON_CONTESTANTS,
  YEAR_END_CUP_GROUPS,
  YEAR_END_CUP_OVERALL_VACANT_LABEL,
  type YearEndCupGroupKey,
  type YearEndCupWinningResult,
  parseTriathlonTrifecta,
  formatTriathlonTrifecta,
  evaluateTriathlonPayout,
  parseYearEndCupUserPredictions,
  parseYearEndCupWinningResult,
  evaluateYearEndCupGroupPayout,
  evaluateYearEndCupTotalPayout,
  formatYearEndCupChoiceSummary,
  formatYearEndCupWinningSummary,
  formatYearEndCupContestantLabel,
  computeYearEndCupWinningBreakdown,
} from "@/utils/eventDeadline";

export interface OptionStat {
  name: string;
  count: number;
  percentage: number;
}

export interface EventData {
  id: string;
  title: string;
  prize: number;
  totalPool?: number;
  isDynamicPool?: boolean;
  liveStreamUrl?: string | null;
  isLocked: boolean;
  lockedAt: string | null;
  isSettled: boolean;
  isArchived: boolean;
  winningChoice: string | null;
  settledAt: string | null;
  winnerCount: number;
  totalPayout: number;
  totalPredictions: number;
  options: OptionStat[];
  allPredictionChoices?: string[];
  recentPredictions: {
    userId: string;
    choice: string;
    createdAt: string;
  }[];
}

interface AdminEventCardProps {
  initialData: EventData;
}

export function AdminEventCard({ initialData }: AdminEventCardProps) {
  const [data, setData] = useState<EventData>(initialData);
  const isNewYearGameFest = data.id === HOLO_NEW_YEAR_GAME_FEST_EVENT_ID;
  const isYearEndCup = data.id === HOLO_YEAR_END_CUP_EVENT_ID;
  const isTriathlon = data.id === HOLO_TRIATHLON_EVENT_ID;
  const [newYearGameFestResults, setNewYearGameFestResults] = useState<Record<NewYearGameFestItemKey, string>>(
    () => {
      const parsed = parseNewYearGameFestSelections(data.winningChoice);
      const init = {} as Record<NewYearGameFestItemKey, string>;
      for (const item of NEW_YEAR_GAME_FEST_ITEMS) {
        init[item.key] = parsed ? parsed[item.key] : '';
      }
      return init;
    }
  );
  const [yearEndCupResults, setYearEndCupResults] = useState<Record<YearEndCupGroupKey, [string, string, string]>>(
    () => {
      const parsed = parseYearEndCupWinningResult(data.winningChoice);
      return {
        A: parsed?.A || ['', '', ''],
        B: parsed?.B || ['', '', ''],
        C: parsed?.C || ['', '', ''],
        overall: parsed?.overall || ['', '', ''],
      };
    }
  );
  const [triathlonPicks, setTriathlonPicks] = useState<[string, string, string]>(
    () => parseTriathlonTrifecta(data.winningChoice) || ['', '', '']
  );
  const [selectedChampion, setSelectedChampion] = useState<string | null>(data.winningChoice);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [overallSupplementPicks, setOverallSupplementPicks] = useState<[string, string, string]>(['', '', '']);
  const [showOverallConfirmModal, setShowOverallConfirmModal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const isSettled = data.isSettled;
  const isEnded = data.isSettled || data.isArchived;
  const parsedSettledWinning =
    isYearEndCup && isSettled ? parseYearEndCupWinningResult(data.winningChoice) : null;
  const canSettleOverallSupplement = Boolean(
    isYearEndCup && isSettled && parsedSettledWinning && parsedSettledWinning.overall === null
  );
  const [isExpanded, setIsExpanded] = useState<boolean>(
    !isEnded || (!data.isArchived && canSettleOverallSupplement)
  );

  const isOverallSupplementReady = Boolean(
    overallSupplementPicks[0] && overallSupplementPicks[1] && overallSupplementPicks[2]
  );

  const updateOverallSupplementSlot = (slotIdx: 0 | 1 | 2, value: string) => {
    if (!canSettleOverallSupplement) return;
    const next: [string, string, string] = [...overallSupplementPicks] as [string, string, string];
    if (value) {
      for (let i = 0; i < 3; i++) {
        if (i !== slotIdx && next[i] === value) {
          next[i] = '';
        }
      }
    }
    next[slotIdx] = value;
    setOverallSupplementPicks(next);
  };

  const updateNewYearGameFestItem = (itemKey: NewYearGameFestItemKey, value: string) => {
    if (isSettled) return;
    const next: Record<NewYearGameFestItemKey, string> = {
      ...newYearGameFestResults,
      [itemKey]: value,
    };
    setNewYearGameFestResults(next);
    const allValid = NEW_YEAR_GAME_FEST_ITEMS.every(
      (item) => (NEW_YEAR_GAME_FEST_CHOICES as readonly string[]).includes(next[item.key])
    );
    setSelectedChampion(allValid ? JSON.stringify(next) : null);
  };

  const updateYearEndCupSlot = (groupKey: YearEndCupGroupKey, slotIdx: 0 | 1 | 2, value: string) => {
    if (isSettled) return;
    const nextGroup: [string, string, string] = [...yearEndCupResults[groupKey]] as [string, string, string];
    if (value) {
      for (let i = 0; i < 3; i++) {
        if (i !== slotIdx && nextGroup[i] === value) {
          nextGroup[i] = '';
        }
      }
    }
    nextGroup[slotIdx] = value;
    const nextAll: Record<YearEndCupGroupKey, [string, string, string]> = {
      ...yearEndCupResults,
      [groupKey]: nextGroup,
    };
    setYearEndCupResults(nextAll);

    const abcReady = (['A', 'B', 'C'] as const).every((k) => nextAll[k][0] && nextAll[k][1] && nextAll[k][2]);
    if (abcReady) {
      const payload: YearEndCupWinningResult = {
        A: nextAll.A,
        B: nextAll.B,
        C: nextAll.C,
        overall: null,
      };
      setSelectedChampion(JSON.stringify(payload));
    } else {
      setSelectedChampion(null);
    }
  };

  const updateTriathlonSlot = (slotIdx: 0 | 1 | 2, value: string) => {
    if (isSettled) return;
    const next: [string, string, string] = [...triathlonPicks] as [string, string, string];
    if (value) {
      for (let i = 0; i < 3; i++) {
        if (i !== slotIdx && next[i] === value) {
          next[i] = '';
        }
      }
    }
    next[slotIdx] = value;
    setTriathlonPicks(next);
    setSelectedChampion(next[0] && next[1] && next[2] ? formatTriathlonTrifecta(next) : null);
  };

  const handleTriathlonCardClick = (jpName: string) => {
    if (isSettled) return;
    const existingIdx = triathlonPicks.indexOf(jpName);
    if (existingIdx !== -1) {
      updateTriathlonSlot(existingIdx as 0 | 1 | 2, '');
      return;
    }
    const emptyIdx = triathlonPicks.findIndex((p) => !p);
    if (emptyIdx !== -1) {
      updateTriathlonSlot(emptyIdx as 0 | 1 | 2, jpName);
    }
  };

  // 切換手動截止鎖定
  const handleToggleLock = async (targetLock: boolean) => {
    if (isSettled) return;
    setIsSubmitting(true);
    setNotification(null);

    try {
      const res = await toggleEventLockAction(data.id, targetLock);
      if (!res.success) {
        setNotification({ type: 'error', message: res.error || '切換鎖定狀態失敗。' });
        return;
      }

      setData((prev) => ({
        ...prev,
        isLocked: res.isLocked!,
        lockedAt: res.lockedAt ? new Date(res.lockedAt).toISOString() : null,
      }));

      setNotification({
        type: 'success',
        message: targetLock
          ? '🔒 企劃預測已手動截止鎖定！前台已禁止玩家點選與提交。'
          : '🟢 企劃預測已重新開放！前台玩家可自由選擇與提交。',
      });
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || '網路異常。' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 切換歸檔/結束狀態
  const handleToggleArchive = async (targetArchive: boolean) => {
    setIsSubmitting(true);
    setNotification(null);

    try {
      const res = await toggleEventArchiveAction(data.id, targetArchive);
      if (!res.success) {
        setNotification({ type: 'error', message: res.error || '切換歸檔狀態失敗。' });
        return;
      }

      setData((prev) => ({
        ...prev,
        isArchived: res.isArchived!,
        isLocked: res.isLocked !== undefined ? res.isLocked : prev.isLocked,
      }));

      setNotification({
        type: 'success',
        message: targetArchive
          ? '📁 企劃已成功標記為結束！'
          : '📂 企劃已解除結束標記！',
      });
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || '網路異常。' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenConfirm = () => {
    if (isSettled) return;
    if (!selectedChampion) {
      setNotification({ type: 'error', message: '請先在下方卡片中選擇一個選項作為最終優勝結果。' });
      return;
    }
    setShowConfirmModal(true);
  };

  const handleConfirmSettle = async () => {
    if (!selectedChampion || isSettled) return;

    setIsSubmitting(true);
    setNotification(null);

    try {
      const res = await settleChampionAction(data.id, selectedChampion);
      if (!res.success) {
        setNotification({ type: 'error', message: res.error || '結算失敗。' });
        setShowConfirmModal(false);
        return;
      }

      // 結算成功
      const result = res.data!;
      const payoutPerWinner = result.winnerCount > 0 ? Math.round(result.totalPayout / result.winnerCount) : 0;

      setData((prev) => ({
        ...prev,
        isLocked: true,
        isSettled: true,
        winningChoice: result.winningChoice,
        settledAt: result.settledAt ? new Date(result.settledAt).toISOString() : new Date().toISOString(),
        winnerCount: result.winnerCount,
        totalPayout: result.totalPayout,
        prize: isNewYearGameFest
          ? HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE
          : isYearEndCup
          ? HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE
          : isTriathlon
          ? 15000
          : payoutPerWinner,
      }));

      setShowConfirmModal(false);
      setNotification({
        type: 'success',
        message: isNewYearGameFest
          ? `🏆 結算成功！ホロ新春ゲーム祭2027 結果【${formatNewYearGameFestSummary(result.winningChoice)}】已公佈，共 ${result.winnerCount} 位玩家中獎（總發放額 ${result.totalPayout.toLocaleString()} $TEE）！`
          : isYearEndCup
          ? `🏆 結算成功！[ホロ年末CUP2026] 結果已公佈，共 ${result.winnerCount} 位玩家中獎（總發放額 ${result.totalPayout.toLocaleString()} $TEE）！`
          : isTriathlon
          ? `🏆 結算成功！最終結果【${result.winningChoice}】已公佈，共 ${result.winnerCount} 位玩家中獎（總發放額 ${result.totalPayout.toLocaleString()} $TEE）！`
          : `🏆 結算成功！本屆優勝【${result.winningChoice}】已公佈，已為 ${result.winnerCount} 位猜中者每人發放 ${payoutPerWinner.toLocaleString()} $TEE（總發放額 ${result.totalPayout.toLocaleString()} $TEE）！`,
      });
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || '網路異常，結算失敗。' });
      setShowConfirmModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmOverallSupplement = async () => {
    if (!canSettleOverallSupplement || !isOverallSupplementReady || isSubmitting) return;
    setIsSubmitting(true);
    setNotification(null);

    try {
      const res = await settleYearEndCupOverallAction(data.id, overallSupplementPicks);
      if (!res.success || !res.data) {
        setNotification({ type: 'error', message: res.error || '補發總預測獎金失敗，請稍後再試。' });
        setShowOverallConfirmModal(false);
        return;
      }

      const result = res.data;
      setData((prev) => ({
        ...prev,
        winningChoice: result.winningChoice,
        winnerCount: result.totalWinnerCount,
        totalPayout: result.totalPayout,
      }));
      setYearEndCupResults((prev) => ({
        ...prev,
        overall: overallSupplementPicks,
      }));
      setSelectedChampion(result.winningChoice);
      setShowOverallConfirmModal(false);
      setNotification({
        type: 'success',
        message: `🏆 總預測補結算完成！共 ${result.overallWinnerCount} 位玩家補發 ${result.overallPayout.toLocaleString()} $TEE（A/B/C 已發放紀錄維持不動）。`,
      });
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || '網路異常，補發失敗。' });
      setShowOverallConfirmModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSpecialPriority = data.id === 'yubi_sumo_tournament' && selectedChampion === 'PekoViVi決賽對決（優先選項）';
  const selectedStat = data.options.find((o) => o.name === selectedChampion);
  const yearEndCupPreview = (() => {
    const emptyPerGroup: Record<YearEndCupGroupKey, number> = { A: 0, B: 0, C: 0, overall: 0 };
    if (!isYearEndCup || !selectedChampion) {
      return { winnerCount: 0, totalPayout: 0, perGroupWinners: emptyPerGroup };
    }
    const list = data.allPredictionChoices || data.recentPredictions.map((p) => p.choice);
    let winnerCount = 0;
    let totalPayout = 0;
    for (const c of list) {
      const evalRes = evaluateYearEndCupTotalPayout(c, selectedChampion);
      if (evalRes.totalAmount > 0) {
        winnerCount += 1;
        totalPayout += evalRes.totalAmount;
      }
      for (const g of YEAR_END_CUP_GROUPS) {
        if (evalRes.groups[g.key].won) {
          emptyPerGroup[g.key] += 1;
        }
      }
    }
    return { winnerCount, totalPayout, perGroupWinners: emptyPerGroup };
  })();

  const overallSupplementPreview = (() => {
    if (!canSettleOverallSupplement || !isOverallSupplementReady) {
      return { winnerCount: 0, totalPayout: 0 };
    }
    const list = data.allPredictionChoices || data.recentPredictions.map((p) => p.choice);
    let winnerCount = 0;
    let totalPayout = 0;
    for (const c of list) {
      const preds = parseYearEndCupUserPredictions(c);
      const evalRes = evaluateYearEndCupGroupPayout('overall', preds.overall, overallSupplementPicks);
      if (evalRes.won && evalRes.amount > 0) {
        winnerCount += 1;
        totalPayout += evalRes.amount;
      }
    }
    return { winnerCount, totalPayout };
  })();

  const yearEndCupWinningBreakdown = (() => {
    if (!isYearEndCup) return [];
    const list = data.allPredictionChoices || data.recentPredictions.map((p) => p.choice);
    const settledParsed = isSettled ? parseYearEndCupWinningResult(data.winningChoice) : null;
    const pickReadyTop3 = (gk: 'A' | 'B' | 'C') => {
      if (isSettled) return settledParsed?.[gk] || null;
      const arr = yearEndCupResults[gk];
      return arr[0] && arr[1] && arr[2] ? arr : null;
    };
    const overallTop3 = isSettled
      ? (settledParsed?.overall ?? (canSettleOverallSupplement && isOverallSupplementReady ? overallSupplementPicks : null))
      : null;
    return computeYearEndCupWinningBreakdown(list, {
      A: pickReadyTop3('A'),
      B: pickReadyTop3('B'),
      C: pickReadyTop3('C'),
      overall: overallTop3,
    });
  })();

  const triathlonBreakdown = (() => {
    if (!isTriathlon || !selectedChampion) {
      return { exactCount: 0, anyOrderCount: 0, firstOnlyCount: 0, winnerCount: 0, totalPayout: 0 };
    }
    const list = data.allPredictionChoices || data.recentPredictions.map((p) => p.choice);
    let exactCount = 0;
    let anyOrderCount = 0;
    let firstOnlyCount = 0;
    let totalPayout = 0;
    for (const c of list) {
      const res = evaluateTriathlonPayout(c, selectedChampion);
      if (res.tier === 'EXACT_ALL') exactCount += 1;
      else if (res.tier === 'ANY_ORDER_ALL') anyOrderCount += 1;
      else if (res.tier === 'FIRST_ONLY') firstOnlyCount += 1;
      totalPayout += res.amount;
    }
    return {
      exactCount,
      anyOrderCount,
      firstOnlyCount,
      winnerCount: exactCount + anyOrderCount + firstOnlyCount,
      totalPayout,
    };
  })();

  const newYearGameFestBreakdown = (() => {
    if (!isNewYearGameFest) return [];
    const list = data.allPredictionChoices || data.recentPredictions.map((p) => p.choice);
    const winningTarget = isSettled ? data.winningChoice : selectedChampion;
    return computeNewYearGameFestBreakdown(list, winningTarget);
  })();
  const newYearGameFestPreview = {
    winnerCount: newYearGameFestBreakdown.reduce((acc, r) => acc + r.count, 0),
    totalPayout: newYearGameFestBreakdown.reduce((acc, r) => acc + r.subtotal, 0),
  };

  const estimatedWinners = isNewYearGameFest
    ? newYearGameFestPreview.winnerCount
    : isYearEndCup
    ? yearEndCupPreview.winnerCount
    : isTriathlon
    ? triathlonBreakdown.winnerCount
    : isSpecialPriority
    ? data.totalPredictions
    : (selectedStat ? selectedStat.count : 0);
  const isDynamic = Boolean(data.isDynamicPool);
  const currentTotalPool = isDynamic ? (data.totalPool || 5000) : (data.prize * data.totalPredictions);
  const estimatedPrizePerWinner = isSpecialPriority
    ? 1000
    : isDynamic
    ? (estimatedWinners > 0 ? Math.floor((currentTotalPool / estimatedWinners) / 10) * 10 : 0)
    : data.prize;
  const estimatedPayout = isNewYearGameFest
    ? newYearGameFestPreview.totalPayout
    : isYearEndCup
    ? yearEndCupPreview.totalPayout
    : isTriathlon
    ? triathlonBreakdown.totalPayout
    : estimatedWinners * estimatedPrizePerWinner;
  const formattedWinningDisplay = isNewYearGameFest
    ? formatNewYearGameFestSummary(data.winningChoice)
    : isYearEndCup
    ? formatYearEndCupWinningSummary(data.winningChoice)
    : data.winningChoice || '';

  return (
    <div className="space-y-6 font-mono">
      {/* 通知橫幅 */}
      {notification && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${
            notification.type === 'success'
              ? 'bg-[#00FFA3]/15 border-[#00FFA3]/50 text-[#E6FFF5]'
              : 'bg-red-950/60 border-red-500/50 text-red-200'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            {notification.type === 'success' ? (
              <ShieldCheck className="w-5 h-5 text-[#00FFA3] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-xs opacity-60 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* 企劃主容器（已結束企劃支援折疊） */}
      <div className="rounded-2xl border border-gray-800 bg-gray-900/40 shadow-xl backdrop-blur-md overflow-hidden transition-all">
        {/* 卡片頂部摘要列 (點擊可展開/收合) */}
        <div
          onClick={() => setIsExpanded(!isExpanded)}
          className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer select-none transition-colors ${
            isEnded ? 'hover:bg-gray-850/60 bg-gray-900/70' : 'border-b border-gray-800 bg-gray-900/60'
          }`}
        >
          <div className="flex items-center gap-3.5 truncate">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-md ${
              isSettled
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : data.isArchived
                ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                : 'bg-emerald-500/20 border-emerald-500/40 text-[#00FFA3]'
            }`}>
              <Trophy className="w-5 h-5" />
            </div>

            <div className="space-y-1 truncate text-left">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-base sm:text-lg font-black text-white truncate">
                  {data.title}
                </span>
                {isSettled ? (
                  <>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                      <Trophy className="w-3 h-3 text-amber-400" />
                      已結算落幕
                    </span>
                    {canSettleOverallSupplement && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-[#00FFA3] border border-[#00FFA3]/40 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00FFA3] animate-pulse" />
                        可補結算總預測
                      </span>
                    )}
                  </>
                ) : data.isLocked ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-red-400" />
                    預測已截止
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00FFA3] animate-pulse" />
                    預測開放中
                  </span>
                )}
                {data.isArchived && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30 flex items-center gap-1">
                    <FolderArchive className="w-3 h-3 text-blue-400" />
                    已折疊保存
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 text-xs text-gray-400 font-mono flex-wrap">
                <span className="text-gray-500">ID: {data.id}</span>
                <span className="text-gray-700">•</span>
                {isNewYearGameFest ? (
                  <span className="text-amber-200">
                    最高獎勵 {HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE.toLocaleString()} $TEE（依猜中項目數階梯發放）
                  </span>
                ) : isYearEndCup ? (
                  <span className="text-amber-200">
                    四組獨立固定獎勵（最高單組 {HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE.toLocaleString()} $TEE）
                  </span>
                ) : isTriathlon ? (
                  <span className="text-amber-200">最高獎勵 15,000 $TEE（階級固定發放）</span>
                ) : isDynamic ? (
                  <span className="text-amber-200">總獎金池 {currentTotalPool.toLocaleString()} $TEE</span>
                ) : (
                  <span className="text-amber-200">單人獎金 {data.prize.toLocaleString()} $TEE</span>
                )}
                <span className="text-gray-700">•</span>
                <span>總預測 {data.totalPredictions} 人</span>
                {isSettled && data.winningChoice && (
                  <>
                    <span className="text-gray-700">•</span>
                    <span className="text-yellow-400 font-bold">結果：【{formattedWinningDisplay}】</span>
                    <span className="text-gray-700">•</span>
                    <span className="text-emerald-400">總發放 {data.totalPayout.toLocaleString()} $TEE ({data.winnerCount}人)</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-end md:self-center" onClick={(e) => e.stopPropagation()}>
            {data.liveStreamUrl && (
              <a
                href={data.liveStreamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-red-600/15 hover:bg-red-600/25 border border-red-500/40 text-xs font-bold text-red-300 hover:text-red-200 flex items-center gap-1.5 transition-all shadow-sm"
              >
                <span>📺 直播觀看</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            <button
              type="button"
              onClick={() => handleToggleArchive(!data.isArchived)}
              disabled={isSubmitting}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                data.isArchived
                  ? 'border-amber-500/50 bg-amber-950/30 text-amber-300 hover:bg-amber-950/60'
                  : 'border-gray-750 bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              <FolderArchive className="w-3.5 h-3.5 text-amber-400" />
              <span>{data.isArchived ? "解除結束標記" : "標記為結束"}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-3.5 py-2 rounded-xl bg-gray-800/80 hover:bg-gray-800 border border-gray-700 text-xs font-bold text-gray-200 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <span>{isExpanded ? "收合企劃" : "展開企劃詳情"}</span>
              <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>

        {/* 展開時顯示之完整管理與統計內容 */}
        {isExpanded && (
          <div className="p-6 space-y-8 border-t border-gray-800/80 bg-gray-950/20 animate-in fade-in slide-in-from-top-2 duration-300">
            {/* 手動控制截止鎖定控制列 */}
            <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-white">企劃預測截止控制</span>
                  {isSettled ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      已結算公佈
                    </span>
                  ) : data.isLocked ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                      🔒 預測已手動截止
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      🟢 預測開放中
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400">
                  {isSettled
                    ? "本企劃已結算發放完畢，預測全面停止。"
                    : data.isLocked
                    ? `已於 ${data.lockedAt ? new Date(data.lockedAt).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' }) : '後台'} 手動截止預測，前台已鎖定禁選。`
                    : "預測處於開放中，前台顯示「🟢 企劃預測開放中」，玩家可隨時選擇與更新。"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {!isSettled && (
                  data.isLocked ? (
                    <button
                      type="button"
                      onClick={() => handleToggleLock(false)}
                      disabled={isSubmitting}
                      className="px-4 py-2.5 rounded-xl border border-emerald-500/50 bg-emerald-950/30 text-emerald-300 text-xs font-black hover:bg-emerald-950/60 transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/20"
                    >
                      <Unlock className="w-4 h-4 text-emerald-400" />
                      <span>重新開放預測</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleLock(true)}
                      disabled={isSubmitting}
                      className="px-4 py-2.5 rounded-xl border border-red-500/50 bg-red-950/30 text-red-300 text-xs font-black hover:bg-red-950/60 transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/20"
                    >
                      <Lock className="w-4 h-4 text-red-400" />
                      <span>手動截止預測（鎖定）</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {/* 企劃狀態總覽卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* 卡片 1: 企劃狀態 */}
              <div className="bg-gray-900/50 border border-gray-800 p-5 rounded-2xl flex flex-col justify-between">
                <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">企劃狀態</span>
                <div className="mt-2 space-y-1.5">
                  {data.isArchived && (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-500/50 text-blue-300 text-xs font-black">
                        <FolderArchive className="w-3.5 h-3.5 text-blue-400" />
                        已歸檔書籤保存
                      </span>
                    </div>
                  )}
                  {isSettled ? (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-black">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        已結算公佈
                      </span>
                    </div>
                  ) : data.isLocked ? (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/50 text-red-300 text-xs font-black">
                        <Lock className="w-3.5 h-3.5 text-red-400" />
                        已手動截止
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-xs font-black">
                        <span className="w-2 h-2 rounded-full bg-[#00FFA3] animate-pulse" />
                        預測開放中
                      </span>
                    </div>
                  )}
                </div>
                <span className="text-[11px] text-gray-500 mt-2 truncate">ID: {data.id}</span>
              </div>

              {/* 卡片 2: 獎金池資訊 */}
              <div className="bg-gray-900/50 border border-gray-800 p-5 rounded-2xl flex flex-col justify-between">
                <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">
                  {isNewYearGameFest ? "最高獎勵" : isYearEndCup ? "單組最高獎勵" : isTriathlon ? "階級固定獎金" : isDynamic ? "當前總獎金池" : "單人獲獎獎金"}
                </span>
                <div className="flex items-center gap-2 mt-2">
                  <Coins className="w-5 h-5 text-amber-400" />
                  <span className="text-2xl font-black text-[#FFD700]">
                    {isNewYearGameFest
                      ? HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE.toLocaleString()
                      : isYearEndCup
                      ? HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE.toLocaleString()
                      : isTriathlon
                      ? "15,000"
                      : isDynamic
                      ? currentTotalPool.toLocaleString()
                      : data.prize.toLocaleString()}
                  </span>
                  <span className="text-xs text-gray-400 font-bold">$TEE</span>
                </div>
                <span className="text-[11px] text-gray-500 mt-2">
                  {isNewYearGameFest
                    ? "依猜中項目數 1～9 項固定發放"
                    : isYearEndCup
                    ? "依各組與玩法固定獎金累加全額發放"
                    : isTriathlon
                    ? "順序全中15,000 / 全中錯序7,500 / 第一名2,500"
                    : isDynamic
                    ? "基礎5000，每超10人+5000（均分取至十位數）"
                    : "由所有猜中者全額領取"}
                </span>
              </div>

              {/* 卡片 3: 總參與人數 */}
              <div className="bg-gray-900/50 border border-gray-800 p-5 rounded-2xl flex flex-col justify-between">
                <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">總預測人次</span>
                <div className="flex items-center gap-2 mt-2">
                  <Users className="w-5 h-5 text-purple-400" />
                  <span className="text-2xl font-black text-white">{data.totalPredictions}</span>
                  <span className="text-xs text-gray-400">人</span>
                </div>
                <span className="text-[11px] text-gray-500 mt-2">有效預測資料數</span>
              </div>

              {/* 卡片 4: 冠軍與發放金額 */}
              <div className="bg-gray-900/50 border border-gray-800 p-5 rounded-2xl flex flex-col justify-between">
                <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">
                  {isSettled ? "結算成果" : "預計發放總額"}
                </span>
                <div className="mt-2">
                  {isSettled ? (
                    <div className="flex flex-col">
                      <span className="text-sm font-black text-amber-400 truncate">
                        🏆 {formattedWinningDisplay}
                      </span>
                      <span className="text-xs text-gray-300 font-bold mt-1">
                        共 {data.winnerCount} 人 · 總額 {data.totalPayout.toLocaleString()} $TEE
                      </span>
                    </div>
                  ) : selectedChampion ? (
                    <div className="flex flex-col">
                      <span className="text-sm font-black text-[#00FFA3] truncate">
                        {isNewYearGameFest
                          ? formatNewYearGameFestSummary(selectedChampion)
                          : isYearEndCup
                          ? formatYearEndCupWinningSummary(selectedChampion)
                          : selectedChampion}
                      </span>
                      <span className="text-xs text-gray-400 mt-1">
                        {isNewYearGameFest || isYearEndCup || isTriathlon
                          ? `預估 ${estimatedPayout.toLocaleString()} $TEE (共 ${estimatedWinners} 人中獎)`
                          : isDynamic
                          ? `每人約 ${estimatedPrizePerWinner.toLocaleString()} $TEE (共 ${estimatedWinners} 人 · 總 ${estimatedPayout.toLocaleString()} $TEE)`
                          : `預估 ${estimatedPayout.toLocaleString()} $TEE (${estimatedWinners} 人)`}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-500">
                      {isNewYearGameFest
                        ? "請指定全部 9 個項目結果試算"
                        : isYearEndCup
                        ? "請指定 A / B / C 三組前三名試算"
                        : isTriathlon
                        ? "請指定 1st / 2nd / 3rd 試算"
                        : "請選取下方選項試算"}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-gray-500 mt-2">
                  {isSettled && data.settledAt
                    ? `結算於 ${new Date(data.settledAt).toLocaleDateString('zh-TW')}`
                    : "點擊按鈕確認後即刻加值"}
                </span>
              </div>
            </div>

            {/* 選項與結果設定區塊 */}
            <section className="bg-gray-900/40 border border-gray-800 p-6 rounded-2xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-4">
                <div>
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-400" />
                    本次企劃預測選項與得票統計
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    {canSettleOverallSupplement
                      ? "A、B、C 三組已完成發放且維持不動；總預測可單獨補選前三名並補發獎金。"
                      : isSettled
                      ? "本企劃已完成結算，優勝選項已公佈在前台特別企劃頁面。"
                      : "點選最終賽事結果選項，點擊下方「確認優勝」按鈕後將立即對外公佈並自動加值獎金。"}
                  </p>
                </div>

                {!isSettled ? (
                  <button
                    type="button"
                    onClick={handleOpenConfirm}
                    disabled={!selectedChampion || isSubmitting}
                    className={`px-6 py-3 rounded-xl font-black text-sm tracking-wide transition-all shadow-xl flex items-center justify-center gap-2 select-none ${
                      selectedChampion
                        ? "bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:brightness-110 active:scale-95 cursor-pointer shadow-amber-950/40"
                        : "bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed"
                    }`}
                  >
                    <Trophy className="w-4 h-4 text-slate-950" />
                    <span>確認優勝並發放獎金</span>
                  </button>
                ) : canSettleOverallSupplement ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (isOverallSupplementReady && !isSubmitting) {
                        setShowOverallConfirmModal(true);
                      }
                    }}
                    disabled={!isOverallSupplementReady || isSubmitting}
                    className={`px-6 py-3 rounded-xl font-black text-sm tracking-wide transition-all shadow-xl flex items-center justify-center gap-2 select-none ${
                      isOverallSupplementReady && !isSubmitting
                        ? "bg-gradient-to-r from-[#00FFA3] to-emerald-400 text-slate-950 hover:brightness-110 active:scale-95 cursor-pointer shadow-emerald-950/40"
                        : "bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed"
                    }`}
                  >
                    <Trophy className="w-4 h-4" />
                    <span>確認總預測並補發獎金</span>
                  </button>
                ) : null}
              </div>

              {/* ホロ新春ゲーム祭2027：9 項季節結果統一結算面板 */}
              {isNewYearGameFest && (
                <div className="p-4 rounded-xl bg-gray-950/60 border border-amber-500/30 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-black text-amber-300">
                      {isSettled
                        ? "全部 9 個項目已完成結算與獎金發放。"
                        : "指定 8 項遊戲與總冠軍的最終結果（春／夏／秋／冬），選滿 9 項即可試算並發放獎金"}
                    </span>
                    {!isSettled && Object.values(newYearGameFestResults).some(Boolean) && (
                      <button
                        type="button"
                        onClick={() => {
                          const cleared = {} as Record<NewYearGameFestItemKey, string>;
                          for (const item of NEW_YEAR_GAME_FEST_ITEMS) {
                            cleared[item.key] = '';
                          }
                          setNewYearGameFestResults(cleared);
                          setSelectedChampion(null);
                        }}
                        className="text-[11px] text-gray-400 hover:text-white underline cursor-pointer"
                      >
                        全部清空
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {NEW_YEAR_GAME_FEST_ITEMS.map((item) => (
                      <div
                        key={item.key}
                        className={`p-3 rounded-xl bg-gray-900/80 border space-y-1.5 ${
                          item.key === 'champion' ? 'border-amber-500/40' : 'border-gray-800'
                        }`}
                      >
                        <label
                          htmlFor={`admin-nygf-${item.key}`}
                          className={`text-xs font-black block ${
                            item.key === 'champion' ? 'text-amber-300' : 'text-white'
                          }`}
                        >
                          {item.key === 'champion' ? '🏆 總冠軍' : item.label}
                        </label>
                        <select
                          id={`admin-nygf-${item.key}`}
                          disabled={isSettled}
                          value={newYearGameFestResults[item.key]}
                          onChange={(e) => updateNewYearGameFestItem(item.key, e.target.value)}
                          className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400 disabled:opacity-60"
                        >
                          <option value="">-- 請選擇 --</option>
                          {NEW_YEAR_GAME_FEST_CHOICES.map((season) => (
                            <option key={season} value={season}>
                              {formatNewYearGameFestOptionLabel(item.key, season)}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ホロ新春ゲーム祭2027：猜中項目數中獎人數統計表（僅有人數 > 0 之級距顯示） */}
              {isNewYearGameFest && newYearGameFestBreakdown.length > 0 && (
                <div className="p-4 rounded-xl bg-gray-950/60 border border-emerald-500/30 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-emerald-300">
                        各猜中項目數中獎統計
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-[#00FFA3] border border-[#00FFA3]/30">
                        {isSettled ? '最終結算統計' : '即時試算'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-gray-400">
                      共 {newYearGameFestPreview.winnerCount} 人中獎
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono border-collapse">
                      <thead className="bg-gray-900/80 text-gray-400 border-b border-gray-800">
                        <tr>
                          <th scope="col" className="py-2 px-3 text-left whitespace-nowrap">猜中項目數</th>
                          <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">猜中人數</th>
                          <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">單人獎金</th>
                          <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">小計發放</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/60">
                        {newYearGameFestBreakdown.map((row) => (
                          <tr key={row.hitCount} className="hover:bg-gray-800/30">
                            <td className="py-2 px-3 font-bold text-amber-200 whitespace-nowrap">
                              {row.hitCount} 項
                            </td>
                            <td className="py-2 px-3 text-right font-bold text-[#00FFA3] tabular-nums whitespace-nowrap">
                              {row.count} 人
                            </td>
                            <td className="py-2 px-3 text-right text-gray-300 tabular-nums whitespace-nowrap">
                              {row.unitPrize.toLocaleString()} $TEE
                            </td>
                            <td className="py-2 px-3 text-right font-bold text-[#FFD700] tabular-nums whitespace-nowrap">
                              {row.subtotal.toLocaleString()} $TEE
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-gray-900/60 border-t border-gray-700/80 font-bold">
                        <tr>
                          <td className="py-2 px-3 text-left text-gray-300">合計</td>
                          <td className="py-2 px-3 text-right text-[#00FFA3] tabular-nums whitespace-nowrap">
                            {newYearGameFestPreview.winnerCount} 人
                          </td>
                          <td className="py-2 px-3" />
                          <td className="py-2 px-3 text-right text-[#FFD700] tabular-nums whitespace-nowrap">
                            {newYearGameFestPreview.totalPayout.toLocaleString()} $TEE
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* [ホロ年末CUP2026] A / B / C 三組前三名統一結算面板（含總預測事後補結算） */}
              {isYearEndCup && (
                <div className="p-4 rounded-xl bg-gray-950/60 border border-amber-500/30 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-black text-amber-300">
                      {canSettleOverallSupplement
                        ? "A、B、C 三組已發放且維持不動；若總預測恢復，請選出總預測前三名並點擊「確認總預測並補發獎金」進行補發。"
                        : isSettled && parsedSettledWinning?.overall
                        ? "四組結果皆已完成結算與發放。"
                        : `指定 A、B、C 三組最終前三名結果（選滿即可發放；總預測將自動標記為「${YEAR_END_CUP_OVERALL_VACANT_LABEL}」）`}
                    </span>
                    {!isSettled && selectedChampion && (
                      <button
                        type="button"
                        onClick={() => {
                          setYearEndCupResults({ A: ['', '', ''], B: ['', '', ''], C: ['', '', ''], overall: ['', '', ''] });
                          setSelectedChampion(null);
                        }}
                        className="text-[11px] text-gray-400 hover:text-white underline cursor-pointer"
                      >
                        全部清空
                      </button>
                    )}
                    {canSettleOverallSupplement && overallSupplementPicks.some(Boolean) && (
                      <button
                        type="button"
                        onClick={() => setOverallSupplementPicks(['', '', ''])}
                        className="text-[11px] text-gray-400 hover:text-white underline cursor-pointer"
                      >
                        清空重選
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {YEAR_END_CUP_GROUPS.map((group) => {
                      const isGroupPaid =
                        isSettled && (group.key !== "overall" || Boolean(parsedSettledWinning?.overall));

                      return (
                        <div key={group.key} className="p-3.5 rounded-xl bg-gray-900/80 border border-gray-800 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-white">{group.label}</span>
                              {isGroupPaid && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  已發放
                                </span>
                              )}
                              {group.key === "overall" && canSettleOverallSupplement && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-[#00FFA3] border border-[#00FFA3]/30">
                                  開放補發
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-gray-400">{group.count} 名參賽</span>
                          </div>
                          {group.key === "overall" ? (
                            !isSettled ? (
                              <div className="py-3 px-3 rounded-lg bg-gray-950/80 border border-amber-500/30 text-xs font-bold text-amber-300 text-center">
                                {YEAR_END_CUP_OVERALL_VACANT_LABEL}（無須選擇，確認發放後前台將顯示此狀態）
                              </div>
                            ) : canSettleOverallSupplement ? (
                              <div className="space-y-2.5">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  {(['🥇 1st', '🥈 2nd', '🥉 3rd'] as const).map((rankLabel, slotIdx) => (
                                    <div key={rankLabel} className="space-y-1">
                                      <label className="text-[10px] font-bold text-gray-400 block">{rankLabel}</label>
                                      <select
                                        disabled={isSubmitting}
                                        value={overallSupplementPicks[slotIdx]}
                                        onChange={(e) => updateOverallSupplementSlot(slotIdx as 0 | 1 | 2, e.target.value)}
                                        className="w-full bg-gray-950 border border-emerald-500/50 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-[#00FFA3] disabled:opacity-60"
                                      >
                                        <option value="">-- 第 {slotIdx + 1} 名 --</option>
                                        {YEAR_END_CUP_GROUPS.filter((g) => g.key !== "overall").map((subGroup) => (
                                          <optgroup
                                            key={subGroup.key}
                                            label={subGroup.label}
                                            className="bg-gray-950 text-amber-300"
                                          >
                                            {subGroup.contestants.map((name) => (
                                              <option key={name} value={name} className="bg-gray-950 text-white">
                                                {formatYearEndCupContestantLabel(name)}
                                              </option>
                                            ))}
                                          </optgroup>
                                        ))}
                                      </select>
                                    </div>
                                  ))}
                                </div>
                                {isOverallSupplementReady && (
                                  <div className="py-2 px-3 rounded-lg bg-emerald-500/10 border border-[#00FFA3]/30 text-[11px] font-bold text-[#00FFA3]">
                                    本次預計補發 {overallSupplementPreview.winnerCount} 人 · 共{" "}
                                    {overallSupplementPreview.totalPayout.toLocaleString()} $TEE（A/B/C 已發放不動）
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                {(['🥇 1st', '🥈 2nd', '🥉 3rd'] as const).map((rankLabel, slotIdx) => (
                                  <div key={rankLabel} className="space-y-1">
                                    <label className="text-[10px] font-bold text-gray-400 block">{rankLabel}</label>
                                    <select
                                      disabled
                                      value={parsedSettledWinning?.overall?.[slotIdx] || ''}
                                      className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white opacity-60"
                                    >
                                      <option value="">-- 第 {slotIdx + 1} 名 --</option>
                                      {YEAR_END_CUP_GROUPS.filter((g) => g.key !== "overall").map((subGroup) => (
                                        <optgroup
                                          key={subGroup.key}
                                          label={subGroup.label}
                                          className="bg-gray-950 text-amber-300"
                                        >
                                          {subGroup.contestants.map((name) => (
                                            <option key={name} value={name} className="bg-gray-950 text-white">
                                              {formatYearEndCupContestantLabel(name)}
                                            </option>
                                          ))}
                                        </optgroup>
                                      ))}
                                    </select>
                                  </div>
                                ))}
                              </div>
                            )
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {(['🥇 1st', '🥈 2nd', '🥉 3rd'] as const).map((rankLabel, slotIdx) => (
                                <div key={rankLabel} className="space-y-1">
                                  <label className="text-[10px] font-bold text-gray-400 block">{rankLabel}</label>
                                  <select
                                    disabled={isSettled}
                                    value={yearEndCupResults[group.key][slotIdx]}
                                    onChange={(e) => updateYearEndCupSlot(group.key, slotIdx as 0 | 1 | 2, e.target.value)}
                                    className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400 disabled:opacity-60"
                                  >
                                    <option value="">-- 第 {slotIdx + 1} 名 --</option>
                                    {group.contestants.map((name) => (
                                      <option key={name} value={name}>
                                        {formatYearEndCupContestantLabel(name)}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 各組各選項猜中人數統計表（僅有猜中項目時顯示） */}
              {isYearEndCup && yearEndCupWinningBreakdown.length > 0 && (() => {
                const totalWinningEntries = yearEndCupWinningBreakdown.reduce((acc, r) => acc + r.count, 0);
                const totalWinningAmount = yearEndCupWinningBreakdown.reduce((acc, r) => acc + r.subtotal, 0);
                const hasOverallRow = yearEndCupWinningBreakdown.some((r) => r.groupKey === 'overall');
                return (
                  <div className="p-4 rounded-xl bg-gray-950/60 border border-emerald-500/30 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-emerald-300">
                          {hasOverallRow
                            ? 'A / B / C / 總預測 各組各選項猜中人數'
                            : 'A / B / C 各組各選項猜中人數'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-[#00FFA3] border border-[#00FFA3]/30">
                          {isSettled ? (canSettleOverallSupplement && isOverallSupplementReady ? '含總預測補發試算' : '最終結算統計') : '即時試算'}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-gray-400">
                        共 {totalWinningEntries} 組次猜中
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs font-mono border-collapse">
                        <thead className="bg-gray-900/80 text-gray-400 border-b border-gray-800">
                          <tr>
                            <th scope="col" className="py-2 px-3 text-left whitespace-nowrap">組別</th>
                            <th scope="col" className="py-2 px-3 text-left whitespace-nowrap">選項（玩法）</th>
                            <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">猜中人數</th>
                            <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">單筆獎金</th>
                            <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">小計發放</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800/60">
                          {yearEndCupWinningBreakdown.map((row) => (
                            <tr key={`${row.groupKey}-${row.betType}`} className="hover:bg-gray-800/30">
                              <td className="py-2 px-3 font-bold text-amber-200 whitespace-nowrap">
                                <span>{row.groupLabel}</span>
                                {canSettleOverallSupplement && row.groupKey === 'overall' && (
                                  <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-[#00FFA3] border border-[#00FFA3]/30">
                                    待補發
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-white whitespace-nowrap">
                                {row.betLabel}
                              </td>
                              <td className="py-2 px-3 text-right font-bold text-[#00FFA3] tabular-nums whitespace-nowrap">
                                {row.count} 人
                              </td>
                              <td className="py-2 px-3 text-right text-gray-300 tabular-nums whitespace-nowrap">
                                {row.unitPrize.toLocaleString()} $TEE
                              </td>
                              <td className="py-2 px-3 text-right font-bold text-[#FFD700] tabular-nums whitespace-nowrap">
                                {row.subtotal.toLocaleString()} $TEE
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-gray-900/60 border-t border-gray-700/80 font-bold">
                          <tr>
                            <td colSpan={2} className="py-2 px-3 text-left text-gray-300">
                              合計
                            </td>
                            <td className="py-2 px-3 text-right text-[#00FFA3] tabular-nums whitespace-nowrap">
                              {totalWinningEntries} 組次
                            </td>
                            <td className="py-2 px-3" />
                            <td className="py-2 px-3 text-right text-[#FFD700] tabular-nums whitespace-nowrap">
                              {totalWinningAmount.toLocaleString()} $TEE
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {/* 三連單前三名結果指定面板（僅 ホロドリトライアスロン 三連單 顯示） */}
              {isTriathlon && (
                <div className="p-4 rounded-xl bg-gray-950/60 border border-amber-500/30 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-black text-amber-300">
                      指定最終前三名結果（可於下拉選單選擇，或直接依序點選下方選手卡片）
                    </span>
                    {!isSettled && triathlonPicks.some(Boolean) && (
                      <button
                        type="button"
                        onClick={() => {
                          setTriathlonPicks(['', '', '']);
                          setSelectedChampion(null);
                        }}
                        className="text-[11px] text-gray-400 hover:text-white underline cursor-pointer"
                      >
                        清空重選
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {([
                      { idx: 0 as const, label: '🥇 1st（金牌）', border: 'border-amber-400/70 text-amber-300' },
                      { idx: 1 as const, label: '🥈 2nd（銀牌）', border: 'border-slate-300/60 text-slate-200' },
                      { idx: 2 as const, label: '🥉 3rd（銅牌）', border: 'border-orange-500/70 text-orange-300' },
                    ]).map((slot) => (
                      <div key={slot.idx} className={`p-3 rounded-xl bg-gray-900/80 border ${slot.border} space-y-1.5`}>
                        <label className="text-[11px] font-black block">{slot.label}</label>
                        <select
                          disabled={isSettled}
                          value={triathlonPicks[slot.idx]}
                          onChange={(e) => updateTriathlonSlot(slot.idx, e.target.value)}
                          className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-400 disabled:opacity-60"
                        >
                          <option value="">-- 請選擇第 {slot.idx + 1} 名 --</option>
                          {TRIATHLON_CONTESTANTS.map((c) => (
                            <option key={c.id} value={c.jp}>
                              {c.jp} ({c.en})
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 選項卡片 Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.options.map((option, idx) => {
                  const triathlonRankIdx = isTriathlon ? triathlonPicks.indexOf(option.name) : -1;
                  const isWinner = isNewYearGameFest || isYearEndCup
                    ? false
                    : isTriathlon
                    ? isSettled && (parseTriathlonTrifecta(data.winningChoice)?.includes(option.name) ?? false)
                    : isSettled && data.winningChoice === option.name;
                  const isSelected = isNewYearGameFest || isYearEndCup
                    ? false
                    : isTriathlon
                    ? triathlonRankIdx !== -1
                    : selectedChampion === option.name;
                  const isSpecialOption = data.id === 'yubi_sumo_tournament' && option.name === 'PekoViVi決賽對決（優先選項）';
                  const optPrizePerUser = isSpecialOption
                    ? 1000
                    : isDynamic
                    ? (option.count > 0 ? Math.floor((currentTotalPool / option.count) / 10) * 10 : currentTotalPool)
                    : data.prize;

                  return (
                    <div
                      key={option.name}
                      onClick={() => {
                        if (!isSettled && !isYearEndCup && !isNewYearGameFest) {
                          if (isTriathlon) {
                            handleTriathlonCardClick(option.name);
                          } else {
                            setSelectedChampion(option.name);
                          }
                        }
                      }}
                      className={`p-4 rounded-xl border transition-all select-none ${
                        isWinner
                          ? "bg-amber-950/30 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.25)] ring-1 ring-amber-500"
                          : isSelected
                          ? "bg-emerald-950/20 border-[#00FFA3] shadow-[0_0_15px_rgba(0,255,163,0.2)] cursor-pointer"
                          : isSettled || isYearEndCup || isNewYearGameFest
                          ? "bg-[#0b0e14] border-gray-800/80 cursor-default"
                          : "bg-[#10141d] border-gray-800 hover:border-gray-600 hover:bg-[#141a26] cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-black text-sm sm:text-base text-white">
                            {option.name}
                          </span>
                          {isTriathlon && triathlonRankIdx !== -1 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              {triathlonRankIdx === 0 ? '🥇 1st' : triathlonRankIdx === 1 ? '🥈 2nd' : '🥉 3rd'}
                            </span>
                          )}
                          {isSpecialOption && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              ★ 優先選項（全員1,000 $TEE）
                            </span>
                          )}
                          {isWinner && !isTriathlon && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950 flex items-center gap-1">
                              🏆 優勝結果
                            </span>
                          )}
                        </div>

                        {!isSettled && !isYearEndCup && !isNewYearGameFest && (
                          <div>
                            {isSelected ? (
                              <CheckCircle2 className="w-5 h-5 text-[#00FFA3]" />
                            ) : (
                              <Circle className="w-5 h-5 text-gray-600" />
                            )}
                          </div>
                        )}
                      </div>

                      {/* 票數與佔比 */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-mono">
                          <span className="text-gray-400">
                            {isNewYearGameFest
                              ? `總冠軍票數：${option.count} 票`
                              : isYearEndCup
                              ? `已鎖定 ${option.count} 人`
                              : isTriathlon
                              ? `入選前三 ${option.count} 次`
                              : `${option.count} 票`}
                          </span>
                          <span className="text-gray-300 font-bold">{option.percentage}%</span>
                        </div>
                        {/* 進度條 */}
                        <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isWinner
                                ? "bg-gradient-to-r from-amber-400 to-yellow-300"
                                : isSelected
                                ? "bg-gradient-to-r from-[#00FFA3] to-emerald-400"
                                : "bg-gray-600"
                            }`}
                            style={{ width: `${option.percentage}%` }}
                          />
                        </div>
                      </div>

                      {/* 發放獎金試算 */}
                      {!isTriathlon && !isYearEndCup && !isNewYearGameFest && (
                        <div className="mt-3 pt-3 border-t border-gray-800/60 flex items-center justify-between text-[11px] text-gray-400 font-mono">
                          <span>{isSpecialOption ? "若開出全員每人獲得：" : isDynamic ? "若中每人均分：" : "若獲勝總發放："}</span>
                          <span className="text-amber-300 font-bold">
                            {isSpecialOption
                              ? "1,000 $TEE"
                              : isDynamic
                              ? `${optPrizePerUser.toLocaleString()} $TEE`
                              : `${(option.count * data.prize).toLocaleString()} $TEE`}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 已結算大提示 */}
              {isSettled && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/40 via-yellow-950/30 to-amber-950/40 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
                    <div>
                      <p className="text-sm font-black text-amber-200">
                        本企劃已於 {data.settledAt ? new Date(data.settledAt).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' }) : ''} 圓滿結算！
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {isNewYearGameFest || isYearEndCup || isTriathlon
                          ? `本屆結果為【${formattedWinningDisplay}】，共 ${data.winnerCount} 名玩家中獎，總發放額 ${data.totalPayout.toLocaleString()} $TEE。`
                          : `本屆結果為【${data.winningChoice}】，共 ${data.winnerCount} 名預測正確者每人獲得 ${data.prize.toLocaleString()} $TEE（總額 ${data.totalPayout.toLocaleString()} $TEE）。`}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-2 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-bold text-center">
                    獎金已全數發放完畢
                  </div>
                </div>
              )}
            </section>

            {/* 使用者預測清單 (最新 50 筆) */}
            <section className="bg-gray-900/40 border border-gray-800 p-6 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-gray-400" />
                最新預測紀錄 (近期 50 筆)
              </h3>

              {data.recentPredictions.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500 border border-dashed border-gray-800 rounded-xl">
                  目前尚無預測紀錄
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-gray-900/80 text-gray-400 border-b border-gray-800">
                      <tr>
                        <th className="py-2.5 px-4">使用者識別</th>
                        <th className="py-2.5 px-4">預測選項</th>
                        <th className="py-2.5 px-4">狀態</th>
                        <th className="py-2.5 px-4 text-right">預測時間</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/60">
                      {data.recentPredictions.map((pred, i) => {
                        const nygfRes =
                          isNewYearGameFest && isSettled && data.winningChoice
                            ? evaluateNewYearGameFestPayout(pred.choice, data.winningChoice)
                            : null;
                        const yearEndRes =
                          isYearEndCup && isSettled && data.winningChoice
                            ? evaluateYearEndCupTotalPayout(pred.choice, data.winningChoice)
                            : null;
                        const triathlonRes =
                          isTriathlon && isSettled && data.winningChoice
                            ? evaluateTriathlonPayout(pred.choice, data.winningChoice)
                            : null;
                        const isWinner = isNewYearGameFest
                          ? Boolean(nygfRes && nygfRes.amount > 0)
                          : isYearEndCup
                          ? Boolean(yearEndRes && yearEndRes.totalAmount > 0)
                          : isTriathlon
                          ? Boolean(triathlonRes && triathlonRes.amount > 0)
                          : isSettled && pred.choice === data.winningChoice;
                        const formattedChoice = isNewYearGameFest
                          ? formatNewYearGameFestSummary(pred.choice)
                          : isYearEndCup
                          ? formatYearEndCupChoiceSummary(pred.choice)
                          : pred.choice;

                        return (
                          <tr key={i} className="hover:bg-gray-800/30">
                            <td className="py-2.5 px-4 text-gray-300 font-bold truncate max-w-[200px]">
                              {pred.userId}
                            </td>
                            <td className="py-2.5 px-4 text-white">
                              {formattedChoice}
                            </td>
                            <td className="py-2.5 px-4">
                              {isSettled ? (
                                isWinner ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                    {isNewYearGameFest && nygfRes
                                      ? `猜中 ${nygfRes.hitCount} 項 (+${nygfRes.amount.toLocaleString()} $TEE)`
                                      : isYearEndCup && yearEndRes
                                      ? `中獎 +${yearEndRes.totalAmount.toLocaleString()} $TEE（中 ${yearEndRes.wonGroupCount} 組）`
                                      : isTriathlon && triathlonRes
                                      ? `${triathlonRes.label}（獲 ${triathlonRes.amount.toLocaleString()} $TEE）`
                                      : `猜中（獲 ${data.prize.toLocaleString()} $TEE）`}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-800 text-gray-500">
                                    未猜中
                                  </span>
                                )
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                  已記錄
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right text-gray-500">
                              {new Date(pred.createdAt).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {/* 二度確認結算 Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-amber-500/60 max-w-lg w-full rounded-2xl p-6 shadow-2xl shadow-amber-950/30 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 border-b border-gray-800 pb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">
                  確認公佈本屆優勝並發放獎金
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  此操作不可撤回，請仔細確認以下發放參數
                </p>
              </div>
            </div>

            <div className="space-y-3 bg-gray-950/70 p-4 rounded-xl border border-gray-800 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-gray-800/80 gap-2">
                <span className="text-gray-400 shrink-0">
                  {isNewYearGameFest ? "9 項最終結果：" : isYearEndCup ? "最終結算結果：" : isTriathlon ? "前三名結果：" : "優勝結果選項："}
                </span>
                <span className="text-sm font-black text-amber-400 text-right">
                  【{isNewYearGameFest ? formatNewYearGameFestSummary(selectedChampion) : isYearEndCup ? formatYearEndCupWinningSummary(selectedChampion) : selectedChampion}】
                </span>
              </div>
              {isNewYearGameFest ? (
                <>
                  {newYearGameFestBreakdown.map((row) => (
                    <div key={row.hitCount} className="flex justify-between items-center py-1 border-b border-gray-800/80">
                      <span className="text-gray-400">
                        猜中 {row.hitCount} 項 ({row.unitPrize.toLocaleString()} $TEE)：
                      </span>
                      <span className="font-bold text-amber-300">{row.count} 人</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                    <span className="text-gray-400">總中獎玩家數：</span>
                    <span className="text-sm font-black text-white">{estimatedWinners} 人</span>
                  </div>
                </>
              ) : isYearEndCup ? (
                <>
                  {YEAR_END_CUP_GROUPS.map((g) => {
                    const isOverallVacant =
                      g.key === 'overall' && !parseYearEndCupWinningResult(selectedChampion)?.overall;
                    return (
                      <div key={g.key} className="flex justify-between items-center py-1 border-b border-gray-800/80">
                        <span className="text-gray-400">
                          {isOverallVacant ? `${g.label}結果：` : `${g.label}中獎人數：`}
                        </span>
                        <span className={isOverallVacant ? "font-bold text-gray-300" : "font-bold text-amber-300"}>
                          {isOverallVacant
                            ? YEAR_END_CUP_OVERALL_VACANT_LABEL
                            : `${yearEndCupPreview.perGroupWinners[g.key]} 人`}
                        </span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                    <span className="text-gray-400">總中獎玩家數：</span>
                    <span className="text-sm font-black text-white">{estimatedWinners} 人</span>
                  </div>
                </>
              ) : isTriathlon ? (
                <>
                  <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                    <span className="text-gray-400">三名順序全中 (15,000 $TEE)：</span>
                    <span className="font-bold text-amber-300">{triathlonBreakdown.exactCount} 人</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                    <span className="text-gray-400">三名全中順序錯 (7,500 $TEE)：</span>
                    <span className="font-bold text-slate-200">{triathlonBreakdown.anyOrderCount} 人</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                    <span className="text-gray-400">猜中第一名 (2,500 $TEE)：</span>
                    <span className="font-bold text-orange-300">{triathlonBreakdown.firstOnlyCount} 人</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                    <span className="text-gray-400">總中獎人數：</span>
                    <span className="text-sm font-black text-white">{estimatedWinners} 人</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                    <span className="text-gray-400">{isSpecialPriority ? "獲獎人數（全員）：" : "猜中獲獎人數："}</span>
                    <span className="text-sm font-black text-white">{estimatedWinners} 人 {isSpecialPriority && "（全體參加者）"}</span>
                  </div>
                  {isDynamic && (
                    <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                      <span className="text-gray-400">當前累積總獎金池：</span>
                      <span className="font-bold text-[#FFD700]">{currentTotalPool.toLocaleString()} $TEE</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                    <span className="text-gray-400">每人實得獎金：</span>
                    <span className="font-bold text-[#FFD700]">{estimatedPrizePerWinner.toLocaleString()} $TEE</span>
                  </div>
                </>
              )}
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-400">總發放獎金額度：</span>
                <span className="text-base font-black text-[#00FFA3]">
                  {estimatedPayout.toLocaleString()} $TEE
                </span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-red-950/30 border border-red-500/30 text-[11px] text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>
                {isSpecialPriority
                  ? `注意：您選取了【優先選項】，系統將直接為全體預測參與者（共 ${estimatedWinners} 人）每人發放 1,000 $TEE（總支出 ${estimatedPayout.toLocaleString()} $TEE），且不可重複執行或取消。`
                  : "注意：點擊「確定公佈並發放」後，系統將立即在前台公佈優勝結果，並自動為猜中者餘額加值，且不可重複執行或取消。"}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-gray-700 text-gray-300 text-xs font-bold hover:bg-gray-800 transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmSettle}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-xs font-black hover:brightness-110 transition-all shadow-lg shadow-amber-950/40 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "結算發放中..." : "確定公佈並發放"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 總預測事後補發確認 Modal */}
      {showOverallConfirmModal && canSettleOverallSupplement && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-[#00FFA3]/60 max-w-lg w-full rounded-2xl p-6 shadow-2xl shadow-emerald-950/30 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 border-b border-gray-800 pb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-[#00FFA3]/40 flex items-center justify-center text-[#00FFA3] shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">
                  確認總預測結果並補發獎金
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  僅針對總預測中獎玩家補發，A／B／C 已發放紀錄完全不動
                </p>
              </div>
            </div>

            <div className="space-y-3 bg-gray-950/70 p-4 rounded-xl border border-gray-800 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-gray-800/80 gap-2">
                <span className="text-gray-400 shrink-0">總預測前三名結果：</span>
                <span className="text-sm font-black text-amber-400 text-right">
                  🥇 {overallSupplementPicks[0]} / 🥈 {overallSupplementPicks[1]} / 🥉 {overallSupplementPicks[2]}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-gray-800/80">
                <span className="text-gray-400">總預測中獎人數：</span>
                <span className="text-sm font-black text-white">{overallSupplementPreview.winnerCount} 人</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-400">本次補發獎金額度：</span>
                <span className="text-base font-black text-[#00FFA3]">
                  {overallSupplementPreview.totalPayout.toLocaleString()} $TEE
                </span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                注意：A、B、C 三組先前已發放的獎金與紀錄將完全維持不變，此補發操作僅能執行一次且不可撤回。
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowOverallConfirmModal(false)}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-gray-700 text-gray-300 text-xs font-bold hover:bg-gray-800 transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmOverallSupplement}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#00FFA3] to-emerald-400 text-slate-950 text-xs font-black hover:brightness-110 transition-all shadow-lg shadow-emerald-950/40 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "補發處理中..." : "確定補發總預測獎金"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface AdminEventsClientProps {
  initialData?: EventData;
  events?: EventData[];
}

export default function AdminEventsClient({ initialData, events }: AdminEventsClientProps) {
  const eventList = events || (initialData ? [initialData] : []);

  return (
    <div className="space-y-8">
      {eventList.map((event) => (
        <AdminEventCard key={event.id} initialData={event} />
      ))}
    </div>
  );
}
