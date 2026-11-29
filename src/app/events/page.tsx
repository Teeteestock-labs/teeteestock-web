"use client";

import { useState, useEffect } from "react";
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
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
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

export default function EventsPage() {
  const { user } = useAuth();

  // ── 歷屆企劃 1：ホロドリトライアスロン 三連單 ──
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

  // ── 歷屆企劃 2：ゆび相撲大会 預測 ──
  const [isYubiSumoBookmarkExpanded, setIsYubiSumoBookmarkExpanded] = useState<boolean>(false);
  const [yubiSumoConfirmedChoice, setYubiSumoConfirmedChoice] = useState<string | null>(null);
  const [yubiSumoIsSettled, setYubiSumoIsSettled] = useState<boolean>(false);
  const [yubiSumoWinningChoice, setYubiSumoWinningChoice] = useState<string | null>(null);
  const [yubiSumoHasWon, setYubiSumoHasWon] = useState<boolean | null>(null);
  const [yubiSumoTotalPool, setYubiSumoTotalPool] = useState<number>(5000);
  const [yubiSumoChoices, setYubiSumoChoices] = useState<readonly string[]>(YUBI_SUMO_CHOICES);
  const [yubiSumoLiveStreamUrl, setYubiSumoLiveStreamUrl] = useState<string | null>(YUBI_SUMO_LIVE_URL);

  // ── 歷屆企劃 3：JUMP KING HOLORACE ──
  const [isJumpKingBookmarkExpanded, setIsJumpKingBookmarkExpanded] = useState<boolean>(false);
  const [jumpKingConfirmedChoice, setJumpKingConfirmedChoice] = useState<string | null>(null);
  const [jumpKingIsSettled, setJumpKingIsSettled] = useState<boolean>(false);
  const [jumpKingWinningChoice, setJumpKingWinningChoice] = useState<string | null>(null);
  const [jumpKingHasWon, setJumpKingHasWon] = useState<boolean | null>(null);
  const [jumpKingTotalPool, setJumpKingTotalPool] = useState<number>(5000);

  // ── 歷屆企劃 4：ホロライブ甲子園2026 ──
  const [isKoushienBookmarkExpanded, setIsKoushienBookmarkExpanded] = useState<boolean>(false);
  const [koushienConfirmedChoice, setKoushienConfirmedChoice] = useState<string | null>(null);
  const [koushienIsSettled, setKoushienIsSettled] = useState<boolean>(false);
  const [koushienWinningChoice, setKoushienWinningChoice] = useState<string | null>(null);

  // 讀取書籤展開偏好
  useEffect(() => {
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

  // 載入歷屆企劃預測紀錄與結果
  useEffect(() => {
    let isMounted = true;

    // 1. 載入歷屆企劃：ホロドリトライアスロン 三連單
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
  }, [user?.id]);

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

      <div className="flex-1 flex flex-col items-center justify-start px-4 py-8 max-w-2xl mx-auto w-full">
        {/* 企劃主標題區 */}
        <div className="text-center mb-6 w-full">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#181a20] border border-[#2b2f36] text-[11px] text-[#00FFA3] font-bold mb-3 shadow-inner">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            特別企劃 · SPECIAL EVENTS
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-white tracking-wide mb-2">
            社群特別企劃專區
          </h1>

          <p className="text-xs text-gray-400 leading-relaxed max-w-md mx-auto">
            期間限定重大賽事預測活動，猜中領取高額 $TEE 榮譽獎金！
          </p>
        </div>

        {/* ── 當前狀態卡片：目前無進行中賽事 ── */}
        <div className="w-full mb-8">
          <div className="p-6 rounded-2xl bg-gradient-to-b from-[#141822] via-[#0f131a] to-[#0a0d12] border border-gray-800/90 shadow-xl backdrop-blur-md text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto shadow-inner shadow-amber-950/40">
              <Sparkles className="w-6 h-6 text-amber-300" />
            </div>

            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-black text-white">
                目前尚無進行中的特別企劃
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed max-w-md mx-auto">
                近期賽事企劃已圓滿落幕，下方可查閱歷屆企劃預測紀錄與結果，敬請期待下一期精彩賽事企劃！
              </p>
            </div>

            <div className="pt-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-800/60 border border-gray-700/60 text-[11px] font-bold text-gray-400">
                <span className="w-2 h-2 rounded-full bg-gray-500" />
                賽事籌備中 · 敬請期待
              </span>
            </div>
          </div>
        </div>

        {/* ── 歷屆企劃回顧區：以書籤折疊方式保存 ── */}
        <section className="w-full space-y-4">
          <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-amber-400 fill-amber-400/20" />
              <h2 className="text-sm font-bold text-white tracking-wide">歷屆企劃回顧 (Past Events)</h2>
            </div>
            <span className="text-[11px] text-gray-500 font-mono">4 筆歷史書籤</span>
          </div>

          {/* ═══════════════ 書籤 1：ホロドリトライアスロン 三連單 ═══════════════ */}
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

          {/* ═══════════════ 書籤 2：ゆび相撲大会 預測 ═══════════════ */}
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

          {/* ═══════════════ 書籤 3：JUMP KING HOLORACE ═══════════════ */}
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

          {/* ═══════════════ 書籤 4：ホロライブ甲子園2026 ═══════════════ */}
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
    </main>
  );
}

