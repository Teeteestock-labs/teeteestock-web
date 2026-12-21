"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import TickerTape from "@/components/TickerTape";
import BottomNav from "@/components/BottomNav";
import {
  Trophy,
  Coins,
  Lock,
  Sparkles,
  Bookmark,
  ChevronDown,
  ExternalLink,
  Timer,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Maximize2,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  HOLO_NEW_YEAR_GAME_FEST_EVENT_ID,
  HOLO_NEW_YEAR_GAME_FEST_TITLE,
  HOLO_NEW_YEAR_GAME_FEST_DEADLINE_TEXT,
  HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE,
  NEW_YEAR_GAME_FEST_ITEMS,
  NEW_YEAR_GAME_FEST_CHOICES,
  NEW_YEAR_GAME_FEST_PRIZE_TABLE,
  formatNewYearGameFestOptionLabel,
  parseNewYearGameFestSelections,
  type NewYearGameFestItemKey,
  type NewYearGameFestPredictions,
  type NewYearGameFestEvalResult,
  HOLO_YEAR_END_CUP_EVENT_ID,
  HOLO_YEAR_END_CUP_TITLE,
  HOLO_YEAR_END_CUP_LIVE_URL,
  HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE,
  YEAR_END_CUP_GROUPS,
  YEAR_END_CUP_BET_TYPES,
  YEAR_END_CUP_OVERALL_VACANT_LABEL,
  getYearEndCupBetTypeConfig,
  parseYearEndCupUserPredictions,
  type YearEndCupUserPredictions,
  type YearEndCupWinningResult,
  type YearEndCupTotalEvalResult,
  HOLO_TRIATHLON_EVENT_ID,
  HOLO_TRIATHLON_TITLE,
  HOLO_TRIATHLON_LIVE_URL,
  TRIATHLON_CONTESTANTS,
  parseTriathlonTrifecta,
  evaluateTriathlonPayout,
  type TriathlonPayoutTier,
  YUBI_SUMO_EVENT_ID,
  YUBI_SUMO_LIVE_URL,
  YUBI_SUMO_CHOICES,
  YUBI_SUMO_PRIORITY_CHOICE,
  JUMP_KING_EVENT_ID,
  JUMP_KING_LIVE_URL,
  HOLO_KOUSHIEN_EVENT_ID,
} from "@/utils/eventDeadline";

const PODIUM_SLOTS = [
  {
    idx: 0 as const,
    rank: "1st",
    medal: "🥇",
    boxClass:
      "border-amber-400/85 bg-gradient-to-b from-amber-500/20 via-amber-950/35 to-[#120d04] shadow-[0_0_24px_rgba(251,191,36,0.18)]",
    textClass: "text-amber-300",
    watermarkClass: "text-amber-400/20",
    strokeColor: "2.5px rgba(251, 191, 36, 0.85)",
    cardBorderClass: "border-amber-400/60",
  },
  {
    idx: 1 as const,
    rank: "2nd",
    medal: "🥈",
    boxClass:
      "border-slate-300/80 bg-gradient-to-b from-slate-300/18 via-slate-800/35 to-[#0b0e14] shadow-[0_0_20px_rgba(203,213,225,0.14)]",
    textClass: "text-slate-200",
    watermarkClass: "text-slate-200/20",
    strokeColor: "2.5px rgba(226, 232, 240, 0.8)",
    cardBorderClass: "border-slate-300/55",
  },
  {
    idx: 2 as const,
    rank: "3rd",
    medal: "🥉",
    boxClass:
      "border-orange-500/80 bg-gradient-to-b from-orange-600/20 via-orange-950/35 to-[#130a05] shadow-[0_0_20px_rgba(234,88,12,0.16)]",
    textClass: "text-orange-300",
    watermarkClass: "text-orange-400/20",
    strokeColor: "2.5px rgba(249, 115, 22, 0.85)",
    cardBorderClass: "border-orange-400/60",
  },
] as const;

interface JumpKingOption {
  id: string;
  name: string;
}

const JUMP_KING_OPTIONS: JumpKingOption[] = [
  { id: "opt_1", name: "Redcrown Woods紅冠林" },
  { id: "opt_2", name: "Colossal Drain巨型排水管" },
  { id: "opt_3", name: "False King's Keep偽王的城堡" },
  { id: "opt_4", name: "(Bargainburg巴根堡/Great Frontier廣闊的邊境/Stormwall Pass風暴牆的關隘)" },
  { id: "opt_5", name: "(Chapel Perilous危險教堂/Blue Ruin深藍廢墟/The Tower塔樓)" },
  { id: "opt_6", name: "成功通關" },
];

interface PastSchoolItem {
  id: string;
  name: string;
}

const PAST_SCHOOLS_LEFT: PastSchoolItem[] = [
  { id: "waooon", name: "WAOOON高校" },
  { id: "shirogane", name: "白銀学園高校" },
  { id: "ahoy", name: "AHOY高校" },
];

const PAST_SCHOOLS_RIGHT: PastSchoolItem[] = [
  { id: "polpol", name: "ポルポル高校" },
  { id: "konkoyo", name: "こんこよ高校" },
  { id: "kabesaki", name: "壁咲高校" },
];

const PENDING_NEW_YEAR_GAME_FEST_KEY = "holo_new_year_game_fest_pending";

function createEmptyNewYearGameFestDraft(): Record<NewYearGameFestItemKey, string> {
  return {
    game1: "",
    game2: "",
    game3: "",
    game4: "",
    game5: "",
    game6: "",
    game7: "",
    game8: "",
    champion: "",
  };
}

interface ToastItem {
  id: number;
  type: "success" | "error";
  message: string;
}

export default function EventsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toastIdRef = useRef<number>(1);
  const [notifications, setNotifications] = useState<ToastItem[]>([]);

  const pushNotification = useCallback((type: "success" | "error", message: string) => {
    const id = toastIdRef.current++;
    setNotifications((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  // ── 進行中企劃：ホロ新春ゲーム祭2027 ──
  const [nygfDraft, setNygfDraft] = useState<Record<NewYearGameFestItemKey, string>>(
    createEmptyNewYearGameFestDraft
  );
  const [nygfConfirmed, setNygfConfirmed] = useState<NewYearGameFestPredictions | null>(null);
  const [nygfIsLocked, setNygfIsLocked] = useState<boolean>(false);
  const [nygfIsSettled, setNygfIsSettled] = useState<boolean>(false);
  const [nygfWinning, setNygfWinning] = useState<NewYearGameFestPredictions | null>(null);
  const [nygfEval, setNygfEval] = useState<NewYearGameFestEvalResult | null>(null);
  const [nygfIsSubmitting, setNygfIsSubmitting] = useState<boolean>(false);
  const [nygfIsLoading, setNygfIsLoading] = useState<boolean>(true);
  const [isLineupLightboxOpen, setIsLineupLightboxOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!isLineupLightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsLineupLightboxOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLineupLightboxOpen]);

  // ── 歷屆企劃 1：[ホロ年末CUP2026] 預測 ──
  const [isYearEndCupBookmarkExpanded, setIsYearEndCupBookmarkExpanded] = useState<boolean>(false);
  const [yearEndCupConfirmed, setYearEndCupConfirmed] = useState<YearEndCupUserPredictions>({});
  const [yearEndCupIsSettled, setYearEndCupIsSettled] = useState<boolean>(false);
  const [yearEndCupWinningGroups, setYearEndCupWinningGroups] =
    useState<YearEndCupWinningResult | null>(null);
  const [yearEndCupEval, setYearEndCupEval] = useState<YearEndCupTotalEvalResult | null>(null);
  const [yearEndCupLiveStreamUrl, setYearEndCupLiveStreamUrl] = useState<string | null>(
    HOLO_YEAR_END_CUP_LIVE_URL
  );

  // ── 歷屆企劃 2：ホロドリトライアスロン 三連單 ──
  const [isTriathlonBookmarkExpanded, setIsTriathlonBookmarkExpanded] = useState<boolean>(false);
  const [triathlonConfirmedChoice, setTriathlonConfirmedChoice] = useState<string | null>(null);
  const [triathlonIsSettled, setTriathlonIsSettled] = useState<boolean>(false);
  const [triathlonWinningChoice, setTriathlonWinningChoice] = useState<string | null>(null);
  const [triathlonPayoutInfo, setTriathlonPayoutInfo] = useState<{
    tier: TriathlonPayoutTier | null;
    amount: number | null;
    label: string | null;
  }>({ tier: null, amount: null, label: null });
  const [triathlonLiveStreamUrl, setTriathlonLiveStreamUrl] = useState<string | null>(HOLO_TRIATHLON_LIVE_URL);

  // ── 歷屆企劃 3：ゆび相撲大会 預測 ──
  const [isYubiSumoBookmarkExpanded, setIsYubiSumoBookmarkExpanded] = useState<boolean>(false);
  const [yubiSumoConfirmedChoice, setYubiSumoConfirmedChoice] = useState<string | null>(null);
  const [yubiSumoIsSettled, setYubiSumoIsSettled] = useState<boolean>(false);
  const [yubiSumoWinningChoice, setYubiSumoWinningChoice] = useState<string | null>(null);
  const [yubiSumoHasWon, setYubiSumoHasWon] = useState<boolean | null>(null);
  const [yubiSumoTotalPool, setYubiSumoTotalPool] = useState<number>(5000);
  const [yubiSumoChoices, setYubiSumoChoices] = useState<readonly string[]>(YUBI_SUMO_CHOICES);
  const [yubiSumoLiveStreamUrl, setYubiSumoLiveStreamUrl] = useState<string | null>(YUBI_SUMO_LIVE_URL);

  // ── 歷屆企劃 4：JUMP KING HOLORACE ──
  const [isJumpKingBookmarkExpanded, setIsJumpKingBookmarkExpanded] = useState<boolean>(false);
  const [jumpKingConfirmedChoice, setJumpKingConfirmedChoice] = useState<string | null>(null);
  const [jumpKingIsSettled, setJumpKingIsSettled] = useState<boolean>(false);
  const [jumpKingWinningChoice, setJumpKingWinningChoice] = useState<string | null>(null);
  const [jumpKingHasWon, setJumpKingHasWon] = useState<boolean | null>(null);
  const [jumpKingTotalPool, setJumpKingTotalPool] = useState<number>(5000);

  // ── 歷屆企劃 5：ホロライブ甲子園2026 ──
  const [isKoushienBookmarkExpanded, setIsKoushienBookmarkExpanded] = useState<boolean>(false);
  const [koushienConfirmedChoice, setKoushienConfirmedChoice] = useState<string | null>(null);
  const [koushienIsSettled, setKoushienIsSettled] = useState<boolean>(false);
  const [koushienWinningChoice, setKoushienWinningChoice] = useState<string | null>(null);

  // 讀取書籤展開偏好
  useEffect(() => {
    const savedYearEndCup = localStorage.getItem("holo_year_end_cup_bookmark_expanded");
    if (savedYearEndCup !== null) {
      setIsYearEndCupBookmarkExpanded(savedYearEndCup === "true");
    }

    const savedTriathlon = localStorage.getItem("holo_triathlon_bookmark_expanded");
    if (savedTriathlon !== null) {
      setIsTriathlonBookmarkExpanded(savedTriathlon === "true");
    }

    const savedYubiSumo = localStorage.getItem("yubi_sumo_bookmark_expanded");
    if (savedYubiSumo !== null) {
      setIsYubiSumoBookmarkExpanded(savedYubiSumo === "true");
    }

    const savedJumpKing = localStorage.getItem("jump_king_bookmark_expanded");
    if (savedJumpKing !== null) {
      setIsJumpKingBookmarkExpanded(savedJumpKing === "true");
    }

    const savedKoushien = localStorage.getItem("koushien_bookmark_expanded");
    if (savedKoushien !== null) {
      setIsKoushienBookmarkExpanded(savedKoushien === "true");
    }
  }, []);

  const toggleYearEndCupBookmark = () => {
    setIsYearEndCupBookmarkExpanded((prev) => {
      const next = !prev;
      localStorage.setItem("holo_year_end_cup_bookmark_expanded", String(next));
      return next;
    });
  };

  const toggleTriathlonBookmark = () => {
    setIsTriathlonBookmarkExpanded((prev) => {
      const next = !prev;
      localStorage.setItem("holo_triathlon_bookmark_expanded", String(next));
      return next;
    });
  };

  const toggleYubiSumoBookmark = () => {
    setIsYubiSumoBookmarkExpanded((prev) => {
      const next = !prev;
      localStorage.setItem("yubi_sumo_bookmark_expanded", String(next));
      return next;
    });
  };

  const toggleJumpKingBookmark = () => {
    setIsJumpKingBookmarkExpanded((prev) => {
      const next = !prev;
      localStorage.setItem("jump_king_bookmark_expanded", String(next));
      return next;
    });
  };

  const toggleKoushienBookmark = () => {
    setIsKoushienBookmarkExpanded((prev) => {
      const next = !prev;
      localStorage.setItem("koushien_bookmark_expanded", String(next));
      return next;
    });
  };

  // 載入進行中與歷屆企劃預測紀錄與結果
  useEffect(() => {
    let isMounted = true;

    // 0. 載入進行中企劃：ホロ新春ゲーム祭2027
    setNygfIsLoading(true);
    fetch(`/api/events/prediction?eventId=${HOLO_NEW_YEAR_GAME_FEST_EVENT_ID}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        const locked = Boolean(data.isLocked);
        const settled = Boolean(data.isSettled);
        setNygfIsLocked(locked);
        setNygfIsSettled(settled);

        const winningParsed =
          data.newYearGameFestWinning !== undefined
            ? parseNewYearGameFestSelections(data.newYearGameFestWinning)
            : settled
            ? parseNewYearGameFestSelections(data.winningChoice)
            : null;
        setNygfWinning(winningParsed);
        setNygfEval(data.newYearGameFestEval || null);

        const confirmedParsed =
          data.newYearGameFestPredictions !== undefined
            ? parseNewYearGameFestSelections(data.newYearGameFestPredictions)
            : parseNewYearGameFestSelections(data.choice);
        setNygfConfirmed(confirmedParsed);

        let restoredPending: NewYearGameFestPredictions | null = null;
        try {
          const pendingRaw = localStorage.getItem(PENDING_NEW_YEAR_GAME_FEST_KEY);
          if (pendingRaw) {
            restoredPending = parseNewYearGameFestSelections(pendingRaw);
            if (!restoredPending || user?.id || locked || settled) {
              localStorage.removeItem(PENDING_NEW_YEAR_GAME_FEST_KEY);
            }
          }
        } catch {
          // ignore storage errors
        }

        if (restoredPending && !locked && !settled) {
          setNygfDraft({ ...restoredPending });
          if (user?.id) {
            pushNotification("success", "已還原您先前選擇的 9 項預測，請點擊下方按鈕完成鎖定。");
          }
        } else if (confirmedParsed) {
          setNygfDraft({ ...confirmedParsed });
        } else {
          setNygfDraft(createEmptyNewYearGameFestDraft());
        }
      })
      .catch((err) => console.error("Failed to load new year game fest prediction:", err))
      .finally(() => {
        if (isMounted) setNygfIsLoading(false);
      });

    // 1. 載入歷屆企劃：[ホロ年末CUP2026] 預測
    fetch(`/api/events/prediction?eventId=${HOLO_YEAR_END_CUP_EVENT_ID}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.isSettled !== undefined) setYearEndCupIsSettled(Boolean(data.isSettled));
        if (data.winningGroups !== undefined) setYearEndCupWinningGroups(data.winningGroups);
        if (data.yearEndCupEval !== undefined) setYearEndCupEval(data.yearEndCupEval);
        if (data.liveStreamUrl !== undefined) setYearEndCupLiveStreamUrl(data.liveStreamUrl);

        const confirmedMap: YearEndCupUserPredictions =
          data.groupPredictions && typeof data.groupPredictions === "object"
            ? data.groupPredictions
            : parseYearEndCupUserPredictions(data.choice);
        setYearEndCupConfirmed(confirmedMap);
      })
      .catch((err) => console.error("Failed to load year end cup prediction:", err));

    // 2. 載入歷屆企劃：ホロドリトライアスロン 三連單
    fetch(`/api/events/prediction?eventId=${HOLO_TRIATHLON_EVENT_ID}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.isSettled !== undefined) {
          setTriathlonIsSettled(data.isSettled);
          setTriathlonWinningChoice(data.winningChoice);
          setTriathlonPayoutInfo({
            tier: data.payoutTier || null,
            amount: data.payoutAmount ?? null,
            label: data.payoutLabel || null,
          });
        }
        if (data.liveStreamUrl !== undefined) setTriathlonLiveStreamUrl(data.liveStreamUrl);
        setTriathlonConfirmedChoice(data.choice || null);
      })
      .catch((err) => console.error("Failed to load triathlon prediction:", err));

    // 2. 載入歷屆企劃：ゆび相撲大会 預測
    fetch(`/api/events/prediction?eventId=${YUBI_SUMO_EVENT_ID}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.isSettled !== undefined) {
          setYubiSumoIsSettled(data.isSettled);
          setYubiSumoWinningChoice(data.winningChoice);
          setYubiSumoHasWon(data.hasWon);
        }
        if (data.totalPool !== undefined) setYubiSumoTotalPool(data.totalPool);
        if (Array.isArray(data.choices) && data.choices.length > 0) setYubiSumoChoices(data.choices);
        if (data.liveStreamUrl !== undefined) setYubiSumoLiveStreamUrl(data.liveStreamUrl);
        if (data.choice) setYubiSumoConfirmedChoice(data.choice);
      })
      .catch((err) => console.error("Failed to load yubi sumo prediction:", err));

    // 3. 載入歷屆企劃：JUMP KING HOLORACE
    fetch(`/api/events/prediction?eventId=${JUMP_KING_EVENT_ID}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.isSettled !== undefined) {
          setJumpKingIsSettled(data.isSettled);
          setJumpKingWinningChoice(data.winningChoice);
          setJumpKingHasWon(data.hasWon);
        }
        if (data.totalPool !== undefined) setJumpKingTotalPool(data.totalPool);
        if (data.choice) setJumpKingConfirmedChoice(data.choice);
      })
      .catch((err) => console.error("Failed to load jump king prediction:", err));

    // 4. 載入歷屆企劃：甲子園 2026 回顧資料
    fetch(`/api/events/prediction?eventId=${HOLO_KOUSHIEN_EVENT_ID}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.choice) setKoushienConfirmedChoice(data.choice);
        if (data.isSettled !== undefined) {
          setKoushienIsSettled(data.isSettled);
          setKoushienWinningChoice(data.winningChoice);
        }
      })
      .catch((err) => console.error("Failed to load past koushien event:", err));

    return () => {
      isMounted = false;
    };
  }, [user?.id, pushNotification]);

  const nygfSelectedCount = NEW_YEAR_GAME_FEST_ITEMS.reduce(
    (acc, item) => (nygfDraft[item.key] ? acc + 1 : acc),
    0
  );
  const nygfAllSelected = nygfSelectedCount === NEW_YEAR_GAME_FEST_ITEMS.length;
  const nygfHasUnsavedChanges =
    nygfConfirmed === null
      ? nygfSelectedCount > 0
      : NEW_YEAR_GAME_FEST_ITEMS.some((item) => nygfDraft[item.key] !== nygfConfirmed[item.key]);
  const nygfIsInteractionDisabled = nygfIsLocked || nygfIsSettled || nygfIsSubmitting;

  const handleSelectNygfItem = (key: NewYearGameFestItemKey, value: string) => {
    if (nygfIsInteractionDisabled) return;
    setNygfDraft((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleLockNewYearGameFest = async () => {
    if (nygfIsInteractionDisabled) return;

    const validated = parseNewYearGameFestSelections(nygfDraft);
    if (!validated) {
      pushNotification("error", "請先完成全部 9 項預測（遊戲①～⑧與總冠軍）後再鎖定。");
      return;
    }

    if (!user) {
      try {
        localStorage.setItem(PENDING_NEW_YEAR_GAME_FEST_KEY, JSON.stringify(validated));
      } catch {
        // ignore storage errors
      }
      router.push("/login?redirect=/events");
      return;
    }

    const wasAlreadyLocked = Boolean(nygfConfirmed);
    setNygfIsSubmitting(true);
    try {
      const res = await fetch("/api/events/prediction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: HOLO_NEW_YEAR_GAME_FEST_EVENT_ID,
          selections: validated,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (res.status === 401) {
          try {
            localStorage.setItem(PENDING_NEW_YEAR_GAME_FEST_KEY, JSON.stringify(validated));
          } catch {
            // ignore storage errors
          }
          router.push("/login?redirect=/events");
          return;
        }
        pushNotification("error", data.error || "鎖定預測失敗，請稍後再試。");
        return;
      }

      const savedParsed = parseNewYearGameFestSelections(data.newYearGameFestPredictions) || validated;
      setNygfConfirmed(savedParsed);
      setNygfDraft({ ...savedParsed });
      try {
        localStorage.removeItem(PENDING_NEW_YEAR_GAME_FEST_KEY);
      } catch {
        // ignore storage errors
      }
      pushNotification(
        "success",
        wasAlreadyLocked
          ? `✅ 已更新鎖定您的 ${HOLO_NEW_YEAR_GAME_FEST_TITLE} 全部 9 項預測！`
          : `🔒 已鎖定您的 ${HOLO_NEW_YEAR_GAME_FEST_TITLE} 全部 9 項預測！`
      );
    } catch {
      pushNotification("error", "網路異常，鎖定預測失敗，請稍後再試。");
    } finally {
      setNygfIsSubmitting(false);
    }
  };

  const yearEndCupJoinedCount = Object.keys(yearEndCupConfirmed).length;

  const findContestant = (jpName: string | null) =>
    jpName ? TRIATHLON_CONTESTANTS.find((c) => c.jp === jpName) || null : null;

  const triathlonPickedTuple = parseTriathlonTrifecta(triathlonConfirmedChoice);
  const triathlonWinningTuple = parseTriathlonTrifecta(triathlonWinningChoice);
  const triathlonLocalPayout =
    triathlonIsSettled && triathlonConfirmedChoice && triathlonWinningChoice
      ? evaluateTriathlonPayout(triathlonConfirmedChoice, triathlonWinningChoice)
      : null;
  const effectivePayoutAmount = triathlonPayoutInfo.amount ?? triathlonLocalPayout?.amount ?? 0;
  const effectivePayoutLabel = triathlonPayoutInfo.label ?? triathlonLocalPayout?.label ?? null;

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col pb-24 font-mono select-none">
      <TickerTape />

      {/* 浮動 Toast 通知 */}
      {notifications.length > 0 && (
        <div
          className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
          aria-live="polite"
        >
          {notifications.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md text-xs font-bold flex items-start gap-2.5 animate-in fade-in slide-in-from-top-2 duration-200 ${
                toast.type === "success"
                  ? "bg-emerald-950/95 border-[#00FFA3]/60 text-emerald-100"
                  : "bg-red-950/95 border-red-500/60 text-red-100"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-[#00FFA3] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">{toast.message}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-start px-4 py-8 max-w-2xl mx-auto w-full">
        {/* 企劃主標題區 */}
        <div className="text-center mb-6 w-full">
          {nygfIsSettled ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/50 text-[11px] text-amber-300 font-bold mb-3 shadow-inner">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              🏆 賽事已圓滿結算
            </div>
          ) : nygfIsLocked ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/50 text-[11px] text-red-300 font-bold mb-3 shadow-inner">
              <Lock className="w-3.5 h-3.5 text-red-400" />
              🔒 預測已截止
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#181a20] border border-[#00FFA3]/40 text-[11px] text-[#00FFA3] font-bold mb-3 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-[#00FFA3] animate-pulse" />
              特別企劃 · 預測開放中
            </div>
          )}

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-wide mb-2">
            {HOLO_NEW_YEAR_GAME_FEST_TITLE}
          </h1>

          <p className="text-xs text-gray-400 leading-relaxed max-w-md mx-auto">
            針對 8 項遊戲與總冠軍共 9 個項目選擇「春／夏／秋／冬」，依最終猜中項目數領取對應 $TEE 獎金，最高可獲{" "}
            <span className="text-[#FFD700] font-bold tabular-nums">
              {HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE.toLocaleString()} $TEE
            </span>
            。
          </p>
        </div>

        {/* ── 進行中特別企劃：ホロ新春ゲーム祭2027 ── */}
        <section className="w-full space-y-5 mb-10">
          {/* 預測截止時間資訊卡 */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#141822] via-[#101622] to-[#141822] border border-amber-500/30 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4 text-amber-300" />
              </div>
              <div className="space-y-0.5 text-left">
                <div className="text-xs font-black text-amber-200">
                  預測時間至 {HOLO_NEW_YEAR_GAME_FEST_DEADLINE_TEXT} 截止
                </div>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  請完成全部 9 項預測後點擊統一鎖定按鈕；截止前可隨時修改並重新鎖定。
                </p>
              </div>
            </div>
            <span className="self-start sm:self-center shrink-0 px-2.5 py-1 rounded-full bg-gray-900/90 border border-gray-700 text-[10px] font-bold text-gray-300">
              春／夏／秋／冬
            </span>
          </div>

          {/* 結算結果橫幅 */}
          {nygfIsSettled && (
            <div
              className={`p-4 sm:p-5 rounded-2xl border shadow-xl text-center space-y-1.5 ${
                nygfEval && nygfEval.amount > 0
                  ? "bg-gradient-to-r from-amber-950/60 via-emerald-950/50 to-amber-950/60 border-[#00FFA3]/60"
                  : "bg-gray-900/70 border-gray-700/80"
              }`}
            >
              {nygfEval && nygfEval.amount > 0 ? (
                <>
                  <div className="text-sm sm:text-base font-black text-[#00FFA3]">
                    🎉 恭喜！共猜中 {nygfEval.hitCount} 項，獲得{" "}
                    <span className="text-[#FFD700] tabular-nums">
                      {nygfEval.amount.toLocaleString()} $TEE
                    </span>
                    ！
                  </div>
                  <p className="text-xs text-gray-300">
                    獎金已自動發放至您的帳戶餘額，並記載於個人資產的企劃獎金紀錄。
                  </p>
                </>
              ) : nygfConfirmed ? (
                <>
                  <div className="text-sm font-black text-amber-200">
                    本屆企劃已結算，您共猜中 {nygfEval?.hitCount ?? 0} 項
                  </div>
                  <p className="text-xs text-gray-400">
                    感謝您的熱情參與，下方已標示各項目官方結果。
                  </p>
                </>
              ) : (
                <>
                  <div className="text-sm font-black text-amber-200">
                    🏆 本屆企劃已圓滿結算
                  </div>
                  <p className="text-xs text-gray-400">
                    官方最終結果已標示於下方各預測項目中。
                  </p>
                </>
              )}
            </div>
          )}

          {/* 獎金列表（位於預測選單正上方） */}
          <div className="rounded-2xl bg-[#0e121a] border border-gray-800/90 shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-800 bg-gray-900/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#FFD700]" />
                <h2 className="text-xs sm:text-sm font-black text-white">獎金列表</h2>
              </div>
              <span className="text-[11px] text-gray-400">依最終猜中項目數發放</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <caption className="sr-only">ホロ新春ゲーム祭2027 猜中項目數獎金列表</caption>
                <thead className="bg-gray-900/40 text-gray-400 border-b border-gray-800/80">
                  <tr>
                    <th scope="col" className="py-2.5 px-4 text-left font-bold whitespace-nowrap">
                      猜中項目數
                    </th>
                    <th scope="col" className="py-2.5 px-4 text-right font-bold whitespace-nowrap">
                      可獲得獎金
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {NEW_YEAR_GAME_FEST_PRIZE_TABLE.map((prize, hits) => {
                    const isUserMatchedTier =
                      nygfIsSettled && Boolean(nygfConfirmed) && nygfEval?.hitCount === hits;
                    return (
                      <tr
                        key={hits}
                        className={
                          isUserMatchedTier
                            ? "bg-[#00FFA3]/15 text-white"
                            : "hover:bg-gray-800/30 transition-colors"
                        }
                      >
                        <th
                          scope="row"
                          className={`py-2 px-4 text-left font-bold whitespace-nowrap ${
                            isUserMatchedTier ? "text-[#00FFA3]" : "text-gray-200"
                          }`}
                        >
                          <span>{hits} 項</span>
                          {isUserMatchedTier && (
                            <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-black bg-[#00FFA3]/20 border border-[#00FFA3]/50 text-[#00FFA3]">
                              您的成績
                            </span>
                          )}
                        </th>
                        <td
                          className={`py-2 px-4 text-right font-bold tabular-nums whitespace-nowrap ${
                            hits === 9
                              ? "text-[#FFD700]"
                              : hits === 0
                              ? "text-gray-500"
                              : isUserMatchedTier
                              ? "text-[#00FFA3]"
                              : "text-amber-200"
                          }`}
                        >
                          {prize.toLocaleString()} $TEE
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 担当ゲーム一覧 圖片 */}
          <div className="rounded-2xl bg-[#0e121a] border border-gray-800/90 shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-800 bg-gray-900/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-300" />
                <h2 className="text-xs sm:text-sm font-black text-white">担当ゲーム一覧</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsLineupLightboxOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] text-gray-400 hover:text-[#00FFA3] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
                <span>點擊放大</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsLineupLightboxOpen(true)}
              aria-label="放大檢視 ホロ新春ゲーム祭2027 担当ゲーム一覧"
              className="w-full block bg-gray-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00FFA3] cursor-zoom-in"
            >
              <img
                src="/events/holo-new-year-game-fest-2027-lineup.jpg"
                alt="ホロ新春ゲーム祭2027 担当ゲーム一覧"
                width={1257}
                height={700}
                className="w-full h-auto block"
              />
            </button>
          </div>

          {/* 9 項預測選單區 */}
          <div className="rounded-2xl bg-gradient-to-b from-[#141822] via-[#0f131a] to-[#0a0d12] border border-gray-800/90 shadow-xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-gray-800 bg-gray-900/60 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <h2 className="text-xs sm:text-sm font-black text-white">預測項目（共 9 項）</h2>
              </div>
              <div className="flex items-center gap-2">
                {nygfConfirmed && !nygfHasUnsavedChanges ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00FFA3]/15 text-[#00FFA3] border border-[#00FFA3]/40 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    已鎖定
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-800 text-gray-300 border border-gray-700 tabular-nums">
                    已選 {nygfSelectedCount} / 9 項
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              {nygfIsLoading ? (
                <div className="py-10 text-center text-xs text-gray-400">載入企劃資料中...</div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    {NEW_YEAR_GAME_FEST_ITEMS.map((item) => {
                      const isChampion = item.key === "champion";
                      const currentVal = nygfDraft[item.key];
                      const winningSeason = nygfIsSettled && nygfWinning ? nygfWinning[item.key] : null;
                      const isHit =
                        nygfIsSettled && Boolean(nygfConfirmed) && nygfEval?.itemResults[item.key] === true;

                      return (
                        <div
                          key={item.key}
                          className={`p-3 sm:px-4 sm:py-3 rounded-xl border transition-colors flex flex-col gap-2 ${
                            isHit
                              ? "bg-emerald-950/25 border-[#00FFA3]/50"
                              : isChampion
                              ? "bg-amber-950/20 border-amber-500/45"
                              : "bg-[#0c1017] border-gray-800/90 hover:border-gray-700"
                          }`}
                        >
                          <div className="flex flex-col gap-1 min-w-0">
                            <label
                              htmlFor={`nygf-select-${item.key}`}
                              className={`text-xs sm:text-sm font-bold flex items-center gap-2 ${
                                isChampion ? "text-amber-300" : "text-white"
                              }`}
                            >
                              {isChampion && <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                              <span className="leading-snug break-words">{item.label}</span>
                            </label>
                            {nygfIsSettled && winningSeason && (
                              <div className="flex items-center gap-2 flex-wrap text-[11px]">
                                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 font-bold">
                                  結果：{formatNewYearGameFestOptionLabel(item.key, winningSeason)}
                                </span>
                                {nygfConfirmed && (
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold border ${
                                      isHit
                                        ? "bg-[#00FFA3]/15 border-[#00FFA3]/50 text-[#00FFA3]"
                                        : "bg-gray-800/80 border-gray-700 text-gray-400"
                                    }`}
                                  >
                                    {isHit ? "✅ 猜中" : "未猜中"}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="w-full">
                            <select
                              id={`nygf-select-${item.key}`}
                              value={currentVal}
                              disabled={nygfIsInteractionDisabled}
                              onChange={(e) => handleSelectNygfItem(item.key, e.target.value)}
                              className={`w-full rounded-lg px-3 py-2 text-xs sm:text-sm font-bold border bg-gray-950 focus:outline-none transition-colors disabled:opacity-65 disabled:cursor-not-allowed ${
                                currentVal
                                  ? isChampion
                                    ? "border-amber-400/70 text-amber-200 focus:border-amber-300"
                                    : "border-[#00FFA3]/60 text-[#00FFA3] focus:border-[#00FFA3]"
                                  : "border-gray-700 text-gray-400 focus:border-gray-500"
                              }`}
                            >
                              <option value="">請選擇</option>
                              {NEW_YEAR_GAME_FEST_CHOICES.map((season) => (
                                <option key={season} value={season} className="bg-gray-950 text-white">
                                  {formatNewYearGameFestOptionLabel(item.key, season)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 統一鎖定按鈕 */}
                  <div className="pt-3">
                    {nygfIsSettled ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-3.5 px-4 rounded-xl bg-gray-800/80 border border-gray-700 text-gray-400 text-xs sm:text-sm font-black cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <Trophy className="w-4 h-4 text-amber-400" />
                        <span>本企劃已結算</span>
                      </button>
                    ) : nygfIsLocked ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-3.5 px-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-xs sm:text-sm font-black cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <Lock className="w-4 h-4 text-red-400" />
                        <span>預測已截止（{HOLO_NEW_YEAR_GAME_FEST_DEADLINE_TEXT}）</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleLockNewYearGameFest}
                        disabled={!nygfAllSelected || nygfIsSubmitting}
                        className={`w-full py-3.5 px-4 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg ${
                          !nygfAllSelected || nygfIsSubmitting
                            ? "bg-gray-800 border border-gray-700 text-gray-500 cursor-not-allowed"
                            : nygfConfirmed && !nygfHasUnsavedChanges
                            ? "bg-emerald-950/70 border border-[#00FFA3]/60 text-[#00FFA3] hover:bg-emerald-900/60 cursor-pointer"
                            : "bg-gradient-to-r from-[#00FFA3] to-emerald-400 text-slate-950 hover:brightness-110 active:scale-[0.99] cursor-pointer shadow-emerald-950/40"
                        }`}
                      >
                        {nygfIsSubmitting ? (
                          <span>鎖定送出中...</span>
                        ) : !nygfAllSelected ? (
                          <span>
                            請完成全部 9 項選擇後鎖定（尚餘 {9 - nygfSelectedCount} 項）
                          </span>
                        ) : nygfConfirmed && !nygfHasUnsavedChanges ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>已鎖定全部 9 項預測（{HOLO_NEW_YEAR_GAME_FEST_DEADLINE_TEXT} 截止）</span>
                          </>
                        ) : nygfConfirmed ? (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>更新鎖定全部 9 項預測（{HOLO_NEW_YEAR_GAME_FEST_DEADLINE_TEXT} 截止）</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>確認鎖定全部 9 項預測（{HOLO_NEW_YEAR_GAME_FEST_DEADLINE_TEXT} 截止）</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ── 歷屆企劃回顧區：以書籤折疊方式保存 ── */}
        <section className="w-full space-y-4">
          <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-amber-400 fill-amber-400/20" />
              <h2 className="text-sm font-bold text-white tracking-wide">歷屆企劃回顧 (Past Events)</h2>
            </div>
            <span className="text-[11px] text-gray-500 font-mono">5 筆歷史書籤</span>
          </div>

          {/* ═══════════════ 書籤 1：[ホロ年末CUP2026] 預測 ═══════════════ */}
          <div className="w-full rounded-2xl border border-gray-800/90 bg-gray-900/30 overflow-hidden shadow-xl backdrop-blur-md transition-all">
            {/* 書籤頂部觸發列 */}
            <div
              onClick={toggleYearEndCupBookmark}
              className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-850/50 transition-colors select-none group"
            >
              <div className="flex items-center gap-3 truncate">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-yellow-600/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-sm shadow-amber-950/30 group-hover:border-amber-400/60 transition-colors">
                  <Bookmark className="w-4 h-4 fill-amber-400/40" />
                </div>

                <div className="flex flex-col gap-1 truncate text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-white group-hover:text-amber-200 transition-colors truncate">
                      {HOLO_YEAR_END_CUP_TITLE}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 shrink-0">
                      📑 歷史企劃書籤
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-800/80 text-gray-400 border border-gray-700 shrink-0">
                      🔒 賽事已圓滿落幕
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-gray-400 font-mono flex-wrap">
                    <span className="text-amber-200/90 font-semibold">
                      最高單組獎勵 {HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE.toLocaleString()} $TEE
                    </span>
                    <span className="text-gray-600">•</span>
                    {yearEndCupIsSettled && yearEndCupEval && yearEndCupEval.totalAmount > 0 ? (
                      <span className="text-[#00FFA3] font-semibold">
                        🎉 共獲得 +{yearEndCupEval.totalAmount.toLocaleString()} $TEE（猜中 {yearEndCupEval.wonGroupCount} 組）
                      </span>
                    ) : yearEndCupJoinedCount > 0 ? (
                      <span className="text-[#00FFA3] font-semibold">
                        已參與 {yearEndCupJoinedCount} 組預測
                      </span>
                    ) : (
                      <span className="text-gray-500">未參與預測</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-800/60 group-hover:bg-gray-800 text-xs font-bold text-amber-300/90 group-hover:text-amber-200 border border-gray-700/60 shrink-0 transition-all">
                <span className="hidden sm:inline">{isYearEndCupBookmarkExpanded ? "收合書籤" : "展開查閱"}</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isYearEndCupBookmarkExpanded ? "rotate-180" : ""}`} />
              </div>
            </div>

            {/* 書籤展開內部內容（唯讀回顧） */}
            {isYearEndCupBookmarkExpanded && (
              <div className="p-4 sm:p-6 border-t border-gray-800/80 bg-gray-950/40 space-y-5 animate-in fade-in slide-in-from-top-2 duration-300">
                {yearEndCupLiveStreamUrl && (
                  <div className="text-center">
                    <a
                      href={yearEndCupLiveStreamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600/15 hover:bg-red-600/25 border border-red-500/40 text-red-200 hover:text-white text-xs font-bold transition-all shadow-md group select-none"
                    >
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                      <span>📺 前往 YouTube 觀看賽事回放 ↗</span>
                      <ExternalLink className="w-3.5 h-3.5 text-red-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </a>
                  </div>
                )}

                {/* 已結算總獎勵橫幅 */}
                {yearEndCupIsSettled && yearEndCupEval && (
                  yearEndCupEval.totalAmount > 0 ? (
                    <div className="w-full p-4 rounded-2xl bg-gradient-to-b from-[#142320] to-[#0d1715] border border-[#00FFA3]/70 text-center space-y-1 shadow-xl">
                      <div className="text-sm sm:text-base font-black text-[#00FFA3] flex items-center justify-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>
                          🎉 恭喜！本企劃共獲得 {yearEndCupEval.totalAmount.toLocaleString()} $TEE（猜中 {yearEndCupEval.wonGroupCount} 組）！
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full p-3.5 rounded-2xl bg-gray-900/70 border border-gray-800 text-center">
                      <span className="text-xs font-bold text-gray-300">
                        本特別企劃已圓滿結算，各組最終結果與對獎詳情如以下各區所示！
                      </span>
                    </div>
                  )
                )}

                {/* 玩法獎金對照表（唯讀） */}
                <div className="w-full rounded-2xl bg-gradient-to-b from-[#131823] via-[#0e121b] to-[#0a0d14] border border-amber-500/30 shadow-xl overflow-hidden text-left">
                  <div className="w-full overflow-x-auto" tabIndex={0}>
                    <table className="w-full border-collapse text-xs sm:text-sm">
                      <caption className="sr-only">[ホロ年末CUP2026] 玩法獎金對照表</caption>
                      <thead>
                        <tr className="bg-amber-500/10 border-b border-amber-500/25">
                          <th
                            scope="col"
                            className="py-3 px-3.5 sm:px-4 text-left font-black text-amber-200 whitespace-nowrap"
                          >
                            玩法
                          </th>
                          <th
                            scope="col"
                            className="py-3 px-3.5 sm:px-4 text-right font-black text-amber-200 whitespace-nowrap"
                          >
                            分組賽獎金
                          </th>
                          <th
                            scope="col"
                            className="py-3 px-3.5 sm:px-4 text-right font-black text-amber-200 whitespace-nowrap"
                          >
                            總預測獎金
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/80">
                        {YEAR_END_CUP_BET_TYPES.map((bt) => (
                          <tr key={bt.id} className="hover:bg-amber-500/5 transition-colors">
                            <th
                              scope="row"
                              className="py-2.5 px-3.5 sm:px-4 text-left align-middle"
                            >
                              <div className="font-bold text-white leading-snug">
                                {bt.label}
                              </div>
                              <p className="mt-0.5 text-[11px] font-normal text-gray-400 leading-relaxed">
                                {bt.description}
                              </p>
                            </th>
                            <td className="py-2.5 px-3.5 sm:px-4 text-right align-middle font-mono font-bold text-amber-100 tabular-nums whitespace-nowrap">
                              {bt.groupPrize.toLocaleString()} $TEE
                            </td>
                            <td className="py-2.5 px-3.5 sm:px-4 text-right align-middle font-mono font-black text-[#FFD700] tabular-nums whitespace-nowrap">
                              {bt.overallPrize.toLocaleString()} $TEE
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 四組結果與個人預測回顧（唯讀） */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {YEAR_END_CUP_GROUPS.map((group) => {
                    const confirmed = yearEndCupConfirmed[group.key];
                    const confirmedBetConfig = confirmed
                      ? getYearEndCupBetTypeConfig(confirmed.betType)
                      : undefined;
                    const groupWinningTop3 = yearEndCupWinningGroups?.[group.key] || null;
                    const groupEval = yearEndCupEval?.groups?.[group.key] || null;
                    const isGroupVacant =
                      yearEndCupIsSettled && group.key === "overall" && !groupWinningTop3;

                    return (
                      <div
                        key={group.key}
                        className="p-4 rounded-2xl bg-gradient-to-b from-[#131823] via-[#0e121b] to-[#0a0d14] border border-gray-800/90 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap border-b border-gray-800/80 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm sm:text-base font-black text-white">
                              {group.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-800/90 text-gray-300 border border-gray-700/80">
                              {group.count} 名選手
                            </span>
                          </div>

                          {isGroupVacant ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-800/90 text-amber-300 border border-amber-500/40">
                              {YEAR_END_CUP_OVERALL_VACANT_LABEL}
                            </span>
                          ) : yearEndCupIsSettled && groupEval ? (
                            groupEval.won ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-[#00FFA3]/15 text-[#00FFA3] border border-[#00FFA3]/50">
                                🎉 中獎 +{groupEval.amount.toLocaleString()} $TEE
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-800/80 text-gray-400 border border-gray-700">
                                未中獎
                              </span>
                            )
                          ) : confirmed ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-[#00FFA3] border border-[#00FFA3]/40">
                              已參與
                            </span>
                          ) : null}
                        </div>

                        {yearEndCupIsSettled && (
                          groupWinningTop3 ? (
                            <div className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500/15 via-yellow-500/15 to-amber-500/15 border border-amber-400/40 text-xs font-black text-amber-200 space-y-1">
                              <span className="block">🏆 最終結果：</span>
                              <span className="text-white block leading-relaxed">
                                🥇 {groupWinningTop3[0]} / 🥈 {groupWinningTop3[1]} / 🥉 {groupWinningTop3[2]}
                              </span>
                            </div>
                          ) : isGroupVacant ? (
                            <div className="w-full py-2 px-3 rounded-xl bg-gray-800/70 border border-gray-600/60 text-xs font-black text-gray-200 flex items-center justify-between gap-2 flex-wrap">
                              <span>🏆 最終結果：</span>
                              <span className="text-amber-300">{YEAR_END_CUP_OVERALL_VACANT_LABEL}</span>
                            </div>
                          ) : null
                        )}

                        <div className="p-3 rounded-xl bg-[#0b0f17] border border-gray-800/80 text-xs font-mono">
                          {confirmed && confirmedBetConfig ? (
                            <div className="space-y-1">
                              <span className="text-[11px] text-amber-300 font-bold block">
                                你的預測：{confirmedBetConfig.label}
                              </span>
                              <span className="text-[#00FFA3] font-bold block leading-relaxed">
                                【{confirmed.picks.join(" / ")}】
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-500">未參與本組預測</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ═══════════════ 書籤 2：ホロドリトライアスロン 三連單 ═══════════════ */}
          <div className="w-full rounded-2xl border border-gray-800/90 bg-gray-900/30 overflow-hidden shadow-xl backdrop-blur-md transition-all">
            {/* 書籤頂部觸發列 */}
            <div
              onClick={toggleTriathlonBookmark}
              className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-850/50 transition-colors select-none group"
            >
              <div className="flex items-center gap-3 truncate">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-yellow-600/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-sm shadow-amber-950/30 group-hover:border-amber-400/60 transition-colors">
                  <Bookmark className="w-4 h-4 fill-amber-400/40" />
                </div>

                <div className="flex flex-col gap-1 truncate text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-white group-hover:text-amber-200 transition-colors truncate">
                      {HOLO_TRIATHLON_TITLE}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 shrink-0">
                      📑 歷史企劃書籤
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-800/80 text-gray-400 border border-gray-700 shrink-0">
                      🔒 賽事已圓滿落幕
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-gray-400 font-mono flex-wrap">
                    <span className="text-amber-200/90 font-semibold">最高獎勵 15,000 $TEE</span>
                    <span className="text-gray-600">•</span>
                    {triathlonConfirmedChoice ? (
                      <span className="text-[#00FFA3] font-semibold">你的預測：【{triathlonConfirmedChoice}】</span>
                    ) : (
                      <span className="text-gray-500">未參與預測</span>
                    )}
                    {triathlonIsSettled && triathlonWinningChoice && (
                      <>
                        <span className="text-gray-600">•</span>
                        <span className="text-yellow-400 font-semibold">最終結果：【{triathlonWinningChoice}】</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-800/60 group-hover:bg-gray-800 text-xs font-bold text-amber-300/90 group-hover:text-amber-200 border border-gray-700/60 shrink-0 transition-all">
                <span className="hidden sm:inline">{isTriathlonBookmarkExpanded ? "收合書籤" : "展開查閱"}</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isTriathlonBookmarkExpanded ? "rotate-180" : ""}`} />
              </div>
            </div>

            {/* 書籤展開內部內容 */}
            {isTriathlonBookmarkExpanded && (
              <div className="p-4 sm:p-6 border-t border-gray-800/80 bg-gray-950/40 space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                {/* 直播回放按鈕、獎金規則與結果橫幅 */}
                <div className="text-center space-y-3">
                  {triathlonLiveStreamUrl && (
                    <div className="pt-1">
                      <a
                        href={triathlonLiveStreamUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600/15 hover:bg-red-600/25 border border-red-500/40 text-red-200 hover:text-white text-xs font-bold transition-all shadow-md group select-none"
                      >
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                        <span>📺 前往 YouTube 觀看賽事回放 ↗</span>
                        <ExternalLink className="w-3.5 h-3.5 text-red-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </a>
                    </div>
                  )}

                  <div className="w-full p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-[#1c160c] via-[#141009] to-[#0a0805] border border-amber-500/50 shadow-xl shadow-amber-950/30 backdrop-blur-md text-left space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                        <Coins className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs text-amber-200 font-bold block">
                          三連單獎勵制度（達標全額發放，採最高階級不重複疊加）
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/40 flex sm:flex-col items-center sm:items-start justify-between gap-1">
                        <span className="text-[11px] font-bold text-amber-200">🏆 三名順序全中</span>
                        <span className="text-sm font-black text-[#FFD700]">15,000 $TEE</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-400/10 border border-slate-300/35 flex sm:flex-col items-center sm:items-start justify-between gap-1">
                        <span className="text-[11px] font-bold text-slate-200">✨ 三名全中順序錯</span>
                        <span className="text-sm font-black text-slate-100">7,500 $TEE</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/35 flex sm:flex-col items-center sm:items-start justify-between gap-1">
                        <span className="text-[11px] font-bold text-orange-200">🥇 猜中第一名</span>
                        <span className="text-sm font-black text-orange-300">2,500 $TEE</span>
                      </div>
                    </div>
                  </div>

                  {triathlonIsSettled && triathlonWinningChoice && (
                    <div className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/25 to-amber-500/20 border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-black flex flex-col sm:flex-row items-center justify-center gap-1.5 shadow-lg shadow-amber-950/30 text-center">
                      <span>🏆 ホロドリトライアスロン 最終結果：</span>
                      {triathlonWinningTuple ? (
                        <span className="text-white">
                          🥇 {triathlonWinningTuple[0]} / 🥈 {triathlonWinningTuple[1]} / 🥉 {triathlonWinningTuple[2]}
                        </span>
                      ) : (
                        <span>【{triathlonWinningChoice}】</span>
                      )}
                    </div>
                  )}
                </div>

                {/* 個人前三名預測席次 (唯讀回顧) */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-amber-200/90 block text-left px-1">
                    你的前三名預測席次
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                    {PODIUM_SLOTS.map((slotMeta) => {
                      const pickedName = triathlonPickedTuple ? triathlonPickedTuple[slotMeta.idx] : null;
                      const contestant = findContestant(pickedName);

                      return (
                        <div
                          key={slotMeta.rank}
                          className={`relative overflow-hidden rounded-2xl border p-2.5 h-[104px] flex items-center justify-center opacity-95 ${slotMeta.boxClass}`}
                        >
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none select-none"
                          >
                            <span
                              className={`text-6xl sm:text-7xl font-black italic tracking-tighter leading-none ${slotMeta.watermarkClass}`}
                              style={{ WebkitTextStroke: slotMeta.strokeColor }}
                            >
                              {slotMeta.rank}
                            </span>
                          </div>

                          {contestant && (
                            <div
                              className={`relative z-10 w-full h-full px-3 py-2.5 rounded-xl bg-[#121722] border ${slotMeta.cardBorderClass} shadow-lg flex items-center justify-between gap-2`}
                            >
                              <div className="min-w-0 flex-1 text-left">
                                <div className="text-sm font-black text-white truncate">
                                  {contestant.jp}
                                </div>
                                <div className="text-[10px] text-gray-300/85 truncate mt-0.5">
                                  {contestant.en}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 13 名參賽者卡片展示 (回顧檢視) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full">
                  {TRIATHLON_CONTESTANTS.map((contestant) => {
                    const pickedRankIdx = triathlonPickedTuple ? triathlonPickedTuple.indexOf(contestant.jp) : -1;
                    const isPicked = pickedRankIdx !== -1;
                    const winningRankIdx =
                      triathlonIsSettled && triathlonWinningTuple
                        ? triathlonWinningTuple.indexOf(contestant.jp)
                        : -1;
                    const isActualWinner = winningRankIdx !== -1;

                    return (
                      <div
                        key={contestant.id}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 select-none ${
                          isActualWinner
                            ? "bg-amber-950/40 border-amber-400/80 text-white shadow-[0_0_16px_rgba(245,158,11,0.25)]"
                            : isPicked
                            ? "bg-[#142320]/80 border-[#00FFA3]/60 text-white"
                            : "bg-[#0b0e14] border-[#181f2c] text-gray-500 opacity-55"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-black text-white leading-snug truncate">
                            {contestant.jp}
                          </div>
                          <div className="text-[10px] text-gray-400 leading-tight truncate mt-0.5">
                            {contestant.en}
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-end gap-1">
                          {isActualWinner ? (
                            <span className={`text-[10px] font-black ${PODIUM_SLOTS[winningRankIdx].textClass}`}>
                              {PODIUM_SLOTS[winningRankIdx].medal} {PODIUM_SLOTS[winningRankIdx].rank}
                            </span>
                          ) : isPicked ? (
                            <span className={`text-[10px] font-black ${PODIUM_SLOTS[pickedRankIdx].textClass}`}>
                              你的 {PODIUM_SLOTS[pickedRankIdx].rank}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 個人紀錄與成果反饋 */}
                <div className="w-full space-y-3">
                  {triathlonIsSettled ? (
                    effectivePayoutAmount > 0 ? (
                      <div className="w-full p-4 rounded-xl bg-gradient-to-b from-[#142320] to-[#0d1715] border border-[#00FFA3]/70 text-center space-y-1">
                        <div className="text-sm font-black text-[#00FFA3] flex items-center justify-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span>
                            🎉 恭喜【{effectivePayoutLabel}】！已發放獎金{" "}
                            {effectivePayoutAmount.toLocaleString()} $TEE！
                          </span>
                        </div>
                        <p className="text-xs text-emerald-200/90 font-mono">
                          你的預測：【{triathlonConfirmedChoice}】
                        </p>
                      </div>
                    ) : triathlonConfirmedChoice ? (
                      <div className="w-full p-4 rounded-xl bg-gray-900/60 border border-gray-800 text-center space-y-1">
                        <div className="text-xs font-bold text-gray-300">
                          你的預測為【{triathlonConfirmedChoice}】，本次未達獲獎門檻。感謝熱情參與！
                        </div>
                      </div>
                    ) : (
                      <div className="w-full p-4 rounded-xl bg-gray-900/60 border border-gray-800 text-center space-y-1">
                        <div className="text-xs font-bold text-gray-400">
                          本企劃已圓滿結算，感謝大家的熱情支持！
                        </div>
                      </div>
                    )
                  ) : (
                    triathlonConfirmedChoice ? (
                      <div className="w-full p-3.5 rounded-xl bg-[#142320]/60 border border-[#00FFA3]/40 text-center">
                        <p className="text-xs text-gray-300 font-mono">
                          你在本企劃中留下的預測選擇：<span className="text-[#00FFA3] font-bold">【{triathlonConfirmedChoice}】</span>
                        </p>
                      </div>
                    ) : (
                      <div className="w-full p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 text-center">
                        <p className="text-xs text-gray-400 font-mono">
                          你未於截止前參與本企劃預測（賽事已圓滿落幕）
                        </p>
                      </div>
                    )
                  )}

                  {/* 落幕提示條 */}
                  <div className="w-full py-3 px-4 rounded-xl font-black text-xs bg-[#12161f] border border-gray-800 text-gray-400 select-none flex items-center justify-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500/70" />
                    <span>本特別企劃已圓滿落幕，感謝所有玩家的熱情參與！</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ═══════════════ 書籤 3：ゆび相撲大会 預測 ═══════════════ */}
          <div className="w-full rounded-2xl border border-gray-800/90 bg-gray-900/30 overflow-hidden shadow-xl backdrop-blur-md transition-all">
            {/* 書籤頂部觸發列 */}
            <div
              onClick={toggleYubiSumoBookmark}
              className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-850/50 transition-colors select-none group"
            >
              <div className="flex items-center gap-3 truncate">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-yellow-600/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-sm shadow-amber-950/30 group-hover:border-amber-400/60 transition-colors">
                  <Bookmark className="w-4 h-4 fill-amber-400/40" />
                </div>

                <div className="flex flex-col gap-1 truncate text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-white group-hover:text-amber-200 transition-colors truncate">
                      ゆび相撲大会 預測
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 shrink-0">
                      📑 歷史企劃書籤
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-800/80 text-gray-400 border border-gray-700 shrink-0">
                      🔒 賽事已圓滿落幕
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-gray-400 font-mono flex-wrap">
                    <span className="text-amber-200/90 font-semibold">
                      總獎金池 {yubiSumoTotalPool.toLocaleString()} $TEE
                    </span>
                    <span className="text-gray-600">•</span>
                    {yubiSumoConfirmedChoice ? (
                      <span className="text-[#00FFA3] font-semibold">你的預測：【{yubiSumoConfirmedChoice}】</span>
                    ) : (
                      <span className="text-gray-500">未參與預測</span>
                    )}
                    {yubiSumoIsSettled && yubiSumoWinningChoice && (
                      <>
                        <span className="text-gray-600">•</span>
                        <span className="text-yellow-400 font-semibold">最終結果：【{yubiSumoWinningChoice}】</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-800/60 group-hover:bg-gray-800 text-xs font-bold text-amber-300/90 group-hover:text-amber-200 border border-gray-700/60 shrink-0 transition-all">
                <span className="hidden sm:inline">{isYubiSumoBookmarkExpanded ? "收合書籤" : "展開查閱"}</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isYubiSumoBookmarkExpanded ? "rotate-180" : ""}`} />
              </div>
            </div>

            {/* 書籤展開內部內容 */}
            {isYubiSumoBookmarkExpanded && (
              <div className="p-4 sm:p-6 border-t border-gray-800/80 bg-gray-950/40 space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                {/* 直播回放按鈕與總獎金池 */}
                <div className="text-center space-y-3">
                  {yubiSumoLiveStreamUrl && (
                    <div className="pt-1">
                      <a
                        href={yubiSumoLiveStreamUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600/15 hover:bg-red-600/25 border border-red-500/40 text-red-200 hover:text-white text-xs font-bold transition-all shadow-md group select-none"
                      >
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                        <span>📺 前往 YouTube 觀看賽事回放 ↗</span>
                        <ExternalLink className="w-3.5 h-3.5 text-red-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </a>
                    </div>
                  )}

                  <div className="w-full p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-[#1c160c] via-[#141009] to-[#0a0805] border border-amber-500/50 shadow-xl shadow-amber-950/30 backdrop-blur-md text-left">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                          <Coins className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-xs text-amber-200 font-bold block">
                            累積總獎金池
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono block">
                            根據預測人數增加，猜中者均分。
                          </span>
                          <span className="text-[10px] text-amber-300/90 font-mono block mt-0.5 font-bold">
                            當開出優先選項時預測者全員獲得獎金1,000＄TEE
                          </span>
                        </div>
                      </div>

                      <div className="flex items-baseline gap-1.5 self-end sm:self-center">
                        <span className="font-mono text-2xl sm:text-3xl font-black text-[#FFD700] tracking-wider drop-shadow-[0_0_12px_rgba(255,215,0,0.5)]">
                          {yubiSumoTotalPool.toLocaleString()}
                        </span>
                        <span className="text-xs text-amber-300/80 font-bold">$TEE</span>
                      </div>
                    </div>
                  </div>

                  {yubiSumoIsSettled && yubiSumoWinningChoice && (
                    <div className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/25 to-amber-500/20 border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-amber-950/30 text-center">
                      <span>🏆 ゆび相撲大会 最終結果：【{yubiSumoWinningChoice}】</span>
                    </div>
                  )}
                </div>

                {/* 六個選項卡片展示 (回顧檢視) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  {yubiSumoChoices.map((choiceName, idx) => {
                    const isSelected = yubiSumoConfirmedChoice === choiceName;
                    const isWinner = yubiSumoIsSettled && yubiSumoWinningChoice === choiceName;
                    const isSpecialPriority = choiceName === YUBI_SUMO_PRIORITY_CHOICE;

                    return (
                      <div
                        key={choiceName}
                        className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-2 select-none ${
                          isWinner
                            ? "bg-amber-950/40 border-amber-400 text-white"
                            : isSpecialPriority
                            ? "bg-[#0b0e14]/70 border-dashed border-gray-700/60 text-gray-500 opacity-60"
                            : isSelected
                            ? "bg-[#142320]/80 border-[#00FFA3]/60 text-white"
                            : "bg-[#0b0e14] border-[#181f2c] text-gray-500 opacity-60"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className={`w-5 h-5 rounded-md font-mono text-[11px] font-bold flex items-center justify-center shrink-0 ${
                            isSpecialPriority && !isWinner
                              ? "bg-gray-800/60 border border-gray-700 text-gray-500"
                              : "bg-amber-500/10 border border-amber-500/30 text-amber-300"
                          }`}>
                            {idx + 1}
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold leading-snug break-words">
                              {choiceName}
                            </span>
                            {isSpecialPriority && (
                              <span className="text-[10px] text-amber-300/80 font-mono mt-0.5 font-bold">
                                ★ 全員特殊加碼項目
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 flex items-center gap-1.5">
                          {isWinner ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950">
                              🏆 最終結果
                            </span>
                          ) : isSpecialPriority ? (
                            <Lock className="w-3.5 h-3.5 text-gray-600" />
                          ) : isSelected ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#00FFA3]/20 text-[#00FFA3]">
                              你的選擇
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 個人紀錄與成果反饋 */}
                <div className="w-full space-y-3">
                  {yubiSumoIsSettled ? (
                    yubiSumoHasWon || (yubiSumoWinningChoice === YUBI_SUMO_PRIORITY_CHOICE && yubiSumoConfirmedChoice) ? (
                      <div className="w-full p-4 rounded-xl bg-gradient-to-b from-[#142320] to-[#0d1715] border border-[#00FFA3]/70 text-center space-y-1">
                        <div className="text-sm font-black text-[#00FFA3] flex items-center justify-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span>
                            {yubiSumoWinningChoice === YUBI_SUMO_PRIORITY_CHOICE
                              ? "🎉 恭喜！開出優先選項【PekoViVi決賽對決】全員獲獎！"
                              : "🎉 恭喜預測正確！已瓜分發放獎金！"}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-200/90 font-mono">
                          {yubiSumoWinningChoice === YUBI_SUMO_PRIORITY_CHOICE
                            ? "大會開出優先選項，所有參與預測者全員獲得 1,000 $TEE 獎金！已發放至您的帳戶！"
                            : `你預測的【${yubiSumoConfirmedChoice}】為本屆大賽最終結果！`}
                        </p>
                      </div>
                    ) : yubiSumoConfirmedChoice ? (
                      <div className="w-full p-4 rounded-xl bg-gray-900/60 border border-gray-800 text-center space-y-1">
                        <div className="text-xs font-bold text-gray-300">
                          你選擇了【{yubiSumoConfirmedChoice}】{yubiSumoWinningChoice ? `，最終結果為【${yubiSumoWinningChoice}】` : ""}。感謝熱情參與！
                        </div>
                      </div>
                    ) : (
                      <div className="w-full p-4 rounded-xl bg-gray-900/60 border border-gray-800 text-center space-y-1">
                        <div className="text-xs font-bold text-gray-400">
                          本企劃已圓滿結算，感謝大家的熱情支持！
                        </div>
                      </div>
                    )
                  ) : (
                    yubiSumoConfirmedChoice ? (
                      <div className="w-full p-3.5 rounded-xl bg-[#142320]/60 border border-[#00FFA3]/40 text-center">
                        <p className="text-xs text-gray-300 font-mono">
                          你在本企劃中留下的預測選擇：<span className="text-[#00FFA3] font-bold">【{yubiSumoConfirmedChoice}】</span>
                        </p>
                      </div>
                    ) : (
                      <div className="w-full p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 text-center">
                        <p className="text-xs text-gray-400 font-mono">
                          你未於截止前參與本企劃預測（賽事已圓滿落幕）
                        </p>
                      </div>
                    )
                  )}

                  {/* 落幕提示條 */}
                  <div className="w-full py-3 px-4 rounded-xl font-black text-xs bg-[#12161f] border border-gray-800 text-gray-400 select-none flex items-center justify-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500/70" />
                    <span>本特別企劃已圓滿落幕，感謝所有玩家的熱情參與！</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ═══════════════ 書籤 4：JUMP KING HOLORACE ═══════════════ */}
          <div className="w-full rounded-2xl border border-gray-800/90 bg-gray-900/30 overflow-hidden shadow-xl backdrop-blur-md transition-all">
            {/* 書籤頂部觸發列 */}
            <div
              onClick={toggleJumpKingBookmark}
              className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-850/50 transition-colors select-none group"
            >
              <div className="flex items-center gap-3 truncate">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-yellow-600/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-sm shadow-amber-950/30 group-hover:border-amber-400/60 transition-colors">
                  <Bookmark className="w-4 h-4 fill-amber-400/40" />
                </div>

                <div className="flex flex-col gap-1 truncate text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-white group-hover:text-amber-200 transition-colors truncate">
                      JUMP KING HOLORACE 優勝者到達地點預測
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 shrink-0">
                      📑 歷史企劃書籤
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-800/80 text-gray-400 border border-gray-700 shrink-0">
                      🔒 賽事已圓滿落幕
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-gray-400 font-mono flex-wrap">
                    <span className="text-amber-200/90 font-semibold">
                      總獎金池 {jumpKingTotalPool.toLocaleString()} $TEE
                    </span>
                    <span className="text-gray-600">•</span>
                    {jumpKingConfirmedChoice ? (
                      <span className="text-[#00FFA3] font-semibold">你的預測：【{jumpKingConfirmedChoice}】</span>
                    ) : (
                      <span className="text-gray-500">未參與預測</span>
                    )}
                    {jumpKingIsSettled && jumpKingWinningChoice && (
                      <>
                        <span className="text-gray-600">•</span>
                        <span className="text-yellow-400 font-semibold">優勝：【{jumpKingWinningChoice}】</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-800/60 group-hover:bg-gray-800 text-xs font-bold text-amber-300/90 group-hover:text-amber-200 border border-gray-700/60 shrink-0 transition-all">
                <span className="hidden sm:inline">{isJumpKingBookmarkExpanded ? "收合書籤" : "展開查閱"}</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isJumpKingBookmarkExpanded ? "rotate-180" : ""}`} />
              </div>
            </div>

            {/* 書籤展開內部內容 */}
            {isJumpKingBookmarkExpanded && (
              <div className="p-4 sm:p-6 border-t border-gray-800/80 bg-gray-950/40 space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                {/* 說明與獎金 */}
                <div className="text-center space-y-3">
                  <p className="text-xs text-gray-400 leading-relaxed max-w-md mx-auto">
                    挑戰極限，誰能登頂！本企劃已於 2026 年 10 月 30 日賽事圓滿落幕。
                  </p>

                  {/* YouTube 賽事回放按鈕 */}
                  <div className="pt-1">
                    <a
                      href={JUMP_KING_LIVE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600/15 hover:bg-red-600/25 border border-red-500/40 text-red-200 hover:text-white text-xs font-bold transition-all shadow-md group select-none"
                    >
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                      <span>📺 前往 YouTube 觀看賽事回放 ↗</span>
                      <ExternalLink className="w-3.5 h-3.5 text-red-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </a>
                  </div>

                  <div className="inline-flex items-center justify-center px-5 py-2 rounded-xl bg-gradient-to-b from-[#1c160c] to-[#0e0b06] border border-amber-500/40 shadow-lg shadow-amber-950/20 backdrop-blur-md">
                    <div className="flex items-center gap-2 font-black text-white text-xs">
                      <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="text-amber-200">活動總獎金池</span>
                      <span className="font-mono text-sm text-[#FFD700] tracking-wider drop-shadow-[0_0_8px_rgba(255,215,0,0.4)]">
                        {jumpKingTotalPool.toLocaleString()} $TEE
                      </span>
                    </div>
                  </div>

                  {jumpKingIsSettled && jumpKingWinningChoice && (
                    <div className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/25 to-amber-500/20 border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-amber-950/30 text-center">
                      <span>🏆 JUMP KING HOLORACE 優勝最高到達地點：【{jumpKingWinningChoice}】</span>
                    </div>
                  )}
                </div>

                {/* 六個選項卡片展示 (回顧檢視) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  {JUMP_KING_OPTIONS.map((opt) => {
                    const isSelected = jumpKingConfirmedChoice === opt.name;
                    const isWinner = jumpKingIsSettled && jumpKingWinningChoice === opt.name;

                    return (
                      <div
                        key={opt.id}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 select-none ${
                          isWinner
                            ? "bg-amber-950/40 border-amber-400 text-white"
                            : isSelected
                            ? "bg-[#142320]/80 border-[#00FFA3]/60 text-white"
                            : "bg-[#0b0e14] border-[#181f2c] text-gray-500 opacity-60"
                        }`}
                      >
                        <span className="text-xs font-bold leading-snug break-words flex-1 min-w-0">
                          {opt.name}
                        </span>
                        <div className="shrink-0 flex items-center gap-1.5">
                          {isWinner && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950">
                              🏆 優勝
                            </span>
                          )}
                          {isSelected && !isWinner && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#00FFA3]/20 text-[#00FFA3]">
                              你的選擇
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 個人紀錄與成果反饋 */}
                <div className="w-full space-y-3">
                  {jumpKingIsSettled ? (
                    jumpKingHasWon ? (
                      <div className="w-full p-4 rounded-xl bg-gradient-to-b from-[#142320] to-[#0d1715] border border-[#00FFA3]/70 text-center space-y-1">
                        <div className="text-sm font-black text-[#00FFA3] flex items-center justify-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span>🎉 恭喜預測正確！已瓜分發放獎金！</span>
                        </div>
                        <p className="text-xs text-emerald-200/90 font-mono">
                          你預測的【{jumpKingConfirmedChoice}】為本屆大賽最終優勝地點！
                        </p>
                      </div>
                    ) : jumpKingConfirmedChoice ? (
                      <div className="w-full p-4 rounded-xl bg-gray-900/60 border border-gray-800 text-center space-y-1">
                        <div className="text-xs font-bold text-gray-300">
                          你選擇了【{jumpKingConfirmedChoice}】{jumpKingWinningChoice ? `，本屆優勝為【${jumpKingWinningChoice}】` : ''}。感謝熱情參與！
                        </div>
                      </div>
                    ) : (
                      <div className="w-full p-4 rounded-xl bg-gray-900/60 border border-gray-800 text-center space-y-1">
                        <div className="text-xs font-bold text-gray-400">
                          本企劃已圓滿結算，感謝大家的熱情支持！
                        </div>
                      </div>
                    )
                  ) : (
                    jumpKingConfirmedChoice ? (
                      <div className="w-full p-3.5 rounded-xl bg-[#142320]/60 border border-[#00FFA3]/40 text-center">
                        <p className="text-xs text-gray-300 font-mono">
                          你在本企劃中留下的預測選擇：<span className="text-[#00FFA3] font-bold">【{jumpKingConfirmedChoice}】</span>
                        </p>
                      </div>
                    ) : (
                      <div className="w-full p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 text-center">
                        <p className="text-xs text-gray-400 font-mono">
                          你未於截止前參與本企劃預測（賽事已圓滿落幕）
                        </p>
                      </div>
                    )
                  )}

                  {/* 落幕提示條 */}
                  <div className="w-full py-3 px-4 rounded-xl font-black text-xs bg-[#12161f] border border-gray-800 text-gray-400 select-none flex items-center justify-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500/70" />
                    <span>本特別企劃已圓滿落幕，感謝所有玩家的熱情參與！</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ═══════════════ 書籤 5：ホロライブ甲子園2026 ═══════════════ */}
          <div className="w-full rounded-2xl border border-gray-800/90 bg-gray-900/30 overflow-hidden shadow-xl backdrop-blur-md transition-all">
            {/* 書籤頂部觸發列 */}
            <div
              onClick={toggleKoushienBookmark}
              className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-850/50 transition-colors select-none group"
            >
              <div className="flex items-center gap-3 truncate">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-yellow-600/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-sm shadow-amber-950/30 group-hover:border-amber-400/60 transition-colors">
                  <Bookmark className="w-4 h-4 fill-amber-400/40" />
                </div>

                <div className="flex flex-col gap-1 truncate text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-white group-hover:text-amber-200 transition-colors truncate">
                      ホロライブ甲子園2026 冠軍預測
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 shrink-0">
                      📑 歷史企劃書籤
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-800/80 text-gray-400 border border-gray-700 shrink-0">
                      🔒 賽事已圓滿落幕
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-gray-400 font-mono flex-wrap">
                    <span className="text-amber-200/90 font-semibold">單人獎金 500 $TEE</span>
                    <span className="text-gray-600">•</span>
                    {koushienConfirmedChoice ? (
                      <span className="text-[#00FFA3] font-semibold">你的預測：【{koushienConfirmedChoice}】</span>
                    ) : (
                      <span className="text-gray-500">未參與預測</span>
                    )}
                    {koushienIsSettled && koushienWinningChoice && (
                      <>
                        <span className="text-gray-600">•</span>
                        <span className="text-yellow-400 font-semibold">冠軍：【{koushienWinningChoice}】</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-800/60 group-hover:bg-gray-800 text-xs font-bold text-amber-300/90 group-hover:text-amber-200 border border-gray-700/60 shrink-0 transition-all">
                <span className="hidden sm:inline">{isKoushienBookmarkExpanded ? "收合書籤" : "展開查閱"}</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isKoushienBookmarkExpanded ? "rotate-180" : ""}`} />
              </div>
            </div>

            {/* 書籤展開內部內容 */}
            {isKoushienBookmarkExpanded && (
              <div className="p-4 sm:p-6 border-t border-gray-800/80 bg-gray-950/40 space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                {/* 說明與獎金 */}
                <div className="text-center space-y-3">
                  <p className="text-xs text-gray-400 leading-relaxed max-w-md mx-auto">
                    六校爭霸，誰能登頂！本企劃已於 2026 年 10 月 17 日賽事圓滿落幕。
                  </p>

                  <div className="inline-flex items-center justify-center px-5 py-2 rounded-xl bg-gradient-to-b from-[#1c160c] to-[#0e0b06] border border-amber-500/40 shadow-lg shadow-amber-950/20 backdrop-blur-md">
                    <div className="flex items-center gap-2 font-black text-white text-xs">
                      <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="text-amber-200">正確預測獎金</span>
                      <span className="font-mono text-sm text-[#FFD700] tracking-wider drop-shadow-[0_0_8px_rgba(255,215,0,0.4)]">
                        500 $TEE
                      </span>
                    </div>
                  </div>

                  {koushienIsSettled && koushienWinningChoice && (
                    <div className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/25 to-amber-500/20 border border-amber-400/50 text-amber-200 text-xs sm:text-base font-black flex items-center justify-center gap-2 shadow-lg shadow-amber-950/30 text-center">
                      <span>🏆 ホロライブ甲子園2026 冠軍預測 結果：【{koushienWinningChoice}】</span>
                    </div>
                  )}
                </div>

                {/* 六校卡片展示 (回顧檢視) */}
                <div className="grid grid-cols-2 gap-3 w-full">
                  <div className="flex flex-col gap-3">
                    {PAST_SCHOOLS_LEFT.map((school) => {
                      const isSelected = koushienConfirmedChoice === school.name;
                      const isWinner = koushienIsSettled && koushienWinningChoice === school.name;

                      return (
                        <div
                          key={school.id}
                          className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 select-none ${
                            isWinner
                              ? "bg-amber-950/40 border-amber-400 text-white"
                              : isSelected
                              ? "bg-[#142320]/80 border-[#00FFA3]/60 text-white"
                              : "bg-[#0b0e14] border-[#181f2c] text-gray-500 opacity-60"
                          }`}
                        >
                          <span className="text-xs font-bold truncate">{school.name}</span>
                          {isWinner && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950">
                              🏆 冠軍
                            </span>
                          )}
                          {isSelected && !isWinner && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#00FFA3]/20 text-[#00FFA3]">
                              你的選擇
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-col gap-3">
                    {PAST_SCHOOLS_RIGHT.map((school) => {
                      const isSelected = koushienConfirmedChoice === school.name;
                      const isWinner = koushienIsSettled && koushienWinningChoice === school.name;

                      return (
                        <div
                          key={school.id}
                          className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 select-none ${
                            isWinner
                              ? "bg-amber-950/40 border-amber-400 text-white"
                              : isSelected
                              ? "bg-[#142320]/80 border-[#00FFA3]/60 text-white"
                              : "bg-[#0b0e14] border-[#181f2c] text-gray-500 opacity-60"
                          }`}
                        >
                          <span className="text-xs font-bold truncate">{school.name}</span>
                          {isWinner && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-400 text-slate-950">
                              🏆 冠軍
                            </span>
                          )}
                          {isSelected && !isWinner && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#00FFA3]/20 text-[#00FFA3]">
                              你的選擇
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 個人紀錄與成果反饋 */}
                <div className="w-full space-y-3">
                  {koushienIsSettled ? (
                    koushienConfirmedChoice === koushienWinningChoice ? (
                      <div className="w-full p-4 rounded-xl bg-gradient-to-b from-[#142320] to-[#0d1715] border border-[#00FFA3]/70 text-center space-y-1">
                        <div className="text-sm font-black text-[#00FFA3] flex items-center justify-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span>🎉 恭喜預測正確！已發放獎金 500 $TEE</span>
                        </div>
                        <p className="text-xs text-emerald-200/90 font-mono">
                          你預測的【{koushienConfirmedChoice}】榮獲本屆大賽冠軍！
                        </p>
                      </div>
                    ) : koushienConfirmedChoice ? (
                      <div className="w-full p-4 rounded-xl bg-gray-900/60 border border-gray-800 text-center space-y-1">
                        <div className="text-xs font-bold text-gray-300">
                          你選擇了【{koushienConfirmedChoice}】，本屆冠軍為【{koushienWinningChoice}】。感謝熱情參與！
                        </div>
                      </div>
                    ) : (
                      <div className="w-full p-4 rounded-xl bg-gray-900/60 border border-gray-800 text-center space-y-1">
                        <div className="text-xs font-bold text-gray-400">
                          本企劃已圓滿結算，感謝大家的熱情支持！
                        </div>
                      </div>
                    )
                  ) : (
                    koushienConfirmedChoice ? (
                      <div className="w-full p-3.5 rounded-xl bg-[#142320]/60 border border-[#00FFA3]/40 text-center">
                        <p className="text-xs text-gray-300 font-mono">
                          你在本企劃中留下的預測選擇：<span className="text-[#00FFA3] font-bold">【{koushienConfirmedChoice}】</span>
                        </p>
                      </div>
                    ) : (
                      <div className="w-full p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 text-center">
                        <p className="text-xs text-gray-400 font-mono">
                          你未於截止前參與本企劃預測（賽事已圓滿落幕）
                        </p>
                      </div>
                    )
                  )}

                  {/* 落幕提示條 */}
                  <div className="w-full py-3 px-4 rounded-xl font-black text-xs bg-[#12161f] border border-gray-800 text-gray-400 select-none flex items-center justify-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500/70" />
                    <span>本特別企劃已圓滿落幕，感謝所有玩家的熱情參與！</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      <BottomNav />

      {/* 担当ゲーム一覧 放大檢視燈箱 */}
      {isLineupLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ホロ新春ゲーム祭2027 担当ゲーム一覧 放大檢視"
          onClick={() => setIsLineupLightboxOpen(false)}
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 cursor-zoom-out"
        >
          <button
            type="button"
            onClick={() => setIsLineupLightboxOpen(false)}
            aria-label="關閉放大圖片"
            className="fixed top-4 right-4 z-10 w-10 h-10 rounded-full bg-gray-900/90 border border-gray-600 text-white hover:border-[#00FFA3] hover:text-[#00FFA3] flex items-center justify-center transition-colors cursor-pointer shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src="/events/holo-new-year-game-fest-2027-lineup.jpg"
            alt="ホロ新春ゲーム祭2027 担当ゲーム一覧"
            width={1257}
            height={700}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] w-auto h-auto rounded-xl shadow-2xl border border-gray-700/80 cursor-default"
          />
        </div>
      )}
    </main>
  );
}

