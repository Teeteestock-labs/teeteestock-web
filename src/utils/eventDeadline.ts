export const HOLO_KOUSHIEN_EVENT_ID = 'holo_koushien_2026';
export const JUMP_KING_EVENT_ID = 'jump_king_holorace';
export const YUBI_SUMO_EVENT_ID = 'yubi_sumo_tournament';
export const HOLO_TRIATHLON_EVENT_ID = 'holo_triathlon_2026';
export const HOLO_YEAR_END_CUP_EVENT_ID = 'holo_year_end_cup_2026';
export const HOLO_NEW_YEAR_GAME_FEST_EVENT_ID = 'holo_new_year_game_fest_2027';

export const HOLO_TRIATHLON_TITLE = 'ホロドリトライアスロン 三連單';
export const HOLO_YEAR_END_CUP_TITLE = '[ホロ年末CUP2026] 預測';
export const HOLO_NEW_YEAR_GAME_FEST_TITLE = 'ホロ新春ゲーム祭2027';

export const JUMP_KING_LIVE_URL = 'https://www.youtube.com/watch?v=b6mcVgI0JjY';
export const YUBI_SUMO_LIVE_URL: string | null = null; // 官方直播連結公布後更新
export const HOLO_TRIATHLON_LIVE_URL: string | null = null;
export const HOLO_YEAR_END_CUP_LIVE_URL: string | null = null;
export const HOLO_NEW_YEAR_GAME_FEST_LIVE_URL: string | null = null;
export const HOLO_YEAR_END_CUP_DEADLINE_TEXT = '12/18 00:00 UTC+8';
export const HOLO_NEW_YEAR_GAME_FEST_DEADLINE_TEXT = '2027/1/7 00:00:00 UTC+8';
export const HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE = 1000000;
export const HOLO_NEW_YEAR_GAME_FEST_MAX_PRIZE = 100000;
export const YEAR_END_CUP_OVERALL_VACANT_LABEL = '因比賽中止從缺';

export const NEW_YEAR_GAME_FEST_CHOICES = ['春', '夏', '秋', '冬'] as const;
export type NewYearGameFestChoice = (typeof NEW_YEAR_GAME_FEST_CHOICES)[number];

export const NEW_YEAR_GAME_FEST_ITEMS = [
  { key: 'game1', label: '①：ホロライブドリームス リズムゲーム', shortLabel: '①' },
  { key: 'game2', label: '②：ホロライブドリームス ポカジャン!', shortLabel: '②' },
  { key: 'game3', label: '③：めっちゃカメレオン', shortLabel: '③' },
  { key: 'game4', label: '④：利用規約に同意したい', shortLabel: '④' },
  { key: 'game5', label: '⑤：BOMBANANA!', shortLabel: '⑤' },
  { key: 'game6', label: '⑥：ホロライブ楽曲以心伝心ゲーム', shortLabel: '⑥' },
  { key: 'game7', label: '⑦：Fall Guys', shortLabel: '⑦' },
  { key: 'game8', label: '⑧：Puzzle Together', shortLabel: '⑧' },
  { key: 'champion', label: '總冠軍', shortLabel: '總冠軍' },
] as const;

export type NewYearGameFestItemKey = (typeof NEW_YEAR_GAME_FEST_ITEMS)[number]['key'];
export type NewYearGameFestPredictions = Record<NewYearGameFestItemKey, NewYearGameFestChoice>;

export const NEW_YEAR_GAME_FEST_LINEUP: Record<
  NewYearGameFestItemKey,
  Record<NewYearGameFestChoice, readonly string[]>
> = {
  game1: {
    春: ['セシリア・イマーグリーン', '音乃瀬奏'],
    夏: ['ベスティア・ゼータ', 'ときのそら'],
    秋: ['鷹嶺ルイ', '桃鈴ねね'],
    冬: ['ラオーラ・パンテーラ', 'アイラニ・イオフィフティーン'],
  },
  game2: {
    春: ['常闇トワ', '尾丸ポルカ'],
    夏: ['角巻わため', '雪花ラミィ'],
    秋: ['兎田ぺこら', '小鳥遊キアラ'],
    冬: ['大神ミオ', '儒烏風亭らでん'],
  },
  game3: {
    春: ['クレイジー・オリー', 'セシリア・イマーグリーン'],
    夏: ['白上フブキ', 'ムーナ・ホシノヴァ'],
    秋: ['白銀ノエル', 'オーロ・クロニー'],
    冬: ['風真いろは', '綺々羅々ヴィヴィ'],
  },
  game4: {
    春: ['猫又おかゆ', '博衣こより'],
    夏: ['星街すいせい', '森カリオペ'],
    秋: ['ジジ・ムリン', '百灯キョーコ'],
    冬: ['AZKi', 'カエラ・コヴァルスキア'],
  },
  game5: {
    春: ['アユンダ・リス', 'フワワ・アビスガード', '宙科そぴあ'],
    夏: ['一伊那尓栖', '轟はじめ', 'エリザベス・ローズ・ブラッドフレイム'],
    秋: ['ロボ子さん', 'アーニャ・メルフィッサ', 'こぼ・かなえる'],
    冬: ['ハコス・ベールズ', 'シオリ・ノヴェラ', '輪堂千速'],
  },
  game6: {
    春: ['さくらみこ', 'ラプラス・ダークネス', '古石ビジュー', '響咲リオナ'],
    夏: ['白上フブキ', '夏色まつり', '一条莉々華', '熱千めら'],
    秋: ['百鬼あやめ', 'パヴォリア・レイネ', 'ジジ・ムリン', '水宮枢'],
    冬: ['大空スバル', '不知火フレア', '輪堂千速', '鈴鳴つづり'],
  },
  game7: {
    春: ['全員参戦'],
    夏: ['全員参戦'],
    秋: ['全員参戦'],
    冬: ['全員参戦'],
  },
  game8: {
    春: ['全員参戦'],
    夏: ['全員参戦'],
    秋: ['全員参戦'],
    冬: ['全員参戦'],
  },
  champion: {
    春: [],
    夏: [],
    秋: [],
    冬: [],
  },
};

export function formatNewYearGameFestOptionLabel(
  itemKey: NewYearGameFestItemKey,
  season: NewYearGameFestChoice
): string {
  const members = NEW_YEAR_GAME_FEST_LINEUP[itemKey]?.[season];
  if (members && members.length > 0) {
    return `${season}（${members.join('/')}）`;
  }
  return season;
}

export const NEW_YEAR_GAME_FEST_PRIZE_TABLE = [
  0, 1000, 2000, 3000, 4000, 8000, 12500, 25000, 50000, 100000,
] as const;

export interface NewYearGameFestEvalResult {
  hitCount: number;
  amount: number;
  itemResults: Record<NewYearGameFestItemKey, boolean>;
}

export interface NewYearGameFestTierStat {
  hitCount: number;
  count: number;
  unitPrize: number;
  subtotal: number;
}

export interface TriathlonContestant {
  id: string;
  jp: string;
  en: string;
}

export const TRIATHLON_CONTESTANTS: readonly TriathlonContestant[] = [
  { id: 'roboco', jp: 'ロボ子さん', en: 'Roboco-san' },
  { id: 'fubuki', jp: '白上フブキ', en: 'Shirakami Fubuki' },
  { id: 'noel', jp: '白銀ノエル', en: 'Shirogane Noel' },
  { id: 'laplus', jp: 'ラプラス・ダークネス', en: 'La+ Darknesss' },
  { id: 'ollie', jp: 'クレイジー・オリー', en: 'Kureiji Ollie' },
  { id: 'anya', jp: 'アーニャ・メルフィッサ', en: 'Anya Melfissa' },
  { id: 'kaela', jp: 'カエラ・コヴァルスキア', en: 'Kaela Kovalskia' },
  { id: 'kobo', jp: 'こぼ・かなえる', en: 'Kobo Kanaeru' },
  { id: 'calliope', jp: '森カリオペ', en: 'Mori Calliope' },
  { id: 'baelz', jp: 'ハコス・ベールズ', en: 'Hakos Baelz' },
  { id: 'fuwawa', jp: 'フワワ・アビスガード', en: 'Fuwawa Abyssgard' },
  { id: 'chihaya', jp: '輪堂千速', en: 'Rindo Chihaya' },
  { id: 'tsuzuri', jp: '鈴鳴つづり', en: 'Suzuna Tsuzuri' },
] as const;

export const TRIATHLON_PRIZE_TIERS = {
  EXACT_ALL: 15000,
  ANY_ORDER_ALL: 7500,
  FIRST_ONLY: 2500,
} as const;

export const VALID_SCHOOL_CHOICES = [
  'WAOOON高校',
  '白銀学園高校',
  'AHOY高校',
  'ポルポル高校',
  'こんこよ高校',
  '壁咲高校',
] as const;

export const JUMP_KING_CHOICES = [
  'Redcrown Woods紅冠林',
  'Colossal Drain巨型排水管',
  "False King's Keep偽王的城堡",
  '(Bargainburg巴根堡/Great Frontier廣闊的邊境/Stormwall Pass風暴牆的關隘)',
  '(Chapel Perilous危險教堂/Blue Ruin深藍廢墟/The Tower塔樓)',
  '成功通關',
] as const;

export const YUBI_SUMO_PRIORITY_CHOICE = 'PekoViVi決賽對決（優先選項）';

// ゆび相撲大会 賽事預測選項（選項 5、6 對調，第 6 項為特殊優先選項）
export const YUBI_SUMO_CHOICES: readonly string[] = [
  '兎田ぺこら1勝',
  '兎田ぺこら2勝',
  '兎田ぺこら3勝',
  '兎田ぺこら冠軍',
  '兎田ぺこら初戰敗退',
  'PekoViVi決賽對決（優先選項）',
];

export type SchoolChoice = typeof VALID_SCHOOL_CHOICES[number];
export type JumpKingChoice = typeof JUMP_KING_CHOICES[number];
export type YubiSumoChoice = string;

/**
 * 標準化特別企劃選項名稱（相容輸入法選字、同音字或前綴編號）
 */
export function normalizeEventChoice(choice: string | null | undefined): string {
  if (!choice) return '';
  const trimmed = choice.trim();
  if (trimmed === '兎田ぺこら初戰敗隊') {
    return '兎田ぺこら初戰敗退';
  }
  // 移除如 "1. " 或 "1." 的前綴編號
  const stripped = trimmed.replace(/^[0-9]+[.\s、\s]*/, '');
  if (YUBI_SUMO_CHOICES.includes(stripped)) {
    return stripped;
  }
  return trimmed;
}

export const TRIATHLON_CONTESTANT_NAMES: readonly string[] = TRIATHLON_CONTESTANTS.map((c) => c.jp);

function resolveTriathlonContestantName(raw: string): string | null {
  const trimmed = raw.trim();
  const match = TRIATHLON_CONTESTANTS.find(
    (c) => c.jp === trimmed || c.en.toLowerCase() === trimmed.toLowerCase() || c.id === trimmed.toLowerCase()
  );
  return match ? match.jp : null;
}

/**
 * 解析三連單選擇（必須為 3 位不重複的合法參賽者，順序為 [1st, 2nd, 3rd]）
 */
export function parseTriathlonTrifecta(
  input: string | readonly string[] | null | undefined
): [string, string, string] | null {
  if (!input) return null;

  let rawParts: string[] = [];
  if (Array.isArray(input)) {
    rawParts = input.map((v) => String(v));
  } else if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          rawParts = parsed.map((v) => String(v));
        }
      } catch {
        return null;
      }
    } else {
      rawParts = trimmed.split(/\s*(?:\/|\||｜|>|→|,)\s*/);
    }
  }

  if (rawParts.length !== 3) return null;

  const resolved: string[] = [];
  for (const part of rawParts) {
    const jp = resolveTriathlonContestantName(part);
    if (!jp || resolved.includes(jp)) {
      return null;
    }
    resolved.push(jp);
  }

  return [resolved[0], resolved[1], resolved[2]];
}

/**
 * 格式化三連單選擇為資料庫儲存格式 ("1st / 2nd / 3rd")
 */
export function formatTriathlonTrifecta(picks: readonly [string, string, string]): string {
  return `${picks[0]} / ${picks[1]} / ${picks[2]}`;
}

export type TriathlonPayoutTier = 'EXACT_ALL' | 'ANY_ORDER_ALL' | 'FIRST_ONLY' | 'NONE';

export interface TriathlonPayoutResult {
  tier: TriathlonPayoutTier;
  amount: number;
  label: string;
}

/**
 * 依三連單階級規則計算單一玩家應領獎金（採最高符合階級單一發放、不重複疊加）
 * - 三名順序全中：15,000 $TEE
 * - 三名全中但順序錯誤：7,500 $TEE
 * - 第一名猜中且未達三名全中（含 ABX、AXB、AXY 等）：2,500 $TEE
 */
export function evaluateTriathlonPayout(
  predictionChoice: string | null | undefined,
  winningChoice: string | null | undefined
): TriathlonPayoutResult {
  const pred = parseTriathlonTrifecta(predictionChoice);
  const win = parseTriathlonTrifecta(winningChoice);
  if (!pred || !win) {
    return { tier: 'NONE', amount: 0, label: '未中獎' };
  }

  if (pred[0] === win[0] && pred[1] === win[1] && pred[2] === win[2]) {
    return {
      tier: 'EXACT_ALL',
      amount: TRIATHLON_PRIZE_TIERS.EXACT_ALL,
      label: '三名順序全中',
    };
  }

  const winSet = new Set<string>(win);
  if (winSet.has(pred[0]) && winSet.has(pred[1]) && winSet.has(pred[2])) {
    return {
      tier: 'ANY_ORDER_ALL',
      amount: TRIATHLON_PRIZE_TIERS.ANY_ORDER_ALL,
      label: '三名全中（順序不同）',
    };
  }

  if (pred[0] === win[0]) {
    return {
      tier: 'FIRST_ONLY',
      amount: TRIATHLON_PRIZE_TIERS.FIRST_ONLY,
      label: '猜中第一名',
    };
  }

  return { tier: 'NONE', amount: 0, label: '未中獎' };
}

// ── [ホロ年末CUP2026] 預測 規格與計分邏輯 ──
export type YearEndCupGroupKey = 'A' | 'B' | 'C' | 'overall';

export interface YearEndCupContestant {
  jp: string;
  en: string;
}

export const YEAR_END_CUP_GROUP_A_CONTESTANTS: readonly YearEndCupContestant[] = [
  { jp: '星街すいせい', en: 'Hoshimachi Suisei' },
  { jp: '白上フブキ', en: 'Shirakami Fubuki' },
  { jp: '大神ミオ', en: 'Ookami Mio' },
  { jp: '姫森ルーナ', en: 'Himemori Luna' },
  { jp: '雪花ラミィ', en: 'Yukihana Lamy' },
  { jp: '桃鈴ねね', en: 'Momosuzu Nene' },
  { jp: 'アーニャ・メルフィッサ', en: 'Anya Melfissa' },
  { jp: '一伊那尓栖', en: "Ninomae Ina'nis" },
  { jp: '一条莉々華', en: 'Ichijou Ririka' },
  { jp: '鈴鳴つづり', en: 'Suzuna Tsuzuri' },
] as const;

export const YEAR_END_CUP_GROUP_B_CONTESTANTS: readonly YearEndCupContestant[] = [
  { jp: '百鬼あやめ', en: 'Nakiri Ayame' },
  { jp: '兎田ぺこら', en: 'Usada Pekora' },
  { jp: '白銀ノエル', en: 'Shirogane Noel' },
  { jp: '森カリオペ', en: 'Mori Calliope' },
  { jp: 'ハコス・ベールズ', en: 'Hakos Baelz' },
  { jp: '古石ビジュー', en: 'Koseki Bijou' },
  { jp: '轟はじめ', en: 'Todoroki Hajime' },
  { jp: '響咲リオナ', en: 'Isaki Riona' },
  { jp: '水宮枢', en: 'Mizumiya Su' },
  { jp: '熱千めら', en: 'Achichi Mela' },
] as const;

export const YEAR_END_CUP_GROUP_C_CONTESTANTS: readonly YearEndCupContestant[] = [
  { jp: 'さくらみこ', en: 'Sakura Miko' },
  { jp: '夏色まつり', en: 'Natsuiro Matsuri' },
  { jp: '大空スバル', en: 'Oozora Subaru' },
  { jp: '猫又おかゆ', en: 'Nekomata Okayu' },
  { jp: '博衣こより', en: 'Hakui Koyori' },
  { jp: '風真いろは', en: 'Kazama Iroha' },
  { jp: 'IRyS', en: 'IRyS' },
  { jp: 'フワワ・アビスガード', en: 'Fuwawa Abyssgard' },
  { jp: '儒烏風亭らでん', en: 'Juufuutei Raden' },
  { jp: '綺々羅々ヴィヴィ', en: 'Kikirara Vivi' },
] as const;

export const YEAR_END_CUP_OVERALL_CONTESTANTS: readonly YearEndCupContestant[] = [
  ...YEAR_END_CUP_GROUP_A_CONTESTANTS,
  ...YEAR_END_CUP_GROUP_B_CONTESTANTS,
  ...YEAR_END_CUP_GROUP_C_CONTESTANTS,
] as const;

const YEAR_END_CUP_CONTESTANT_MAP = new Map<string, YearEndCupContestant>(
  YEAR_END_CUP_OVERALL_CONTESTANTS.map((c) => [c.jp, c])
);

export function formatYearEndCupContestantLabel(name: string): string {
  const item = YEAR_END_CUP_CONTESTANT_MAP.get(name);
  if (!item) return name;
  return item.jp === item.en ? item.jp : `${item.jp} (${item.en})`;
}

export const YEAR_END_CUP_GROUP_A: readonly string[] =
  YEAR_END_CUP_GROUP_A_CONTESTANTS.map((c) => c.jp);
export const YEAR_END_CUP_GROUP_B: readonly string[] =
  YEAR_END_CUP_GROUP_B_CONTESTANTS.map((c) => c.jp);
export const YEAR_END_CUP_GROUP_C: readonly string[] =
  YEAR_END_CUP_GROUP_C_CONTESTANTS.map((c) => c.jp);
export const YEAR_END_CUP_OVERALL: readonly string[] =
  YEAR_END_CUP_OVERALL_CONTESTANTS.map((c) => c.jp);

export interface YearEndCupGroupConfig {
  key: YearEndCupGroupKey;
  label: string;
  contestants: readonly string[];
  count: number;
}

export const YEAR_END_CUP_GROUPS: readonly YearEndCupGroupConfig[] = [
  { key: 'A', label: 'A組', contestants: YEAR_END_CUP_GROUP_A, count: YEAR_END_CUP_GROUP_A.length },
  { key: 'B', label: 'B組', contestants: YEAR_END_CUP_GROUP_B, count: YEAR_END_CUP_GROUP_B.length },
  { key: 'C', label: 'C組', contestants: YEAR_END_CUP_GROUP_C, count: YEAR_END_CUP_GROUP_C.length },
  { key: 'overall', label: '總預測', contestants: YEAR_END_CUP_OVERALL, count: YEAR_END_CUP_OVERALL.length },
] as const;

export type YearEndCupBetType =
  | 'place'
  | 'win'
  | 'wide'
  | 'quinella'
  | 'exacta'
  | 'trio'
  | 'trifecta';

export interface YearEndCupBetTypeConfig {
  id: YearEndCupBetType;
  label: string;
  description: string;
  pickLabels: readonly string[];
  groupPrize: number;
  overallPrize: number;
}

export const YEAR_END_CUP_BET_TYPES: readonly YearEndCupBetTypeConfig[] = [
  {
    id: 'place',
    label: '複勝（Place）',
    description: '選擇 1 位選手，只要進入該組前 3 名即是預測正確。',
    pickLabels: ['預測1'],
    groupPrize: 2000,
    overallPrize: 5000,
  },
  {
    id: 'win',
    label: '単勝（Win）',
    description: '選擇 1 位選手，該選手拿下該組第 1 名即是預測正確。',
    pickLabels: ['第一名'],
    groupPrize: 6000,
    overallPrize: 10000,
  },
  {
    id: 'wide',
    label: 'ワイド（Quinella Place）',
    description: '選擇 2 位選手，兩人皆進入該組前 3 名即是預測正確（順序不拘）。',
    pickLabels: ['預測1', '預測2'],
    groupPrize: 10000,
    overallPrize: 30000,
  },
  {
    id: 'quinella',
    label: '馬連（Quinella）',
    description: '選擇 2 位選手，兩人包辦該組前 2 名即是預測正確（順序不拘）。',
    pickLabels: ['預測1', '預測2'],
    groupPrize: 30000,
    overallPrize: 90000,
  },
  {
    id: 'exacta',
    label: '馬単（Exacta）',
    description: '選擇 2 位選手，依序命中該組第 1 名與第 2 名即是預測正確。',
    pickLabels: ['第一名', '第二名'],
    groupPrize: 60000,
    overallPrize: 200000,
  },
  {
    id: 'trio',
    label: '三連複（Trio）',
    description: '選擇 3 位選手，三人包辦該組前 3 名即是預測正確（順序不拘）。',
    pickLabels: ['預測1', '預測2', '預測3'],
    groupPrize: 90000,
    overallPrize: 500000,
  },
  {
    id: 'trifecta',
    label: '三連単（Trifecta）',
    description: '選擇 3 位選手，依序精準命中該組第 1、2、3 名即是預測正確。',
    pickLabels: ['第一名', '第二名', '第三名'],
    groupPrize: 540000,
    overallPrize: HOLO_YEAR_END_CUP_MAX_SINGLE_PRIZE,
  },
] as const;

export interface YearEndCupGroupPrediction {
  betType: YearEndCupBetType;
  picks: string[];
}

export type YearEndCupUserPredictions = Partial<Record<YearEndCupGroupKey, YearEndCupGroupPrediction>>;
export interface YearEndCupWinningResult {
  A: [string, string, string];
  B: [string, string, string];
  C: [string, string, string];
  overall: [string, string, string] | null;
}

export function getYearEndCupGroupConfig(groupKey: string): YearEndCupGroupConfig | undefined {
  return YEAR_END_CUP_GROUPS.find((g) => g.key === groupKey);
}

export function getYearEndCupBetTypeConfig(betType: string): YearEndCupBetTypeConfig | undefined {
  return YEAR_END_CUP_BET_TYPES.find((b) => b.id === betType);
}

/**
 * 取得指定組別與玩法的固定獎金
 */
export function getYearEndCupPrize(
  groupKey: YearEndCupGroupKey,
  betType: YearEndCupBetType
): number {
  const group = getYearEndCupGroupConfig(groupKey);
  const bet = getYearEndCupBetTypeConfig(betType);
  if (!group || !bet) return 0;
  return group.key === 'overall' ? bet.overallPrize : bet.groupPrize;
}

/**
 * 驗證單一組別的預測輸入（組別、玩法、人數、組內合法選手與不可重複）
 */
export function validateYearEndCupGroupPrediction(
  groupKey: string,
  betType: string,
  picks: unknown
):
  | { valid: true; groupKey: YearEndCupGroupKey; prediction: YearEndCupGroupPrediction }
  | { valid: false; error: string } {
  const group = getYearEndCupGroupConfig(groupKey);
  if (!group) {
    return { valid: false, error: '無效的預測組別。' };
  }
  const bet = getYearEndCupBetTypeConfig(betType);
  if (!bet) {
    return { valid: false, error: '請選擇有效的預測玩法。' };
  }
  if (!Array.isArray(picks) || picks.length !== bet.pickLabels.length) {
    return {
      valid: false,
      error: `【${group.label}】${bet.label}需選擇 ${bet.pickLabels.length} 位選手。`,
    };
  }

  const normalizedPicks = picks.map((p) => String(p).trim());
  const seen = new Set<string>();
  for (const p of normalizedPicks) {
    if (!p || !group.contestants.includes(p)) {
      return { valid: false, error: `【${group.label}】包含無效的選手選項。` };
    }
    if (seen.has(p)) {
      return { valid: false, error: `【${group.label}】不可重複選擇同一位選手。` };
    }
    seen.add(p);
  }

  return {
    valid: true,
    groupKey: group.key,
    prediction: {
      betType: bet.id,
      picks: normalizedPicks,
    },
  };
}

/**
 * 解析玩家在 [ホロ年末CUP2026] 預測 的各組預測 JSON
 */
export function parseYearEndCupUserPredictions(
  raw: string | null | undefined
): YearEndCupUserPredictions {
  if (!raw || typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: YearEndCupUserPredictions = {};
    for (const group of YEAR_END_CUP_GROUPS) {
      const entry = (parsed as Record<string, any>)[group.key];
      if (!entry || typeof entry !== 'object') continue;
      const checked = validateYearEndCupGroupPrediction(group.key, entry.betType, entry.picks);
      if (checked.valid) {
        result[group.key] = checked.prediction;
      }
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * 解析後台儲存之四組最終前三名結果 JSON
 */
export function parseYearEndCupWinningResult(
  raw: string | YearEndCupWinningResult | null | undefined
): YearEndCupWinningResult | null {
  if (!raw) return null;
  let obj: any = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;

  const result = {} as YearEndCupWinningResult;
  for (const group of YEAR_END_CUP_GROUPS) {
    const rawEntry = obj[group.key];
    if (group.key === 'overall') {
      if (rawEntry === null || rawEntry === undefined) {
        result.overall = null;
        continue;
      }
      if (
        Array.isArray(rawEntry) &&
        rawEntry.every((v: unknown) => !String(v ?? '').trim())
      ) {
        result.overall = null;
        continue;
      }
    }
    if (!Array.isArray(rawEntry) || rawEntry.length !== 3) return null;
    const picks = rawEntry.map((v: unknown) => String(v ?? '').trim());
    const seen = new Set<string>();
    for (const p of picks) {
      if (!p || !group.contestants.includes(p) || seen.has(p)) {
        return null;
      }
      seen.add(p);
    }
    result[group.key] = [picks[0], picks[1], picks[2]];
  }
  return result;
}

export interface YearEndCupGroupEvalResult {
  won: boolean;
  amount: number;
  betLabel: string;
}

/**
 * 評估單一組別是否中獎及應領金額
 */
export function evaluateYearEndCupGroupPayout(
  groupKey: YearEndCupGroupKey,
  pred: YearEndCupGroupPrediction | undefined,
  actualTop3: readonly [string, string, string] | null | undefined
): YearEndCupGroupEvalResult {
  if (!pred || !actualTop3) {
    return { won: false, amount: 0, betLabel: '' };
  }
  const bet = getYearEndCupBetTypeConfig(pred.betType);
  if (!bet) {
    return { won: false, amount: 0, betLabel: '' };
  }
  const validated = validateYearEndCupGroupPrediction(groupKey, pred.betType, pred.picks);
  if (!validated.valid) {
    return { won: false, amount: 0, betLabel: bet.label };
  }

  const [w0, w1, w2] = actualTop3;
  const top2Set = new Set([w0, w1]);
  const top3Set = new Set([w0, w1, w2]);
  const picks = validated.prediction.picks;

  let won = false;
  switch (pred.betType) {
    case 'place':
      won = top3Set.has(picks[0]);
      break;
    case 'win':
      won = picks[0] === w0;
      break;
    case 'wide':
      won = top3Set.has(picks[0]) && top3Set.has(picks[1]);
      break;
    case 'quinella':
      won = top2Set.has(picks[0]) && top2Set.has(picks[1]);
      break;
    case 'exacta':
      won = picks[0] === w0 && picks[1] === w1;
      break;
    case 'trio':
      won = top3Set.has(picks[0]) && top3Set.has(picks[1]) && top3Set.has(picks[2]);
      break;
    case 'trifecta':
      won = picks[0] === w0 && picks[1] === w1 && picks[2] === w2;
      break;
  }

  return {
    won,
    amount: won ? getYearEndCupPrize(groupKey, pred.betType) : 0,
    betLabel: bet.label,
  };
}

export interface YearEndCupTotalEvalResult {
  totalAmount: number;
  wonGroupCount: number;
  groups: Record<YearEndCupGroupKey, YearEndCupGroupEvalResult>;
}

/**
 * 解析並驗證「總預測」前三名結果陣列或 JSON 字串
 */
export function parseYearEndCupOverallTop3(raw: unknown): [string, string, string] | null {
  if (!raw) return null;
  let arr: unknown = raw;
  if (typeof raw === 'string') {
    try {
      arr = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(arr) || arr.length !== 3) return null;
  const picks = arr.map((v: unknown) => String(v ?? '').trim());
  const seen = new Set<string>();
  for (const p of picks) {
    if (!p || !YEAR_END_CUP_OVERALL.includes(p) || seen.has(p)) {
      return null;
    }
    seen.add(p);
  }
  return [picks[0], picks[1], picks[2]];
}

export interface YearEndCupWinningOptionStat {
  groupKey: YearEndCupGroupKey;
  groupLabel: string;
  betType: YearEndCupBetType;
  betLabel: string;
  count: number;
  unitPrize: number;
  subtotal: number;
}

/**
 * 統計各組各玩法猜中人數與小計（僅回傳有猜中的項目）
 */
export function computeYearEndCupWinningBreakdown(
  predictionRaws: readonly string[],
  groupTop3: Partial<Record<YearEndCupGroupKey, readonly [string, string, string] | null | undefined>>
): YearEndCupWinningOptionStat[] {
  const counts: Record<YearEndCupGroupKey, Map<YearEndCupBetType, number>> = {
    A: new Map(),
    B: new Map(),
    C: new Map(),
    overall: new Map(),
  };

  for (const raw of predictionRaws) {
    const preds = parseYearEndCupUserPredictions(raw);
    for (const group of YEAR_END_CUP_GROUPS) {
      const gk = group.key;
      const top3 = groupTop3[gk];
      const pred = preds[gk];
      if (!top3 || !pred) continue;
      const evalRes = evaluateYearEndCupGroupPayout(gk, pred, top3);
      if (evalRes.won) {
        counts[gk].set(pred.betType, (counts[gk].get(pred.betType) || 0) + 1);
      }
    }
  }

  const rows: YearEndCupWinningOptionStat[] = [];
  for (const group of YEAR_END_CUP_GROUPS) {
    const gk = group.key;
    for (const bt of YEAR_END_CUP_BET_TYPES) {
      const count = counts[gk].get(bt.id) || 0;
      if (count > 0) {
        const unitPrize = getYearEndCupPrize(gk, bt.id);
        rows.push({
          groupKey: gk,
          groupLabel: group.label,
          betType: bt.id,
          betLabel: bt.label,
          count,
          unitPrize,
          subtotal: count * unitPrize,
        });
      }
    }
  }

  return rows;
}

/**
 * 評估玩家四組獨立對獎與累計總獎金
 */
export function evaluateYearEndCupTotalPayout(
  predictionRaw: string | null | undefined,
  winningRaw: string | null | undefined
): YearEndCupTotalEvalResult {
  const preds = parseYearEndCupUserPredictions(predictionRaw);
  const wins = parseYearEndCupWinningResult(winningRaw);

  const groups = {} as Record<YearEndCupGroupKey, YearEndCupGroupEvalResult>;
  let totalAmount = 0;
  let wonGroupCount = 0;

  for (const group of YEAR_END_CUP_GROUPS) {
    const evalRes = evaluateYearEndCupGroupPayout(
      group.key,
      preds[group.key],
      wins ? wins[group.key] : undefined
    );
    groups[group.key] = evalRes;
    if (evalRes.won) {
      wonGroupCount += 1;
      totalAmount += evalRes.amount;
    }
  }

  return { totalAmount, wonGroupCount, groups };
}

/**
 * 格式化玩家各組預測為精簡可讀字串（供後台明細與獎勵紀錄使用）
 */
export function formatYearEndCupChoiceSummary(predictionRaw: string | null | undefined): string {
  const preds = parseYearEndCupUserPredictions(predictionRaw);
  const parts: string[] = [];
  for (const group of YEAR_END_CUP_GROUPS) {
    const p = preds[group.key];
    if (!p) continue;
    const bet = getYearEndCupBetTypeConfig(p.betType);
    const shortLabel = bet ? bet.label.split('（')[0] : p.betType;
    parts.push(`${group.label}[${shortLabel}: ${p.picks.join(' / ')}]`);
  }
  return parts.length > 0 ? parts.join(' | ') : '尚未鎖定有效預測';
}

/**
 * 格式化四組最終結果為精簡可讀字串
 */
export function formatYearEndCupWinningSummary(winningRaw: string | null | undefined): string {
  const wins = parseYearEndCupWinningResult(winningRaw);
  if (!wins) return '';
  return YEAR_END_CUP_GROUPS.map((g) => {
    const top3 = wins[g.key];
    return `${g.label}: ${top3 ? top3.join(' / ') : YEAR_END_CUP_OVERALL_VACANT_LABEL}`;
  }).join(' | ');
}

/**
 * 依猜中項目數取得 ホロ新春ゲーム祭2027 對應固定獎金
 */
export function getNewYearGameFestPrize(hitCount: number): number {
  if (!Number.isInteger(hitCount) || hitCount < 0 || hitCount >= NEW_YEAR_GAME_FEST_PRIZE_TABLE.length) {
    return 0;
  }
  return NEW_YEAR_GAME_FEST_PRIZE_TABLE[hitCount];
}

/**
 * 解析並嚴格驗證 ホロ新春ゲーム祭2027 的 9 項季節預測／結果（必須全部 9 項皆為 春／夏／秋／冬）
 */
export function parseNewYearGameFestSelections(raw: unknown): NewYearGameFestPredictions | null {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      obj = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;

  const record = obj as Record<string, unknown>;
  const result = {} as NewYearGameFestPredictions;
  for (const item of NEW_YEAR_GAME_FEST_ITEMS) {
    const value = record[item.key];
    if (
      typeof value !== 'string' ||
      !(NEW_YEAR_GAME_FEST_CHOICES as readonly string[]).includes(value)
    ) {
      return null;
    }
    result[item.key] = value as NewYearGameFestChoice;
  }
  return result;
}

/**
 * 評估 ホロ新春ゲーム祭2027 單一玩家的猜中項目數、各項目結果與對應獎金
 */
export function evaluateNewYearGameFestPayout(
  predictionRaw: unknown,
  winningRaw: unknown
): NewYearGameFestEvalResult {
  const emptyResults = {} as Record<NewYearGameFestItemKey, boolean>;
  for (const item of NEW_YEAR_GAME_FEST_ITEMS) {
    emptyResults[item.key] = false;
  }

  const pred = parseNewYearGameFestSelections(predictionRaw);
  const win = parseNewYearGameFestSelections(winningRaw);
  if (!pred || !win) {
    return { hitCount: 0, amount: 0, itemResults: emptyResults };
  }

  let hitCount = 0;
  for (const item of NEW_YEAR_GAME_FEST_ITEMS) {
    const matched = pred[item.key] === win[item.key];
    emptyResults[item.key] = matched;
    if (matched) hitCount += 1;
  }

  return {
    hitCount,
    amount: getNewYearGameFestPrize(hitCount),
    itemResults: emptyResults,
  };
}

/**
 * 計算 ホロ新春ゲーム祭2027 各猜中項目數（1～9 項）的中獎人數與金額小計（僅回傳人數 > 0 的項目）
 */
export function computeNewYearGameFestBreakdown(
  predictionRaws: readonly string[],
  winningRaw: unknown
): NewYearGameFestTierStat[] {
  const win = parseNewYearGameFestSelections(winningRaw);
  if (!win) return [];

  const tierCounts = new Array<number>(NEW_YEAR_GAME_FEST_ITEMS.length + 1).fill(0);
  for (const raw of predictionRaws) {
    const evalRes = evaluateNewYearGameFestPayout(raw, win);
    if (evalRes.hitCount >= 1 && evalRes.hitCount <= NEW_YEAR_GAME_FEST_ITEMS.length) {
      tierCounts[evalRes.hitCount] += 1;
    }
  }

  const rows: NewYearGameFestTierStat[] = [];
  for (let hitCount = 1; hitCount <= NEW_YEAR_GAME_FEST_ITEMS.length; hitCount++) {
    const count = tierCounts[hitCount];
    if (count > 0) {
      const unitPrize = getNewYearGameFestPrize(hitCount);
      rows.push({
        hitCount,
        count,
        unitPrize,
        subtotal: count * unitPrize,
      });
    }
  }
  return rows;
}

/**
 * 格式化 ホロ新春ゲーム祭2027 的 9 項預測或結果為可讀精簡摘要
 */
export function formatNewYearGameFestSummary(raw: unknown): string {
  const parsed = parseNewYearGameFestSelections(raw);
  if (!parsed) {
    return typeof raw === 'string' ? raw : '';
  }
  return NEW_YEAR_GAME_FEST_ITEMS.map((item) =>
    item.key === 'champion'
      ? `${item.shortLabel}:${parsed[item.key]}`
      : `${item.shortLabel}${parsed[item.key]}`
  ).join(' ');
}

/**
 * 取得指定特別企劃的合法選項清單
 */
export function getValidChoicesForEvent(
  eventId: string = HOLO_NEW_YEAR_GAME_FEST_EVENT_ID
): readonly string[] {
  if (eventId === HOLO_NEW_YEAR_GAME_FEST_EVENT_ID) {
    return NEW_YEAR_GAME_FEST_CHOICES;
  }
  if (eventId === HOLO_YEAR_END_CUP_EVENT_ID) {
    return YEAR_END_CUP_GROUPS.map((g) => g.label);
  }
  if (eventId === HOLO_TRIATHLON_EVENT_ID) {
    return TRIATHLON_CONTESTANT_NAMES;
  }
  if (eventId === YUBI_SUMO_EVENT_ID) {
    return YUBI_SUMO_CHOICES;
  }
  if (eventId === HOLO_KOUSHIEN_EVENT_ID) {
    return VALID_SCHOOL_CHOICES;
  }
  return JUMP_KING_CHOICES;
}

/**
 * 計算特別企劃（JUMP KING / ゆび相撲大会）動態獎金池
 * 基礎獎金 5000，每超過 10 人增加 5000
 * (1~10人: 5000 / 11~20人: 10000 / 21~30人: 15000 ...)
 */
export function calculateDynamicEventPool(participantCount: number): number {
  if (participantCount <= 10) {
    return 5000;
  }
  return 5000 + Math.floor((participantCount - 1) / 10) * 5000;
}

// 保持向下相容
export const calculateJumpKingPool = calculateDynamicEventPool;

/**
 * 計算單一獲獎者均分獎金（取至十位數，無條件捨去）
 */
export function calculatePrizePerWinner(totalPool: number, winnerCount: number): number {
  if (winnerCount <= 0) return 0;
  const rawShare = totalPool / winnerCount;
  return Math.floor(rawShare / 10) * 10;
}

export interface PredictionLockStatus {
  isLocked: boolean;
  message: string;
}

/**
 * 檢查特別企劃是否已經截止鎖定
 * 依使用者最新需求：取消時間自動鎖定，改由後台管理員手動開關控制。
 *
 * @param manualLocked 後台資料庫中記錄之手動鎖定狀態
 * @param allowTestUnlock 是否允許測試解除鎖定（僅限非生產環境帶入 test_unlock 時生效）
 */
export function isEventPredictionLocked(
  manualLocked: boolean = false,
  allowTestUnlock: boolean = false
): PredictionLockStatus {
  // 開發環境除錯測試解鎖支援（生產環境強制失效）
  if (process.env.NODE_ENV !== 'production' && allowTestUnlock) {
    return {
      isLocked: false,
      message: '【測試模式】目前已手動解除鎖定。',
    };
  }

  // 依後台手動鎖定狀態判定
  if (manualLocked) {
    return {
      isLocked: true,
      message: '🔒 本企劃預測已截止',
    };
  }

  return {
    isLocked: false,
    message: '🟢 企劃預測開放中（尚未截止，可自由選擇與變更）',
  };
}
