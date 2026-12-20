"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTee } from "@/context/TeeContext";
import { useAuth } from "@/context/AuthContext";
import TickerTape from "@/components/TickerTape";
import BottomNav from "@/components/BottomNav";
import GlobalStats from "@/components/GlobalStats";
import AssetHistoryChart from "@/components/AssetHistoryChart";
import DividendNotificationModal from "@/components/DividendNotificationModal";
import LoginRewardModal from "@/components/LoginRewardModal";
import UserProfileModal from "@/components/UserProfileModal";
import Footer from "@/components/Footer";
import { User } from "lucide-react";
import { teeteePair, UserHolding } from "@/app/types";

const PAIR_ID_MAP: Record<string, string> = {
  micomet: "MCMT",
  okakoro: "OKKR",
  pekomarin: "PKMR",
  noefure: "NEFL",
  soraz: "SRAZ",
  fubumio: "FBMO",
  shishiwata: "SSWT",
  subaruna: "SBRN",
  aziro: "AZIR",
  pekovivi: "PKVV",
  takamori: "TKMR",
  baerys: "BARS",
};

// ── Asset Donut Chart Component ──
const SLICE_COLORS = [
  "#FF69B4", // Hot Pink
  "#FFD700", // Gold
  "#00BFFF", // Sky Blue
  "#A855F7", // Purple
  "#FF7F50", // Coral / Orange
  "#3B82F6", // Royal Blue
  "#EC4899", // Rose Pink
  "#F59E0B", // Amber
  "#8B5CF6", // Violet
];

interface DonutSlice {
  pairId: string;
  stockId: string;
  name: string;
  shares: number;
  color: string;
  percentage: number;
}

function AssetDonutChart({
  holdings,
  marketData,
  totalROI,
  isAdjustedCost = false,
}: {
  holdings: UserHolding[];
  marketData: teeteePair[];
  totalROI: number;
  isAdjustedCost?: boolean;
}) {
  const [hoveredSlice, setHoveredSlice] = useState<DonutSlice | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeHoldings = holdings.filter((h) => h.shares > 0);
  const totalShares = activeHoldings.reduce((sum, h) => sum + h.shares, 0);

  const slices: DonutSlice[] = activeHoldings.map((h, idx) => {
    const pair = marketData.find((p) => p.id.toLowerCase() === h.pairId.toLowerCase());
    const stockId = PAIR_ID_MAP[h.pairId.toLowerCase()] || h.pairId.toUpperCase();
    const pct = totalShares > 0 ? (h.shares / totalShares) * 100 : 0;
    return {
      pairId: h.pairId,
      stockId,
      name: pair?.name || h.pairId,
      shares: h.shares,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
      percentage: pct,
    };
  });

  const radius = 38;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const roiColor =
    totalROI > 0 ? "text-[#FF3B3B]" : totalROI < 0 ? "text-[#00FFA3]" : "text-gray-400";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setMousePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
  };

  const handleMouseLeave = () => {
    setHoveredSlice(null);
    setMousePos(null);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex items-center justify-center select-none"
    >
      <div className="relative w-28 h-28 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
          {totalShares === 0 || slices.length === 0 ? (
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="transparent"
              stroke="#2B2F36"
              strokeWidth={strokeWidth}
            />
          ) : (
            slices.map((slice) => {
              const strokeDasharray = `${(slice.percentage / 100) * circumference} ${circumference}`;
              const strokeDashoffset = -((cumulativePercent / 100) * circumference);
              cumulativePercent += slice.percentage;

              const isHovered = hoveredSlice?.pairId === slice.pairId;

              return (
                <circle
                  key={slice.pairId}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-150 cursor-pointer origin-center opacity-90 hover:opacity-100"
                  onMouseEnter={() => setHoveredSlice(slice)}
                />
              );
            })
          )}
        </svg>

        {/* 圓餅圖中間：總報酬率 (換行後實際報酬率) */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-1">
          <span
            className={`text-[9px] font-bold leading-tight ${
              isAdjustedCost ? "text-[#FF69B4]" : "text-gray-400"
            }`}
          >
            {isAdjustedCost ? "還原報酬率：" : "總報酬率："}
          </span>
          <span className={`text-[11px] font-black leading-tight mt-0.5 ${roiColor}`}>
            {totalROI > 0 ? "+" : ""}
            {totalROI.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* 滑鼠移動到顯示並動態跟隨滑鼠標籤 " 股數（百分比）" */}
      {hoveredSlice && mousePos && (
        <div
          style={{
            left: `${mousePos.x}px`,
            top: `${mousePos.y - 12}px`,
            transform: "translate(-50%, -100%)",
          }}
          className="absolute bg-[#0B0E11]/95 text-white text-[10px] font-bold py-1 px-2.5 rounded-lg border border-[#FF69B4]/50 shadow-2xl whitespace-nowrap z-50 pointer-events-none flex items-center gap-1.5 backdrop-blur-md transition-all duration-75 ease-out"
        >
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: hoveredSlice.color }} />
          <span>{hoveredSlice.stockId}：</span>
          <span className="font-mono text-[#FFD700]">{hoveredSlice.shares.toLocaleString()} 股</span>
          <span className="font-mono text-gray-400">({hoveredSlice.percentage.toFixed(1)}%)</span>
        </div>
      )}
    </div>
  );
}

// ── 股息紀錄折疊卡片組件 (Dividend History Section Component) ──
function DividendHistorySection({
  settlementLogs,
  marketData,
}: {
  settlementLogs: any[];
  marketData: teeteePair[];
}) {
  // 按配息日期 (YYYY/MM/DD) 分組 SettlementLog
  const dateGroups = useMemo(() => {
    const groups: { [dateStr: string]: { date: Date; logs: any[] } } = {};
    (settlementLogs || []).forEach((log) => {
      const d = new Date(log.createdAt);
      const dateStr = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(
        d.getDate()
      ).padStart(2, "0")}`;
      if (!groups[dateStr]) {
        groups[dateStr] = { date: d, logs: [] };
      }
      groups[dateStr].logs.push(log);
    });
    return Object.entries(groups).sort((a, b) => b[1].date.getTime() - a[1].date.getTime());
  }, [settlementLogs]);

  // 預設配息日期折疊狀態
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({});

  const toggleDate = (dateStr: string) => {
    setCollapsedDates((prev) => ({
      ...prev,
      [dateStr]: !prev[dateStr],
    }));
  };

  // 篩選玩家真正有參與配息的歷史日期群組 (過濾掉參與檔數為 0 的日期)
  const validDateGroups = useMemo(() => {
    return dateGroups.filter(([_, group]) => {
      return group.logs.some((log) => {
        const shares = typeof log.userSharesAtSettle === "number" ? log.userSharesAtSettle : 0;
        return shares > 0;
      });
    });
  }, [dateGroups]);

  // 計算玩家歷史總受領股息金額 (僅使用 UserDividendLog 精確記錄)
  const totalEarnedOverall = useMemo(() => {
    let total = 0;
    validDateGroups.forEach(([_, group]) => {
      group.logs.forEach((log) => {
        const shares = typeof log.userSharesAtSettle === "number" ? log.userSharesAtSettle : 0;
        const payout =
          typeof log.userPayout === "number"
            ? log.userPayout
            : shares * (log.dividendPerShare || 0);
        if (shares > 0) {
          total += payout;
        }
      });
    });
    return total;
  }, [validDateGroups]);

  return (
    <div className="bg-[#181a20]/40 rounded-xl border border-[#2b2f36] overflow-hidden shadow-xl">
      {/* 1. 統一風格標題列：配息相關資訊 */}
      <div className="p-3 bg-gray-950 border-b border-[#2b2f36] flex justify-between items-center select-none">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF69B4] animate-pulse shadow-[0_0_8px_#FF69B4]" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">配息相關資訊</h3>
        </div>
        <div className="flex items-center gap-3 font-mono">
          <span className="text-xs font-bold text-white">
            累計領取 +
            {totalEarnedOverall.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            $TEE
          </span>
          <span className="text-[10px] text-gray-400 border-l border-gray-800 pl-3">
            共 {validDateGroups.length} 期配息
          </span>
        </div>
      </div>

      {/* 2. 依配息日期折疊區域 (Collapsible Groups by Date) */}
      {validDateGroups.length === 0 ? (
        <div className="p-8 text-center text-gray-500 text-xs font-bold font-mono">
          目前尚無歷史配息紀錄
        </div>
      ) : (
        <div className="divide-y divide-[#21262C] max-h-[320px] overflow-y-auto custom-scrollbar">
          {validDateGroups.map(([dateStr, group]) => {
            const isCollapsed = collapsedDates[dateStr] ?? true;

            let dateTotalEarned = 0;
            // 僅使用 UserDividendLog 精確記錄的持股與配息金額 (不隨目前持股變動)
            const items = group.logs
              .map((log) => {
                const pair = marketData.find(
                  (p) => p.id.toLowerCase() === log.pairId.toLowerCase()
                );

                const shares =
                  typeof log.userSharesAtSettle === "number" ? log.userSharesAtSettle : 0;
                const payout =
                  typeof log.userPayout === "number"
                    ? log.userPayout
                    : shares * (log.dividendPerShare || 0);

                if (shares > 0) {
                  dateTotalEarned += payout;
                }

                return {
                  log,
                  pair,
                  shares,
                  payout,
                  stockId: PAIR_ID_MAP[log.pairId.toLowerCase()] || log.pairId.toUpperCase(),
                  name: pair?.name || log.pairId,
                };
              })
              .filter((item) => item.shares > 0);

            const participatingCount = items.length;
            if (participatingCount === 0) return null;

            return (
              <div key={dateStr} className="bg-gray-950/30">
                {/* 配息日期折疊標題列 */}
                <button
                  onClick={() => toggleDate(dateStr)}
                  className="w-full px-4 py-2.5 bg-[#131722]/80 hover:bg-gray-900/80 transition-colors border-b border-[#2b2f36]/40 flex justify-between items-center text-left select-none"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-gray-200">{dateStr}</span>
                    <span className="text-[10px] text-gray-500 font-mono">
                      ({participatingCount} 檔配息)
                    </span>
                  </div>

                  <div className="flex items-center gap-4 font-mono">
                    <div className="text-right">
                      <span className="text-[10px] text-gray-400 block">本期配息金額</span>
                      <span className="text-xs font-bold text-white">
                        +
                        {dateTotalEarned.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        $TEE
                      </span>
                    </div>
                    <span className="text-gray-400 text-xs transition-transform duration-200">
                      {isCollapsed ? "▼" : "▲"}
                    </span>
                  </div>
                </button>

                {/* 折疊內容：個股領息明細表 */}
                {!isCollapsed && (
                  <div className="overflow-x-auto custom-scrollbar bg-black/20">
                    {items.length === 0 ? (
                      <div className="py-4 text-center text-gray-500 text-[11px] font-mono">
                        基準日無持有配息商品
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse font-mono">
                        <thead>
                          <tr className="bg-gray-950/80 text-gray-500 text-[10px] font-bold border-b border-[#2b2f36] uppercase tracking-wider select-none whitespace-nowrap leading-tight">
                            <th className="px-4 py-1.5 border-r border-[#2b2f36]/60">商品</th>
                            <th className="px-4 py-1.5 text-right border-r border-[#2b2f36]/60">
                              每股配息
                            </th>
                            <th className="px-4 py-1.5 text-right border-r border-[#2b2f36]/60">
                              基準日持有股數
                            </th>
                            <th className="px-4 py-1.5 text-right">本期配息金額</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#21262C]/60 text-xs">
                          {items.map((item) => (
                            <tr
                              key={item.log.id}
                              className="hover:bg-gray-900/30 transition-colors"
                            >
                              <td className="px-4 py-1.5 border-r border-[#2b2f36]/60">
                                <div className="font-bold text-xs text-gray-200 uppercase tracking-wider">
                                  {item.stockId}
                                </div>
                              </td>
                              <td className="px-4 py-1.5 text-right border-r border-[#2b2f36]/60 text-gray-300">
                                {item.log.dividendPerShare.toFixed(2)} $TEE
                              </td>
                              <td className="px-4 py-1.5 text-right border-r border-[#2b2f36]/60 text-gray-300">
                                {item.shares.toLocaleString(undefined, {
                                  maximumFractionDigits: 0,
                                })}{" "}
                                股
                              </td>
                              <td className="px-4 py-1.5 text-right font-bold text-white">
                                +
                                {item.payout.toLocaleString(undefined, {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}{" "}
                                $TEE
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AssetsPage() {
  const router = useRouter();
  const [isAdjustedCost, setIsAdjustedCost] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    balance,
    availableBalance,
    holdings,
    marketData,
    orders,
    cancelOrder,
    isCancelling,
    marketStatus,
    settlementLogs,
    eventRewardLogs,
  } = useTee();
  const { user } = useAuth();

  // 計算特定持股在是否啟動還原成本下的有效均價
  const getHoldingEffectiveAvgCost = (h: UserHolding, adjusted: boolean) => {
    if (!adjusted) return h.avgCost;
    if (typeof h.adjustedAvgCost === "number") {
      return h.adjustedAvgCost;
    }
    const cycleStartTime = h.firstBoughtAt ? new Date(h.firstBoughtAt).getTime() : 0;
    const pairLogs = (settlementLogs || []).filter((l: any) => {
      if (l.pairId.toLowerCase() !== h.pairId.toLowerCase()) return false;
      const settleTime = new Date(l.createdAt).getTime();
      if (cycleStartTime > 0 && settleTime < cycleStartTime) return false;
      return typeof l.userSharesAtSettle === "number" && l.userSharesAtSettle > 0;
    });
    const cumulativeDividendPerShare = pairLogs.reduce(
      (sum: number, l: any) => sum + (l.dividendPerShare || 0),
      0
    );
    return Math.max(0, h.avgCost - cumulativeDividendPerShare);
  };

  const totalStockValue = holdings.reduce((sum, h) => {
    const pair = marketData.find((p) => p.id.toLowerCase() === h.pairId.toLowerCase());
    return sum + h.shares * (pair?.price || 0);
  }, 0);

  const totalCost = holdings.reduce((sum, h) => {
    const effectiveAvgCost = getHoldingEffectiveAvgCost(h, isAdjustedCost);
    return sum + h.shares * effectiveAvgCost;
  }, 0);
  const totalProfit = totalStockValue - totalCost;
  const totalROI =
    totalCost > 0
      ? (totalProfit / totalCost) * 100
      : totalCost === 0 && totalStockValue > 0
      ? 100
      : 0;

  const netWorth = balance + totalStockValue;

  if (!mounted) {
    return (
      <main className="min-h-screen bg-[#020617] text-white flex flex-col justify-center items-center font-mono">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-pink-500/20 border-t-pink-500 rounded-full animate-spin" />
          <span className="text-[10px] text-gray-500 font-bold tracking-widest uppercase animate-pulse">
            正在載入個人資產...
          </span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col pb-20 font-mono">
      <TickerTape />

      <GlobalStats />

      {marketStatus !== "OPEN" && marketStatus !== "PRE_MARKET" && (
        <div className="bg-red-600 text-white text-center py-2 text-sm font-bold animate-pulse font-mono">
          {marketStatus === "MAINTENANCE"
            ? "⚠️ 系統維護中，目前全面禁止任何交易與掛單操作 ⚠️"
            : "⚠️ 交易所休市中 (開盤時間為週二至週日 19:00 - 24:00，18:45 開放限價掛單) ⚠️"}
        </div>
      )}
      {marketStatus === "PRE_MARKET" && (
        <div className="bg-[#F0B90B] text-slate-950 text-center py-2 text-sm font-bold animate-pulse font-mono">
          📢 盤前試撮掛單期 (18:45 ~ 19:00) 📢
        </div>
      )}

      <div className="flex-1">
        <div className="p-4 space-y-4">
          {user ? (
            <div
              onClick={() => setIsProfileModalOpen(true)}
              className="bg-[#181a20]/60 hover:bg-[#181a20]/90 border border-[#2b2f36] hover:border-pink-500/40 p-3 rounded-xl flex items-center justify-between cursor-pointer transition-all group select-none shadow-lg"
              title="點擊查看或編輯個人資料"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-10 h-10 rounded-full border border-slate-700 group-hover:border-pink-500/60 overflow-hidden bg-slate-900 flex items-center justify-center shrink-0 transition-colors">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt="avatar"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <User className="w-5 h-5 text-emerald-400 group-hover:text-pink-400 transition-colors" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white flex items-center gap-1.5">
                    <span className="truncate">{user.name || user.email.split("@")[0]}</span>
                    <span className="text-[10px] text-pink-400 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                      ✎ 編輯資料
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 font-mono truncate">{user.email}</p>
                </div>
              </div>
              <div className="shrink-0 pl-2">
                <span className="text-[10px] bg-slate-800 group-hover:bg-pink-950/40 border border-slate-700 group-hover:border-pink-500/40 text-slate-300 group-hover:text-pink-300 px-2 py-0.5 rounded-full transition-all">
                  個人帳戶
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-3 flex items-center justify-between gap-2 text-xs text-slate-300 shadow-lg">
              <div className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">💡 訪客試玩模式</span>
                <span className="text-slate-400 hidden sm:inline">
                  登入或註冊專屬交易帳號即可領取 10,000 $TEE 初始資產並永久保存投資紀錄！
                </span>
              </div>
              <Link
                href="/login?redirect=/assets"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1 rounded-lg text-xs shrink-0 transition-colors"
              >
                登入 / 註冊
              </Link>
            </div>
          )}

          <div className="bg-[#181a20]/40 p-4 rounded-xl border border-[#2b2f36] flex justify-between items-center bg-gray-950/20">
            <div className="flex flex-col justify-center space-y-3">
              <div>
                <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider">
                  總資產估值
                </p>
                <p className="text-lg font-black text-white mt-0.5">
                  {netWorth.toLocaleString()} $TEE
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider">
                  可用資產
                </p>
                <p className="text-base font-bold text-[#00FFA3] mt-0.5">
                  {availableBalance.toLocaleString()} $TEE
                </p>
                {balance > availableBalance && (
                  <p className="text-[9px] text-[#848E9C] font-mono mt-0.5">
                    (委託買單保留: {(balance - availableBalance).toLocaleString()})
                  </p>
                )}
              </div>
            </div>

            <AssetDonutChart
              holdings={holdings}
              marketData={marketData}
              totalROI={totalROI}
              isAdjustedCost={isAdjustedCost}
            />
          </div>

          <div className="bg-[#181a20]/40 rounded-xl border border-[#2b2f36] overflow-hidden">
            <div className="p-3 bg-gray-950 border-b border-[#2b2f36] flex justify-between items-center select-none">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00FFA3] animate-pulse shadow-[0_0_8px_#00FFA3]" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  當前持有部位
                </h3>
              </div>
              <div className="flex items-center gap-3 font-mono">
                <button
                  onClick={() => setIsAdjustedCost((prev) => !prev)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all duration-150 border flex items-center gap-1.5 select-none cursor-pointer ${
                    isAdjustedCost
                      ? "bg-[#FF69B4]/10 text-[#FF69B4] border-[#FF69B4]/40 hover:bg-[#FF69B4]/20 shadow-[0_0_8px_rgba(255,105,180,0.2)]"
                      : "bg-gray-900 text-gray-400 border-gray-800 hover:text-white hover:bg-gray-800"
                  }`}
                  title="加回歷史除息金額（還原成本計算）"
                >
                  <span
                    className={`w-3 h-3 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors ${
                      isAdjustedCost
                        ? "border-[#FF69B4] bg-[#FF69B4] text-gray-950"
                        : "border-gray-500 bg-transparent"
                    }`}
                  >
                    {isAdjustedCost && (
                      <svg
                        className="w-2.5 h-2.5 stroke-[3.5]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                  <span>還原成本</span>
                </button>
                <span className="text-[10px] font-mono text-gray-400">
                  共 {holdings.length} 檔
                </span>
              </div>
            </div>
            {holdings.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-xs font-bold">目前無持股</div>
            ) : (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse font-mono">
                  <thead>
                    <tr className="bg-gray-950 text-gray-500 text-[10px] font-bold border-b border-[#2b2f36] uppercase tracking-wider select-none whitespace-nowrap leading-tight">
                      <th className="px-3 py-2 border-r border-[#2b2f36]/60 align-bottom">商品</th>
                      <th className="px-3 py-2 text-right border-r border-[#2b2f36]/60">
                        <div>市價</div>
                        <div>{isAdjustedCost ? "還原均價" : "均價"}</div>
                      </th>
                      <th className="px-3 py-2 text-right border-r border-[#2b2f36]/60">
                        <div>現值</div>
                        <div>{isAdjustedCost ? "還原成本" : "成本"}</div>
                      </th>
                      <th className="px-3 py-2 text-right border-r border-[#2b2f36]/60">
                        <div>總股數</div>
                        <div>可用股數</div>
                      </th>
                      <th className="px-3 py-2 text-right">
                        <div>未實現損益</div>
                        <div>報酬率</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262C]">
                    {holdings.map((h) => {
                      const pair = marketData.find(
                        (p) => p.id.toLowerCase() === h.pairId.toLowerCase()
                      );
                      if (!pair) return null;
                      const pendingSellVolume = (orders || [])
                        .filter(
                          (o) =>
                            (o.isUser || !o.botId) &&
                            o.pairId.toLowerCase() === h.pairId.toLowerCase() &&
                            (o.type === "sell" || (o as any).side === "SELL")
                        )
                        .reduce((sum, o) => sum + o.amount, 0);
                      const availableShares = Math.max(0, h.shares - pendingSellVolume);

                      const effectiveAvgCost = getHoldingEffectiveAvgCost(h, isAdjustedCost);

                      const value = h.shares * pair.price;
                      const cost = h.shares * effectiveAvgCost;
                      const profit = (pair.price - effectiveAvgCost) * h.shares;
                      const roi =
                        effectiveAvgCost > 0
                          ? ((pair.price - effectiveAvgCost) / effectiveAvgCost) * 100
                          : 0;
                      const profitColor =
                        profit > 0
                          ? "text-[#FF3B3B]"
                          : profit < 0
                          ? "text-[#00FFA3]"
                          : "text-gray-400";
                      const stockId =
                        PAIR_ID_MAP[pair.id.toLowerCase()] || pair.id.toUpperCase();
                      return (
                        <tr
                          key={h.pairId}
                          onClick={() => router.push(`/market/${pair.id}`)}
                          className="hover:bg-gray-900/40 transition-colors cursor-pointer select-none"
                        >
                          <td className="px-3 py-3 border-r border-[#2b2f36]/60">
                            <div className="font-bold text-xs text-white uppercase tracking-wider">
                              {stockId}
                            </div>
                            <div className="text-[9px] text-gray-500 truncate max-w-[80px]">
                              {pair.name}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right border-r border-[#2b2f36]/60">
                            <div className="text-xs font-bold text-white">
                              {pair.price.toFixed(2)}
                            </div>
                            <div
                              className={`text-[10px] ${
                                isAdjustedCost ? "text-[#FF69B4] font-bold" : "text-gray-400"
                              }`}
                            >
                              {effectiveAvgCost.toFixed(2)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right border-r border-[#2b2f36]/60">
                            <div className="text-xs font-bold text-white">
                              {value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </div>
                            <div
                              className={`text-[10px] ${
                                isAdjustedCost ? "text-[#FF69B4] font-bold" : "text-gray-400"
                              }`}
                            >
                              {cost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right border-r border-[#2b2f36]/60">
                            <div className="text-xs font-bold text-white">
                              {h.shares.toLocaleString()} 股
                            </div>
                            <div className="text-[10px] text-gray-400 font-mono">
                              {availableShares.toLocaleString()} 股
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className={`text-xs font-bold ${profitColor}`}>
                              {profit > 0 ? "+" : ""}
                              {profit.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </div>
                            <div className={`text-[10px] ${profitColor}`}>
                              {profit > 0 ? "+" : ""}
                              {roi.toFixed(2)}%
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 目前委託狀態 (Active Pending Orders) */}
          {(() => {
            const myPendingOrders = (orders || []).filter((o) => o.isUser || !o.botId);
            return (
              <div className="bg-[#181a20]/40 rounded-xl border border-[#2b2f36] overflow-hidden">
                <div className="p-3 bg-gray-950 border-b border-[#2b2f36] flex justify-between items-center select-none">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FFD700] animate-pulse shadow-[0_0_8px_#FFD700]" />
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      當前委託狀態
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-gray-400">
                    共 {myPendingOrders.length} 筆
                  </span>
                </div>

                {myPendingOrders.length === 0 ? (
                  <div className="p-8 text-center text-gray-500 text-xs font-bold font-mono">
                    目前無未成交委託單
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono">
                      <thead>
                        <tr className="bg-gray-950 text-gray-500 text-[10px] font-bold border-b border-[#2b2f36] uppercase tracking-wider select-none">
                          <th className="px-3 py-2 border-r border-[#2b2f36]/60">商品 / 股號</th>
                          <th className="px-3 py-2 border-r border-[#2b2f36]/60">類型</th>
                          <th className="px-3 py-2 text-right border-r border-[#2b2f36]/60">
                            委託價格
                          </th>
                          <th className="px-3 py-2 text-right border-r border-[#2b2f36]/60">
                            委託數量
                          </th>
                          <th className="px-3 py-2 text-center">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#21262C]">
                        {myPendingOrders.map((o) => {
                          const stockId =
                            PAIR_ID_MAP[o.pairId.toLowerCase()] || o.pairId.toUpperCase();
                          const pair = marketData.find(
                            (p) => p.id.toLowerCase() === o.pairId.toLowerCase()
                          );
                          const isBuy = o.type === "buy" || (o as any).side === "BUY";
                          return (
                            <tr
                              key={o.id}
                              className="hover:bg-gray-900/40 transition-colors text-xs font-bold"
                            >
                              <td
                                onClick={() => router.push(`/market/${o.pairId}`)}
                                className="px-3 py-2.5 cursor-pointer"
                              >
                                <div className="font-bold text-xs text-white uppercase tracking-wider">
                                  {stockId}
                                </div>
                                <div className="text-[9px] text-gray-500 truncate max-w-[90px]">
                                  {pair?.name || o.pairId}
                                </div>
                              </td>
                              <td
                                className={`px-3 py-2.5 font-bold ${
                                  isBuy ? "text-[#FF3B3B]" : "text-[#00FFA3]"
                                }`}
                              >
                                {isBuy ? "買進" : "賣出"}
                              </td>
                              <td className="px-3 py-2.5 text-right text-white font-mono font-bold">
                                {o.price.toFixed(2)}
                              </td>
                              <td className="px-3 py-2.5 text-right text-white font-mono">
                                {o.amount.toLocaleString()} 股
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                <button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    const res = await cancelOrder(o.id);
                                    if (!res.success) {
                                      alert(res.message || "撤單失敗");
                                    }
                                  }}
                                  disabled={isCancelling}
                                  className={`px-2.5 py-1 rounded transition-colors text-[10px] font-bold ${
                                    isCancelling
                                      ? "bg-[#2B3139] text-[#474D57] cursor-not-allowed"
                                      : "bg-[#2B3139] hover:bg-[#FF3B3B]/20 text-gray-300 hover:text-[#FF3B3B] border border-gray-700/50"
                                  }`}
                                >
                                  {isCancelling ? "撤銷中" : "撤單"}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}

          {/* 已領股息總額資訊卡 */}
          <DividendHistorySection settlementLogs={settlementLogs} marketData={marketData} />

          {/* 企劃獎金明細 */}
          <div className="bg-[#181a20]/40 rounded-xl border border-[#2b2f36] overflow-hidden shadow-xl font-mono">
            <div className="p-3 bg-gray-950 border-b border-[#2b2f36] flex justify-between items-center select-none">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFD700] animate-pulse shadow-[0_0_8px_#FFD700]" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  企劃獎金明細
                </h3>
              </div>
              <div className="flex items-center gap-3 font-mono">
                <span className="text-xs font-bold text-white">
                  累計領取 +
                  {(eventRewardLogs || [])
                    .reduce((sum: number, r: any) => sum + (r.amount || 0), 0)
                    .toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                  $TEE
                </span>
                <span className="text-[10px] text-gray-400 border-l border-gray-800 pl-3">
                  共 {(eventRewardLogs || []).length} 筆
                </span>
              </div>
            </div>

            {!eventRewardLogs || eventRewardLogs.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-xs font-bold font-mono">
                目前尚無企劃獎金發放紀錄
              </div>
            ) : (
              <div className="divide-y divide-[#21262C]/60">
                {eventRewardLogs.map((item: any) => (
                  <div
                    key={item.id}
                    className="p-3 px-4 flex justify-between items-center hover:bg-gray-900/30 transition-colors"
                  >
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold text-gray-200">
                        {item.title || "特別企劃預測獎勵"}
                      </span>
                      {item.createdAt && (
                        <span className="text-[10px] text-gray-500 font-sans mt-0.5">
                          {new Date(item.createdAt).toLocaleDateString("zh-TW")}
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-xs sm:text-sm font-bold text-[#00FFA3]">
                        +{item.amount?.toLocaleString() || 500} $TEE
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 最下方總資產歷史變化分時圖 (1M, 3M, 6M, 1Y, MAX) */}
          <AssetHistoryChart
            holdings={holdings}
            marketData={marketData}
            balance={balance}
            netWorth={netWorth}
          />
        </div>
      </div>

      <Footer />
      <DividendNotificationModal />
      <LoginRewardModal />
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
      <BottomNav />
    </main>
  );
}
