import { cryptoRandomFloat } from "./security.mts";

export interface BigNumJSON {
  m: number;
  e: number;
}

export class BigNum {
  m: number;
  e: number;

  constructor(m: number | BigNum | BigNumJSON = 0, e = 0) {
    if (m instanceof BigNum) {
      this.m = m.m;
      this.e = m.e;
      return;
    }
    if (typeof m === "object" && m !== null && "m" in m && "e" in m) {
      this.m = Number(m.m) || 0;
      this.e = Math.floor(Number(m.e) || 0);
      this.normalize();
      return;
    }
    this.m = Number(m) || 0;
    this.e = Math.floor(Number(e) || 0);
    this.normalize();
  }

  static zero(): BigNum {
    return new BigNum(0, 0);
  }

  static from(v: number | BigNum | BigNumJSON): BigNum {
    return new BigNum(v);
  }

  static pow(base: number, exp: number): BigNum {
    if (exp === 0) return new BigNum(1, 0);
    if (base === 0) return new BigNum(0, 0);
    const totalLog10 = exp * Math.log10(Math.abs(base));
    const e = Math.floor(totalLog10);
    let m = Math.pow(10, totalLog10 - e);
    if (base < 0 && Math.abs(exp % 2) === 1) m = -m;
    return new BigNum(m, e);
  }

  normalize(): this {
    if (!Number.isFinite(this.m) || !Number.isFinite(this.e) || this.m === 0) {
      this.m = 0;
      this.e = 0;
      return this;
    }
    const sign = this.m < 0 ? -1 : 1;
    const absM = Math.abs(this.m);
    const shift = Math.floor(Math.log10(absM));
    if (shift !== 0) {
      this.m = sign * (absM / Math.pow(10, shift));
      this.e += shift;
    }
    if (Math.abs(this.m) >= 10) {
      this.m /= 10;
      this.e += 1;
    } else if (Math.abs(this.m) < 1 && this.m !== 0) {
      this.m *= 10;
      this.e -= 1;
    }
    this.e = Math.floor(this.e);
    return this;
  }

  clone(): BigNum {
    return new BigNum(this.m, this.e);
  }

  cmp(other: BigNum | number | BigNumJSON): number {
    const b = BigNum.from(other);
    if (this.m === 0 && b.m === 0) return 0;
    if (this.m === 0) return b.m > 0 ? -1 : 1;
    if (b.m === 0) return this.m > 0 ? 1 : -1;
    if (this.m > 0 && b.m < 0) return 1;
    if (this.m < 0 && b.m > 0) return -1;
    const sign = this.m > 0 ? 1 : -1;
    if (this.e !== b.e) return (this.e > b.e ? 1 : -1) * sign;
    if (Math.abs(this.m - b.m) < 1e-12) return 0;
    return (this.m > b.m ? 1 : -1) * sign;
  }

  gte(o: BigNum | number): boolean {
    return this.cmp(o) >= 0;
  }
  gt(o: BigNum | number): boolean {
    return this.cmp(o) > 0;
  }
  lt(o: BigNum | number): boolean {
    return this.cmp(o) < 0;
  }

  add(other: BigNum | number): BigNum {
    const b = BigNum.from(other);
    if (this.m === 0) return b;
    if (b.m === 0) return this.clone();
    const diff = this.e - b.e;
    if (diff > 15) return this.clone();
    if (diff < -15) return b;
    if (diff >= 0) return new BigNum(this.m + b.m * Math.pow(10, -diff), this.e);
    return new BigNum(b.m + this.m * Math.pow(10, diff), b.e);
  }

  subFloor(other: BigNum | number): BigNum {
    const b = BigNum.from(other);
    const res = this.add(new BigNum(-b.m, b.e));
    return res.m < 0 ? BigNum.zero() : res;
  }

  mul(other: BigNum | number): BigNum {
    const b = BigNum.from(other);
    if (this.m === 0 || b.m === 0) return BigNum.zero();
    return new BigNum(this.m * b.m, this.e + b.e);
  }

  div(other: BigNum | number): BigNum {
    const b = BigNum.from(other);
    if (b.m === 0 || this.m === 0) return BigNum.zero();
    return new BigNum(this.m / b.m, this.e - b.e);
  }

  ratio(other: BigNum | number): number {
    const b = BigNum.from(other);
    if (b.m === 0 || this.m === 0) return 0;
    const diff = this.e - b.e;
    if (diff > 300) return Infinity;
    if (diff < -300) return 0;
    return (this.m / b.m) * Math.pow(10, diff);
  }

  toJSON(): BigNumJSON {
    return { m: Number(this.m.toPrecision(10)), e: this.e };
  }
}

export const MONTHS_PER_REAL_SEC = 1;
export const EPOCH_YEARS = 80;
export const MAX_OFFLINE_SEC = 7 * 24 * 3600;
export const BREATH_COOLDOWN_MS = 4000;

const STAGES = ["Sơ kỳ", "Trung kỳ", "Hậu kỳ", "Viên mãn"] as const;
const MAJOR_REALMS: Array<{ name: string; tier: TierId; lifespan: number | null } | null> = [
  null,
  { name: "Trúc Cơ", tier: "mortal", lifespan: 300 },
  { name: "Kết Đan", tier: "mortal", lifespan: 600 },
  { name: "Nguyên Anh", tier: "mortal", lifespan: 1200 },
  { name: "Hóa Thần", tier: "mortal", lifespan: 3000 },
  { name: "Luyện Hư", tier: "spirit", lifespan: 10000 },
  { name: "Hợp Thể", tier: "spirit", lifespan: 30000 },
  { name: "Đại Thừa", tier: "spirit", lifespan: 80000 },
  { name: "Độ Kiếp", tier: "spirit", lifespan: 200000 },
  { name: "Chân Tiên", tier: "immortal", lifespan: null },
  { name: "Huyền Tiên", tier: "immortal", lifespan: null },
  { name: "Kim Tiên", tier: "immortal", lifespan: null },
  { name: "Thái Ất Ngọc Tiên", tier: "immortal", lifespan: null },
  { name: "Đại La", tier: "immortal", lifespan: null },
  { name: "Chuẩn Thánh", tier: "immortal", lifespan: null },
  { name: "Thánh Nhân", tier: "immortal", lifespan: null },
  { name: "Hỗn Nguyên", tier: "immortal", lifespan: null },
  { name: "Đạo Tổ", tier: "immortal", lifespan: null },
];

export type TierId = "mortal" | "spirit" | "immortal" | "chaos";

const TIER_NAMES: Record<TierId, { name: string; qiName: string; currency: string }> = {
  mortal: { name: "Nhân Giới", qiName: "Linh Khí", currency: "Linh Thạch" },
  spirit: { name: "Linh Giới", qiName: "Chân Nguyên", currency: "Linh Tinh" },
  immortal: { name: "Tiên Giới", qiName: "Tiên Khí", currency: "Tiên Ngọc" },
  chaos: { name: "Hồng Mông", qiName: "Hồng Mông Tử Khí", currency: "Hồng Mông Khí" },
};

const POWER_ANCHORS: Array<[number, number]> = [
  [0, 1.0],
  [6, 1.15],
  [8, 1.6],
  [13, 2.3],
  [17, 3.2],
  [21, 4.6],
  [29, 9.5],
  [37, 14.5],
  [45, 34.0],
  [61, 56.0],
  [65, 92.0],
  [81, 260.0],
  [95, 310.0],
];

export const STANCES = [
  { id: "stealth", name: "Quy Tức Ẩn Mình", qiMult: 0.85, stealthMult: 2.2, exposurePerYear: 0, breakBonus: 0.05 },
  { id: "balanced", name: "Bình Tâm Đả Tọa", qiMult: 1.0, stealthMult: 1.0, exposurePerYear: 0, breakBonus: 0 },
  { id: "surge", name: "Thôn Thiên Tụ Linh", qiMult: 1.6, stealthMult: 0, exposurePerYear: 4.0, breakBonus: -0.04 },
] as const;

export const FOCUS_PRESETS = [
  { id: "focus_15", minutes: 15, label: "15 phút · Tiểu Định", qiPctReward: 0.25, essenceYears: 5 },
  { id: "focus_25", minutes: 25, label: "25 phút · Tĩnh Tâm", qiPctReward: 0.45, essenceYears: 10 },
  { id: "focus_45", minutes: 45, label: "45 phút · Đại Định", qiPctReward: 0.85, essenceYears: 20 },
] as const;

export const SANCTUARIES = [
  { id: "hut", name: "Túp Lều Chân Núi", minS: 0, cost: 0, qiMult: 1.0, stealthPerYear: 1.5 },
  { id: "cave", name: "Thâm Sơn Cổ Động", minS: 6, cost: 120, qiMult: 1.45, stealthPerYear: 2.3 },
  { id: "valley", name: "U Cốc Linh Tuyền", minS: 13, cost: 480, qiMult: 2.1, stealthPerYear: 3.1 },
  { id: "hidden_grove", name: "Tĩnh Tâm Trúc Lâm", minS: 21, cost: 1800, qiMult: 3.0, stealthPerYear: 4.1 },
  { id: "spirit_peak", name: "Vân Đỉnh Linh Sơn", minS: 29, cost: 6500, qiMult: 4.4, stealthPerYear: 5.0 },
  { id: "secret_grotto", name: "Thất Tinh Ẩn Phủ", minS: 37, cost: 24000, qiMult: 6.5, stealthPerYear: 6.2 },
  { id: "immortal_isle", name: "Phù Không Tiên Đảo", minS: 45, cost: 90000, qiMult: 10.0, stealthPerYear: 7.5 },
  { id: "void_pavilion", name: "Thái Sơ Tĩnh Điện", minS: 61, cost: 350000, qiMult: 16.0, stealthPerYear: 9.0 },
  { id: "chaos_sea", name: "Hồng Mông Tinh Hải", minS: 81, cost: 1200000, qiMult: 28.0, stealthPerYear: 12.0 },
] as const;

export const MIND_ARTS = [
  { id: "quy_tuc", name: "Quy Tức Tĩnh Tâm Quyết", minS: 0, cost: 0, qiMult: 1.0, breakBonus: 0.02 },
  { id: "kho_moc", name: "Khô Mộc Trường Sinh Công", minS: 8, cost: 180, qiMult: 1.38, breakBonus: 0.05 },
  { id: "an_thien", name: "Ẩn Thiên Dưỡng Khí Lục", minS: 17, cost: 950, qiMult: 1.95, breakBonus: 0.08 },
  { id: "thai_hu", name: "Thái Hư Quy Nguyên Điển", minS: 29, cost: 5200, qiMult: 2.9, breakBonus: 0.1 },
  { id: "bat_dong", name: "Bất Động Tiên Tâm Kinh", minS: 45, cost: 42000, qiMult: 4.6, breakBonus: 0.12 },
  { id: "hon_nguyen", name: "Hỗn Nguyên Vô Lượng Thư", minS: 65, cost: 280000, qiMult: 7.5, breakBonus: 0.14 },
  { id: "hong_mong_kinh", name: "Hồng Mông Vô Tướng Kinh", minS: 81, cost: 1500000, qiMult: 12.5, breakBonus: 0.16 },
] as const;

export const PROVISIONS = [
  { id: "stealth_talisman", baseCost: 45 },
  { id: "break_pill", baseCost: 85 },
  { id: "lifespan_pill", baseCost: 110 },
  { id: "substitute_puppet", baseCost: 220 },
] as const;

const MEMORY_UNLOCKS = [
  { id: "mem_1", minS: 0 },
  { id: "mem_2", minS: 13 },
  { id: "mem_3", minS: 21 },
  { id: "mem_4", minS: 29 },
  { id: "mem_5", minS: 41 },
  { id: "mem_6", minS: 45 },
  { id: "mem_7", minS: 65 },
  { id: "mem_8", minS: 81 },
];

const SERVER_WORLD_LOGS: Record<TierId, string[]> = {
  mortal: [
    "Ngoài sơn cốc, gió chiều thổi qua tán tùng cổ. Ngươi vẫn đóng cửa động, thở đều đặn.",
    "Một vị thiên kiêu trẻ tuổi ngang qua chân núi đầy kiêu hãnh. Mấy chục năm sau nghe tin đã rút lui ẩn cư.",
    "Mưa đêm rả rích suốt ba tháng liền. Linh khí trong không khí sạch sẽ hơn thường ngày.",
    "Một đàn hạc trắng bay ngang qua thung lũng rồi biến mất vào biển mây thanh tịnh.",
  ],
  spirit: [
    "Linh triều trăm năm mới có một lần tràn qua tầng mây, thấm nhẹ vào kinh mạch.",
    "Đỉnh núi vô danh nơi ngươi ẩn cư vẫn phủ đầy mây trắng thanh bình giữa vạn dặm Linh Giới.",
    "Một luồng thần thức Đại Thừa lướt ngang rồi rời đi, hoàn toàn bỏ qua động phủ tĩnh lặng của ngươi.",
  ],
  immortal: [
    "Biển mây vàng dưới chân dâng lên rồi hạ xuống suốt ngàn năm, vạn vật hóa thành nhịp thở thong dong.",
    "Ngoài rìa Tiên Giới, ngươi lặng lẽ pha một ấm linh trà cùng ánh ngọc của Mặc Ngọc.",
  ],
  chaos: [
    "Một phương đại thiên thế giới sinh ra rồi tàn lụi ở rìa tinh vân. Hơi thở của ngươi vừa tròn một chu thiên.",
    "Hồng Mông tử khí tụ tán vô định. Giữa hư không vĩnh hằng chỉ còn đạo tâm bất động.",
  ],
};

// Lightweight server-side encounter outcome table matched to client data.js IDs
const ENCOUNTER_TIERS: Record<TierId, string[]> = {
  mortal: ["ruin_rumor", "wandering_merchant", "spirit_rain", "mountain_herb", "old_scholar", "crane_visit"],
  spirit: ["ancient_stele", "spirit_auction", "cloud_tea", "jade_spring", "star_meteor"],
  immortal: ["cosmic_echo", "immortal_peach", "cloud_tribulation", "immortal_old_turtle"],
  chaos: ["chaos_new_world", "chaos_primordial_lotus", "chaos_time_ripple", "chaos_jade_resonance"],
};

const BLOCKED_NAME_WORDS = ["dm", "dcm", "vl", "vcl", "cc", "cặc", "lồn", "địt", "đụ", "chó", "ngu"];

export function sanitizeDaoName(input: unknown): string {
  const clean = String(input ?? "")
    .replace(/[\u0000-\u001F\u007F<>{}[\]]/g, "")
    .trim()
    .slice(0, 24);
  if (!clean) return "Thanh Phong";
  const lower = clean.toLowerCase();
  for (const w of BLOCKED_NAME_WORDS) {
    if (new RegExp(`(^|\\s)${w}(\\s|$)`, "i").test(lower)) return "Thanh Phong";
  }
  return clean;
}

export function getExpectedPower(s: number): number {
  const step = Math.max(0, Math.floor(s));
  if (step <= POWER_ANCHORS[0][0]) return POWER_ANCHORS[0][1];
  const last = POWER_ANCHORS[POWER_ANCHORS.length - 1];
  if (step >= last[0]) return last[1];
  for (let i = 0; i < POWER_ANCHORS.length - 1; i++) {
    const [s0, p0] = POWER_ANCHORS[i];
    const [s1, p1] = POWER_ANCHORS[i + 1];
    if (step >= s0 && step <= s1) {
      return p0 * Math.pow(p1 / p0, (step - s0) / (s1 - s0));
    }
  }
  return 1;
}

export function getTargetStageSeconds(s: number): number {
  const step = Math.max(0, Math.floor(s));
  if (step < 13) return 36 + step * 4.5;
  if (step < 29) return 95 + (step - 13) * 5.6;
  if (step < 45) return 190 + (step - 29) * 3.5;
  return 250 + Math.log1p(step - 45) * 32;
}

export function getEconomyScale(s: number): number {
  const step = Math.max(0, Math.floor(s));
  return Math.pow(1.072, Math.min(step, 85)) * (1 + Math.max(0, step - 85) * 0.05);
}

export function getReincarnationFruits(s: number): number {
  const step = Math.max(0, Math.floor(s));
  if (step < 13) return 0;
  return Math.max(1, Math.floor((step - 9) / 4));
}

export function getRealmInfo(s: number) {
  const step = Math.max(0, Math.floor(s));
  const requiredQi = BigNum.pow(1.55, step).mul(30);
  if (step < 13) {
    const floor = step + 1;
    const tier = TIER_NAMES.mortal;
    return {
      s: step,
      tierId: "mortal" as TierId,
      tierName: tier.name,
      tier,
      majorName: "Luyện Khí",
      fullName: `Luyện Khí Tầng ${floor}`,
      lifespan: 100 + Math.floor((floor / 13) * 50),
      isImmortalLifespan: false,
      requiredQi,
      isMajorBreakthrough: step === 12,
      isAscension: false,
      baseBreakChance: step === 12 ? 0.68 : 0.92,
    };
  }
  const m = Math.floor((step - 13) / 4) + 1;
  const k = (step - 13) % 4;
  const stageName = STAGES[k];
  let majorName: string;
  let tierId: TierId;
  let lifespan: number | null;
  if (m < MAJOR_REALMS.length && MAJOR_REALMS[m]) {
    majorName = MAJOR_REALMS[m]!.name;
    tierId = MAJOR_REALMS[m]!.tier;
    lifespan = MAJOR_REALMS[m]!.lifespan;
  } else {
    majorName = `Hồng Mông cảnh thứ ${m - 17}`;
    tierId = "chaos";
    lifespan = null;
  }
  const tier = TIER_NAMES[tierId];
  const isMajorBreakthrough = k === 3;
  const isAscension = isMajorBreakthrough && (m === 4 || m === 8 || m === 17);
  const baseBreakChance = isAscension ? 0.56 : isMajorBreakthrough ? 0.66 : 0.88;
  return {
    s: step,
    tierId,
    tierName: tier.name,
    tier,
    majorName,
    fullName: `${majorName} · ${stageName}`,
    lifespan,
    isImmortalLifespan: lifespan === null,
    requiredQi,
    isMajorBreakthrough,
    isAscension,
    baseBreakChance,
  };
}

export function getNaturalBaseQiPerSec(s: number): BigNum {
  const step = Math.max(0, Math.floor(s));
  const req = BigNum.pow(1.55, step).mul(30);
  return req.div(getTargetStageSeconds(step) * getExpectedPower(step));
}

export type SpiritMood = "calm" | "focus" | "rain" | "warm" | "celebrate";
export type HeartTrialVerdict = "steady" | "neutral" | "shaken";

export interface DailyOmen {
  id: string;
  name: string;
  date: string;
  desc: string;
  qiMult: number;
  essenceMult: number;
  breakBonus: number;
}

export interface LifeChronicle {
  life: number;
  peakRealm: string;
  age: number;
  daoFruitsEarned: number;
  poem: string;
}

export interface ServerGameState {
  version: number;
  initialized: boolean;
  name: string;
  gender: "male" | "female";
  s: number;
  highestS: number;
  qi: BigNumJSON;
  essence: number;
  age: number;
  bonusLifespan: number;
  exposure: number;
  stance: "stealth" | "balanced" | "surge";
  sanctuaryId: string;
  ownedSanctuaries: string[];
  mindArtId: string;
  ownedMindArts: string[];
  hasBreakPill: boolean;
  puppets: number;
  epochProgress: number;
  epochPills: number;
  epochsSurvived: number;
  autoBreakMinor: boolean;
  reincarnations: number;
  daoFruits: number;
  nextWorldLogAge: number;
  nextEncounterAge: number;
  nextExposureCheckAge: number;
  pendingEncounterId: string | null;
  pendingDynamicEncounter: null | {
    id: string;
    title: string;
    desc: string;
    choices: Array<{ label: string; tag: string; tone: "safe" | "balanced" | "risky" }>;
  };
  unlockedMemories: string[];
  daoHistory: Array<{ id: number; year: number; life: number; title: string; detail: string }>;
  lifeChronicles: LifeChronicle[];
  createdWorlds: Array<{ name: string; year: number; mythos: string }>;
  logs: Array<{ id: number; year: number; text: string; type: string }>;
  chatHistory: Array<{ id: number; role: "user" | "assistant"; text: string; source: string; year: number; mood?: SpiritMood }>;
  lastBubbleText: string;
  spiritMood: SpiritMood;
  heartTrialBonus: number;
  heartTrialDoneStep: number;
  dailyOmen: DailyOmen | null;
  focusSession: null | {
    presetId: string;
    label: string;
    goal: string;
    durationSec: number;
    elapsedSec: number;
    qiPctReward: number;
    essenceYears: number;
  };
  focusCompletedCount: number;
  uiPrefs: { theme: "dark" | "light"; fontScale: "normal" | "large" };
  tone: "friendly" | "classic";
}

export function createInitialServerState(): ServerGameState {
  return {
    version: 2,
    initialized: false,
    name: "Thanh Phong",
    gender: "male",
    s: 0,
    highestS: 0,
    qi: { m: 0, e: 0 },
    essence: 45,
    age: 18,
    bonusLifespan: 0,
    exposure: 6,
    stance: "balanced",
    sanctuaryId: "hut",
    ownedSanctuaries: ["hut"],
    mindArtId: "quy_tuc",
    ownedMindArts: ["quy_tuc"],
    hasBreakPill: false,
    puppets: 1,
    epochProgress: 0,
    epochPills: 0,
    epochsSurvived: 0,
    autoBreakMinor: false,
    reincarnations: 0,
    daoFruits: 0,
    nextWorldLogAge: 19.5,
    nextEncounterAge: 22,
    nextExposureCheckAge: 24,
    pendingEncounterId: null,
    pendingDynamicEncounter: null,
    unlockedMemories: ["mem_1"],
    daoHistory: [],
    lifeChronicles: [],
    createdWorlds: [],
    logs: [],
    chatHistory: [],
    lastBubbleText: "Ngồi yên, thở đều. Trời đất rộng lớn, tâm tĩnh mới là đường xa.",
    spiritMood: "calm",
    heartTrialBonus: 0,
    heartTrialDoneStep: -1,
    dailyOmen: null,
    focusSession: null,
    focusCompletedCount: 0,
    uiPrefs: { theme: "dark", fontScale: "normal" },
    tone: "friendly",
  };
}

function getSanctuary(st: ServerGameState) {
  return SANCTUARIES.find((x) => x.id === st.sanctuaryId) ?? SANCTUARIES[0];
}
function getMindArt(st: ServerGameState) {
  return MIND_ARTS.find((x) => x.id === st.mindArtId) ?? MIND_ARTS[0];
}
function getStance(st: ServerGameState) {
  return STANCES.find((x) => x.id === st.stance) ?? STANCES[1];
}
function getDaoFruitMult(st: ServerGameState): number {
  const f = Math.max(0, st.daoFruits || 0);
  return f === 0 ? 1 : 1 + Math.log2(1 + f * 0.85) * 0.48;
}

export function getQiPerSec(st: ServerGameState): BigNum {
  const base = getNaturalBaseQiPerSec(st.s);
  const calmMult = st.exposure <= 20 ? 1.2 : st.exposure >= 75 ? 0.82 : 1.0;
  const focusMult = st.focusSession ? 1.15 : 1.0;
  const omenQiMult = st.dailyOmen ? st.dailyOmen.qiMult : 1.0;
  const mult = getSanctuary(st).qiMult * getMindArt(st).qiMult * getStance(st).qiMult * calmMult * focusMult * omenQiMult * getDaoFruitMult(st);
  return base.mul(mult);
}

export function getEssencePerYear(st: ServerGameState): number {
  const omenEssMult = st.dailyOmen ? st.dailyOmen.essenceMult : 1.0;
  return Math.round(6.0 * getSanctuary(st).qiMult * getEconomyScale(st.s) * omenEssMult * 10) / 10;
}

export function getDaoCoreBonus(st: ServerGameState): number {
  const realm = getRealmInfo(st.s);
  const ratio = BigNum.from(st.qi).ratio(realm.requiredQi);
  return ratio <= 1 ? 0 : Math.min(0.3, (ratio - 1) * 0.3);
}

export function getBreakthroughChance(st: ServerGameState): number {
  const realm = getRealmInfo(st.s);
  let chance = realm.baseBreakChance + getDaoCoreBonus(st) + getMindArt(st).breakBonus + getStance(st).breakBonus;
  if (st.exposure <= 20) chance += 0.1;
  else if (st.exposure >= 60) chance -= (st.exposure - 50) * 0.0045;
  if (st.hasBreakPill) chance += 0.18;
  if (st.dailyOmen && st.dailyOmen.breakBonus > 0) chance += st.dailyOmen.breakBonus;
  if (st.heartTrialDoneStep === st.s && st.heartTrialBonus > 0) chance += Math.min(0.08, st.heartTrialBonus);
  chance += Math.min(0.1, st.daoFruits * 0.02);
  return Math.max(0.15, Math.min(0.999, chance));
}

function buildLifePoem(name: string, peakRealm: string, sanctuaryName: string, age: number, fruits: number): string {
  return [
    `Ẩn cư ${sanctuaryName} mây trắng bay,`,
    `${Math.floor(age)} năm tĩnh tọa đạo tâm dày.`,
    `Đỉnh cao ${peakRealm} nay khép lại,`,
    `${fruits > 0 ? `Giữ ${fruits} Đạo Quả` : "Mặc Ngọc đưa lối"} bước kiếp nay.`
  ].join("\n");
}

function buildChronicleDynamicEncounter(st: ServerGameState) {
  const sanct = getSanctuary(st).name;
  const hist = (st.daoHistory && st.daoHistory[0]) ? st.daoHistory[0].title : "Khởi Đạo Nhập Môn";
  return {
    id: `dyn_${Math.floor(st.age)}`,
    title: `Dư Âm Nhân Quả Tại ${sanct}`,
    desc: `Nhờ dấu ấn "${hist}" năm xưa, một đạo nhân ẩn danh tìm tới gần ${sanct} để lại hộp gỗ khắc hoa văn cổ cùng lời nhắn hỏi đạo.`,
    choices: [
      { label: "Đóng cửa tĩnh tọa, để gió cuốn đi nhân quả (An toàn)", tag: "Tĩnh Tu", tone: "safe" as const },
      { label: "Nhờ Mặc Ngọc kiểm tra rồi nhận lấy hương trà bên ngoài", tag: "Khéo léo", tone: "balanced" as const },
      { label: "Mở hẳn hộp gỗ đón trọn cơ duyên cổ xưa", tag: "Mạo hiểm", tone: "risky" as const },
    ],
  };
}

export function getEpochChance(st: ServerGameState): number {
  let chance = 0.68 + getDaoCoreBonus(st) * 0.8 + getMindArt(st).breakBonus + getStance(st).breakBonus;
  if (st.exposure <= 20) chance += 0.14;
  else if (st.exposure >= 60) chance -= 0.16;
  chance += (st.epochPills || 0) * 0.12;
  chance += Math.min(0.1, st.daoFruits * 0.02);
  return Math.max(0.2, Math.min(0.995, chance));
}

export function getMaxLifespan(st: ServerGameState): number {
  const r = getRealmInfo(st.s);
  return r.isImmortalLifespan ? Infinity : (r.lifespan ?? 100) + st.bonusLifespan;
}

function pushLog(st: ServerGameState, text: string, type: string, nowMs: number) {
  st.logs.unshift({ id: nowMs + Math.floor(cryptoRandomFloat() * 10000), year: Math.floor(st.age), text, type });
  if (st.logs.length > 80) st.logs.length = 80;
}

function pushHistory(st: ServerGameState, title: string, detail: string, nowMs: number) {
  st.daoHistory.unshift({
    id: nowMs + Math.floor(cryptoRandomFloat() * 10000),
    year: Math.floor(st.age),
    life: st.reincarnations + 1,
    title,
    detail,
  });
  if (st.daoHistory.length > 50) st.daoHistory.length = 50;
}

function syncMemories(st: ServerGameState) {
  const reach = Math.max(st.s, st.highestS);
  st.unlockedMemories = MEMORY_UNLOCKS.filter((m) => reach >= m.minS).map((m) => m.id);
  if (!st.unlockedMemories.length) st.unlockedMemories = ["mem_1"];
}

export interface StepResult {
  deltaSec: number;
  wasCapped: boolean;
  qiGain: BigNumJSON;
  essenceGain: number;
  deltaYears: number;
  focusCompleted: boolean;
  lifespanEnded: boolean;
}

/**
 * Advance simulation strictly using authoritative PostgreSQL NOW() delta.
 */
export function advanceServerSimulation(st: ServerGameState, rawDeltaSec: number, serverNowMs: number): StepResult {
  const wasCapped = rawDeltaSec > MAX_OFFLINE_SEC;
  const dtSec = Math.min(MAX_OFFLINE_SEC, Math.max(0, rawDeltaSec));
  if (!st.initialized || dtSec <= 0) {
    return { deltaSec: 0, wasCapped: false, qiGain: { m: 0, e: 0 }, essenceGain: 0, deltaYears: 0, focusCompleted: false, lifespanEnded: false };
  }

  const isOfflineWindow = dtSec >= 60;
  const realm = getRealmInfo(st.s);
  const maxLife = getMaxLifespan(st);
  if (!realm.isImmortalLifespan && st.age >= maxLife) {
    return { deltaSec: 0, wasCapped, qiGain: { m: 0, e: 0 }, essenceGain: 0, deltaYears: 0, focusCompleted: false, lifespanEnded: true };
  }

  let deltaYears = (dtSec * MONTHS_PER_REAL_SEC) / 12;
  let effectiveDt = dtSec;
  if (!realm.isImmortalLifespan && isOfflineWindow) {
    const safeCeiling = Math.max(st.age, maxLife - 1);
    if (st.age + deltaYears > safeCeiling) {
      deltaYears = Math.max(0, safeCeiling - st.age);
      effectiveDt = (deltaYears * 12) / MONTHS_PER_REAL_SEC;
    }
  }

  const beforeQi = BigNum.from(st.qi);
  let nextQi = beforeQi.add(getQiPerSec(st).mul(effectiveDt));
  const maxCap = realm.requiredQi.mul(2.5);
  if (nextQi.gt(maxCap)) nextQi = maxCap;
  st.qi = nextQi.toJSON();
  const actualQiGain = nextQi.subFloor(beforeQi);

  const essenceGain = getEssencePerYear(st) * deltaYears;
  st.essence += essenceGain;
  st.age += deltaYears;

  const sanct = getSanctuary(st);
  const stance = getStance(st);
  if (stance.exposurePerYear > 0) {
    st.exposure = Math.min(100, st.exposure + stance.exposurePerYear * deltaYears);
  } else {
    st.exposure = Math.max(0, st.exposure - sanct.stealthPerYear * stance.stealthMult * deltaYears);
  }

  if (realm.isImmortalLifespan) {
    const capEpoch = isOfflineWindow ? 95 : 100;
    st.epochProgress = Math.min(capEpoch, (st.epochProgress || 0) + (deltaYears / EPOCH_YEARS) * 100);
  }

  let focusCompleted = false;
  if (st.focusSession) {
    st.focusSession.elapsedSec = (st.focusSession.elapsedSec || 0) + effectiveDt;
    if (st.focusSession.elapsedSec >= st.focusSession.durationSec) {
      const sess = st.focusSession;
      st.focusSession = null;
      st.focusCompletedCount += 1;
      const qiBonus = realm.requiredQi.mul(sess.qiPctReward);
      let afterQi = BigNum.from(st.qi).add(qiBonus);
      if (afterQi.gt(maxCap)) afterQi = maxCap;
      st.qi = afterQi.toJSON();
      const essBonus = Math.round(getEssencePerYear(st) * sess.essenceYears);
      st.essence += essBonus;
      st.exposure = Math.max(0, st.exposure - 12);
      const goalNote = sess.goal ? ` (Mục tiêu: "${sess.goal}")` : "";
      pushLog(st, `Hoàn thành ${sess.label}${goalNote}! Nhận thưởng linh khí & ${essBonus.toLocaleString("vi-VN")} ${realm.tier.currency}.`, "ascension", serverNowMs);
      if (sess.goal) {
        pushHistory(st, `Bế Quan Hoàn Thành`, `${sess.label} — "${sess.goal}".`, serverNowMs);
      }
      st.spiritMood = "celebrate";
      focusCompleted = true;
    }
  }

  if (!isOfflineWindow) {
    if (st.age >= st.nextWorldLogAge) {
      st.nextWorldLogAge = st.age + 3.2 + cryptoRandomFloat() * 4.0;
      const pool = SERVER_WORLD_LOGS[realm.tierId];
      pushLog(st, pool[Math.floor(cryptoRandomFloat() * pool.length)], "world", serverNowMs);
    }

    if (!st.pendingEncounterId && !st.pendingDynamicEncounter && st.age >= st.nextEncounterAge) {
      st.nextEncounterAge = st.age + 7.5 + cryptoRandomFloat() * 6.5;
      if (st.daoHistory.length >= 2 && cryptoRandomFloat() < 0.25) {
        st.pendingDynamicEncounter = buildChronicleDynamicEncounter(st);
      } else {
        const ids = ENCOUNTER_TIERS[realm.tierId];
        st.pendingEncounterId = ids[Math.floor(cryptoRandomFloat() * ids.length)];
      }
    }

    if (
      st.autoBreakMinor &&
      !st.pendingEncounterId &&
      !realm.isMajorBreakthrough &&
      !realm.isAscension &&
      BigNum.from(st.qi).gte(realm.requiredQi) &&
      getBreakthroughChance(st) >= 0.96
    ) {
      executeBreakthrough(st, serverNowMs);
    }
  }

  let lifespanEnded = false;
  if (!realm.isImmortalLifespan && st.age >= maxLife) {
    st.age = maxLife;
    lifespanEnded = true;
  }

  return {
    deltaSec: dtSec,
    wasCapped,
    qiGain: actualQiGain.toJSON(),
    essenceGain,
    deltaYears,
    focusCompleted,
    lifespanEnded,
  };
}

export function executeBreakthrough(st: ServerGameState, serverNowMs: number) {
  const realm = getRealmInfo(st.s);
  const curQi = BigNum.from(st.qi);
  if (curQi.lt(realm.requiredQi)) {
    return { ok: false, reason: "not_enough_qi", msg: "Linh khí chưa đủ để đột phá." };
  }

  const chance = getBreakthroughChance(st);
  const roll = cryptoRandomFloat();
  st.hasBreakPill = false;
  st.heartTrialBonus = 0;
  st.heartTrialDoneStep = -1;

  if (roll <= chance) {
    const excess = curQi.subFloor(realm.requiredQi).mul(0.22);
    const prevTier = realm.tierId;
    st.s += 1;
    if (st.s > st.highestS) st.highestS = st.s;
    st.qi = excess.toJSON();
    const nextRealm = getRealmInfo(st.s);
    const ascended = nextRealm.tierId !== prevTier;
    const essenceReward = Math.round(22 * getEconomyScale(st.s) * (ascended ? 4.0 : realm.isMajorBreakthrough ? 2.5 : 1.0));
    st.essence += essenceReward;
    syncMemories(st);

    if (ascended) {
      pushLog(st, `Thiên kiếp tan biến! ${st.name} phi thăng ${nextRealm.tierName}, đạt ${nextRealm.fullName}!`, "ascension", serverNowMs);
      pushHistory(st, `Phi Thăng ${nextRealm.tierName}`, `Vượt lôi kiếp bước vào ${nextRealm.fullName}.`, serverNowMs);
    } else if (realm.isMajorBreakthrough) {
      pushLog(st, `Đạo cơ vững như núi! ${st.name} đột phá đại cảnh giới, đạt ${nextRealm.fullName}.`, "milestone", serverNowMs);
      pushHistory(st, `Đạt ${nextRealm.majorName}`, `Đột phá thành công đại cảnh giới ${nextRealm.fullName}.`, serverNowMs);
    } else {
      pushLog(st, `Linh khí tuần hoàn trọn chu thiên, tiến cảnh ${nextRealm.fullName}.`, "milestone", serverNowMs);
    }
    return { ok: true, success: true, ascended, nextRealmName: nextRealm.fullName, nextTierName: nextRealm.tierName, essenceReward };
  }

  let savedByPuppet = false;
  if ((realm.isMajorBreakthrough || realm.isAscension) && st.puppets > 0) {
    st.puppets -= 1;
    savedByPuppet = true;
    st.qi = realm.requiredQi.mul(0.88).toJSON();
    pushLog(st, `Đột phá ${realm.fullName} gặp sóng gió! Thế Thân Khôi Lỗi đã gánh trọn thử thách.`, "warning", serverNowMs);
  } else {
    st.qi = realm.requiredQi.mul(0.75).toJSON();
    if (!realm.isImmortalLifespan) {
      st.age += realm.isAscension ? 14 : realm.isMajorBreakthrough ? 7 : 2;
    }
    pushLog(st, `Đột phá chưa thành (tỉ lệ ${Math.round(chance * 100)}%). Cần bình tâm nén thêm Đạo Cơ.`, "warning", serverNowMs);
  }
  return { ok: true, success: false, savedByPuppet };
}

export function executeServerAction(
  st: ServerGameState,
  action: string,
  payload: Record<string, unknown>,
  serverNowMs: number,
  lastBreathMs: number | null
): { ok: boolean; msg?: string; data?: Record<string, unknown>; updateBreathTs?: boolean } {
  const realm = getRealmInfo(st.s);

  switch (action) {
    case "sync":
      return { ok: true };

    case "setup": {
      if (st.initialized) return { ok: true };
      st.name = sanitizeDaoName(payload.name);
      st.gender = payload.gender === "female" ? "female" : "male";
      st.initialized = true;
      syncMemories(st);
      pushLog(st, `${st.name} tìm thấy gốc tùng thanh vắng nơi chân núi, bắt đầu tĩnh tọa hấp thu linh khí.`, "milestone", serverNowMs);
      pushHistory(st, "Khởi Đạo Nhập Môn", `${st.name} bắt đầu hành trình tĩnh tọa tại Túp Lều Chân Núi.`, serverNowMs);
      st.chatHistory.push({
        id: serverNowMs,
        role: "assistant",
        text: `Chào ${st.name}! Ta là Mặc Ngọc. Hành trình trường sinh của bạn được bảo vệ an toàn trên máy chủ — cứ an tâm tĩnh tọa nhé!`,
        source: "local",
        year: Math.floor(st.age),
      });
      return { ok: true };
    }

    case "breath": {
      if (!st.initialized) return { ok: false, msg: "Chưa khởi đạo." };
      if (lastBreathMs !== null && serverNowMs - lastBreathMs < BREATH_COOLDOWN_MS) {
        return { ok: false, msg: "Đang điều tức...", data: { remainingMs: BREATH_COOLDOWN_MS - (serverNowMs - lastBreathMs) } };
      }
      const gain = getQiPerSec(st).mul(3.5);
      const maxCap = realm.requiredQi.mul(2.5);
      let nextQi = BigNum.from(st.qi).add(gain);
      if (nextQi.gt(maxCap)) nextQi = maxCap;
      st.qi = nextQi.toJSON();
      st.exposure = Math.max(0, st.exposure - 0.8);
      return { ok: true, updateBreathTs: true, data: { gain: gain.toJSON() } };
    }

    case "breakthrough": {
      if (!st.initialized) return { ok: false, msg: "Chưa khởi đạo." };
      const res = executeBreakthrough(st, serverNowMs);
      return { ok: res.ok, msg: res.msg, data: res };
    }

    case "epoch": {
      if (!realm.isImmortalLifespan || st.epochProgress < 80) {
        return { ok: false, msg: "Chưa đến thời điểm ứng Kỷ Nguyên Kiếp." };
      }
      const success = cryptoRandomFloat() <= getEpochChance(st);
      if (success) {
        st.epochProgress = 0;
        st.epochPills = 0;
        st.epochsSurvived += 1;
        const qiBonus = realm.requiredQi.mul(0.18);
        const maxCap = realm.requiredQi.mul(2.5);
        let nextQi = BigNum.from(st.qi).add(qiBonus);
        if (nextQi.gt(maxCap)) nextQi = maxCap;
        st.qi = nextQi.toJSON();
        const essBonus = Math.round(getEssencePerYear(st) * 8);
        st.essence += essBonus;
        pushLog(st, `Vượt qua Kỷ Nguyên Kiếp lần thứ ${st.epochsSurvived}!`, "ascension", serverNowMs);
        return { ok: true, data: { success: true, savedByPuppet: false } };
      }
      let savedByPuppet = false;
      if (st.puppets > 0) {
        st.puppets -= 1;
        savedByPuppet = true;
        st.epochProgress = 12;
      } else {
        st.epochProgress = 20;
        st.qi = BigNum.from(st.qi).mul(0.68).toJSON();
      }
      st.epochPills = 0;
      pushLog(st, savedByPuppet ? "Thế Thân Khôi Lỗi đã gánh trọn Kỷ Nguyên Kiếp!" : "Kỷ Nguyên Kiếp làm tiên khí dao động.", "warning", serverNowMs);
      return { ok: true, data: { success: false, savedByPuppet } };
    }

    case "stance": {
      const id = String(payload.stanceId ?? "");
      if (id !== "stealth" && id !== "balanced" && id !== "surge") return { ok: false, msg: "Tư thế không hợp lệ." };
      st.stance = id;
      return { ok: true };
    }

    case "sanctuary": {
      const id = String(payload.id ?? "");
      const item = SANCTUARIES.find((x) => x.id === id);
      if (!item) return { ok: false, msg: "Không tìm thấy linh địa." };
      if (st.s < item.minS) return { ok: false, msg: "Cảnh giới chưa đủ." };
      if (!st.ownedSanctuaries.includes(id)) {
        if (st.essence < item.cost) return { ok: false, msg: `Không đủ ${realm.tier.currency}.` };
        st.essence -= item.cost;
        st.ownedSanctuaries.push(id);
        pushLog(st, `Dời động phủ tới "${item.name}".`, "milestone", serverNowMs);
      }
      st.sanctuaryId = id;
      return { ok: true };
    }

    case "mind_art": {
      const id = String(payload.id ?? "");
      const item = MIND_ARTS.find((x) => x.id === id);
      if (!item) return { ok: false, msg: "Không tìm thấy tâm pháp." };
      if (st.s < item.minS) return { ok: false, msg: "Cảnh giới chưa đủ." };
      if (!st.ownedMindArts.includes(id)) {
        if (st.essence < item.cost) return { ok: false, msg: `Không đủ ${realm.tier.currency}.` };
        st.essence -= item.cost;
        st.ownedMindArts.push(id);
        pushLog(st, `Lĩnh ngộ tâm pháp "${item.name}".`, "milestone", serverNowMs);
      }
      st.mindArtId = id;
      return { ok: true };
    }

    case "provision": {
      const id = String(payload.id ?? "");
      const item = PROVISIONS.find((x) => x.id === id);
      if (!item) return { ok: false, msg: "Không tìm thấy vật phẩm." };
      const cost = Math.round(item.baseCost * getEconomyScale(st.s));
      if (st.essence < cost) return { ok: false, msg: `Không đủ ${realm.tier.currency}.` };
      if (id === "break_pill" && st.hasBreakPill) return { ok: false, msg: "Đã chuẩn bị sẵn Phá Cảnh Đan." };
      if (id === "stealth_talisman" && st.exposure <= 0) return { ok: false, msg: "Độ Bộc Lộ đã về 0%." };
      if (id === "substitute_puppet" && st.puppets >= 999) return { ok: false, msg: "Đạt giới hạn Khôi Lỗi." };

      st.essence -= cost;
      if (id === "stealth_talisman") {
        st.exposure = Math.max(0, st.exposure - 28);
        pushLog(st, "Kích hoạt Ẩn Tức Phù (-28% Độ Bộc Lộ).", "world", serverNowMs);
      } else if (id === "break_pill") {
        st.hasBreakPill = true;
        pushLog(st, "Đã chuẩn bị Phá Cảnh Đan (+18% đột phá).", "milestone", serverNowMs);
      } else if (id === "lifespan_pill") {
        if (realm.isImmortalLifespan) {
          st.epochProgress = Math.max(0, st.epochProgress - 35);
          st.epochPills = Math.min(3, st.epochPills + 1);
          pushLog(st, "Dùng Định Kiếp Đan trấn áp thiên cơ (-35% tiến độ Kỷ Nguyên Kiếp).", "milestone", serverNowMs);
        } else {
          st.bonusLifespan += 40;
          pushLog(st, "Dùng Dưỡng Thọ Đan (+40 năm Thọ Nguyên).", "milestone", serverNowMs);
        }
      } else if (id === "substitute_puppet") {
        st.puppets += 1;
        pushLog(st, "Chế tạo thêm 1 Thế Thân Khôi Lỗi.", "milestone", serverNowMs);
      }
      return { ok: true };
    }

    case "encounter": {
      if (!st.pendingEncounterId && !st.pendingDynamicEncounter) return { ok: false, msg: "Không có Kỳ Ngộ đang mở." };
      const idx = Number(payload.choiceIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx > 2) return { ok: false, msg: "Lựa chọn không hợp lệ." };
      st.pendingEncounterId = null;
      st.pendingDynamicEncounter = null;
      const maxCap = realm.requiredQi.mul(2.5);
      // Authoritative bounded encounter outcomes (0 = safe, 1 = balanced, 2 = risky)
      if (idx === 0) {
        st.exposure = Math.max(0, st.exposure - 12);
        let q = BigNum.from(st.qi).add(realm.requiredQi.mul(0.12));
        if (q.gt(maxCap)) q = maxCap;
        st.qi = q.toJSON();
        st.essence += Math.max(15, Math.round(getEssencePerYear(st) * 4));
        pushLog(st, "Xử lý Kỳ Ngộ an toàn theo chuẩn Tĩnh Tu: giảm Độ Bộc Lộ và thu hoạch ổn định.", "encounter", serverNowMs);
        return { ok: true, data: { failed: false } };
      }
      if (idx === 1) {
        st.exposure = Math.min(100, st.exposure + 4);
        let q = BigNum.from(st.qi).add(realm.requiredQi.mul(0.24));
        if (q.gt(maxCap)) q = maxCap;
        st.qi = q.toJSON();
        st.essence += Math.max(25, Math.round(getEssencePerYear(st) * 8));
        pushLog(st, "Khéo léo nắm bắt cơ duyên từ Kỳ Ngộ, thu hoạch khá hậu hĩnh.", "encounter", serverNowMs);
        return { ok: true, data: { failed: false } };
      }
      const failed = cryptoRandomFloat() < 0.3;
      st.exposure = Math.min(100, st.exposure + 22);
      if (failed) {
        if (st.puppets > 0) {
          st.puppets -= 1;
          pushLog(st, "Kỳ Ngộ ẩn chứa thử thách! Thế Thân Khôi Lỗi đã đỡ thay giúp rút lui an toàn.", "warning", serverNowMs);
        } else {
          st.qi = BigNum.from(st.qi).mul(0.92).toJSON();
          if (!realm.isImmortalLifespan) st.age += 6;
          pushLog(st, "Mạo hiểm trong Kỳ Ngộ gặp bất trắc, hao tổn chút nguyên khí.", "warning", serverNowMs);
        }
        return { ok: true, data: { failed: true } };
      }
      let q = BigNum.from(st.qi).add(realm.requiredQi.mul(0.42));
      if (q.gt(maxCap)) q = maxCap;
      st.qi = q.toJSON();
      st.essence += Math.max(50, Math.round(getEssencePerYear(st) * 14));
      pushLog(st, "Mạo hiểm thành công trong Kỳ Ngộ, thu hoạch cơ duyên lớn!", "encounter", serverNowMs);
      return { ok: true, data: { failed: false } };
    }

    case "focus_start": {
      const preset = FOCUS_PRESETS.find((p) => p.id === String(payload.presetId ?? ""));
      if (!preset) return { ok: false, msg: "Mốc Bế Quan không hợp lệ." };
      const goal = String(payload.goal ?? "").replace(/[\u0000-\u001F\u007F<>{}]/g, "").trim().slice(0, 60);
      st.focusSession = {
        presetId: preset.id,
        label: preset.label,
        goal,
        durationSec: preset.minutes * 60,
        elapsedSec: 0,
        qiPctReward: preset.qiPctReward,
        essenceYears: preset.essenceYears,
      };
      st.spiritMood = "focus";
      pushLog(st, `Bắt đầu phiên Bế Quan Tập Trung (${preset.label})${goal ? ` — Mục tiêu: "${goal}"` : ""}.`, "milestone", serverNowMs);
      return { ok: true };
    }

    case "focus_cancel":
      st.focusSession = null;
      st.spiritMood = "calm";
      return { ok: true };

    case "heart_trial": {
      if (!realm.isMajorBreakthrough && !realm.isAscension) {
        return { ok: false, msg: "Tâm Ma Vấn Đạo chỉ mở trước Đại Cảnh Giới hoặc Phi Thăng." };
      }
      if (st.heartTrialDoneStep === st.s) {
        return { ok: false, msg: "Ngươi đã hoàn thành Vấn Đạo cho bậc cảnh giới này rồi." };
      }
      const answer = String(payload.answer ?? "").replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 220);
      if (!answer) return { ok: false, msg: "Hãy bày tỏ đạo tâm của ngươi." };
      const lower = answer.toLowerCase();
      const steadyKeys = ["tĩnh", "bình", "ẩn", "chậm", "kiên", "nhẫn", "sơ tâm", "an", "ổn", "cẩn", "đều", "thở", "khiêm", "không vội", "lâu"];
      const recklessKeys = ["giết", "đánh", "cướp", "liều", "tranh", "khoe", "vội", "thống trị", "phá hủy"];
      let verdict: HeartTrialVerdict = "neutral";
      if (recklessKeys.some((k) => lower.includes(k))) verdict = "shaken";
      else if (steadyKeys.some((k) => lower.includes(k)) || answer.length >= 16) verdict = "steady";

      // Hard server-enforced bounds: AI/user input can NEVER exceed +7%
      const bonus = verdict === "steady" ? 0.07 : verdict === "neutral" ? 0.03 : 0;
      st.heartTrialBonus = bonus;
      st.heartTrialDoneStep = st.s;
      st.spiritMood = verdict === "steady" ? "celebrate" : verdict === "neutral" ? "calm" : "rain";
      const reply =
        verdict === "steady"
          ? `Đạo tâm kiên định như bàn thạch! Mặc Ngọc cộng hưởng gia trì +7% tỉ lệ vượt kiếp lần này.`
          : verdict === "neutral"
            ? `Tâm cảnh khá bình hòa, đủ giữ khí tức ổn định (+3% tỉ lệ vượt kiếp).`
            : `Khí huyết hơi xao động rồi lão hữu! Hãy hít sâu thả lỏng trước khi phá cảnh (+0%).`;
      pushLog(st, `[Tâm Ma Vấn Đạo] ${reply}`, verdict === "steady" ? "ascension" : "milestone", serverNowMs);
      return { ok: true, data: { verdict, bonusPct: Math.round(bonus * 100), reply } };
    }

    case "divination": {
      const todayUtc = new Date(serverNowMs).toISOString().slice(0, 10);
      if (st.dailyOmen && st.dailyOmen.date === todayUtc) {
        return { ok: false, msg: `Hôm nay đã gieo "${st.dailyOmen.name}". Mai quay lại nhé!` };
      }
      const omens = [
        { id: "que_an_tinh", name: "Quẻ Tĩnh Thủy", desc: "Tâm lặng nước trong: -10% Độ Bộc Lộ ngay & +8% tốc độ linh khí hôm nay.", qiMult: 1.08, essenceMult: 1.0, breakBonus: 0 },
        { id: "que_dao_co", name: "Quẻ Bàn Thạch", desc: "Đạo cơ vững chắc: +5% tỉ lệ đột phá trong suốt hôm nay.", qiMult: 1.0, essenceMult: 1.0, breakBonus: 0.05 },
        { id: "que_linh_mach", name: "Quẻ Linh Mạch", desc: "Địa mạch hanh thông: +15% tài nguyên linh địa trong hôm nay.", qiMult: 1.0, essenceMult: 1.15, breakBonus: 0 },
        { id: "que_ky_duyen", name: "Quẻ Kỳ Duyên", desc: "Gió lành đưa duyên: +10% linh khí hiện tại & +5% tốc độ hôm nay.", qiMult: 1.05, essenceMult: 1.0, breakBonus: 0 },
      ];
      const picked = omens[Math.floor(cryptoRandomFloat() * omens.length)];
      st.dailyOmen = { ...picked, date: todayUtc };
      if (picked.id === "que_an_tinh") st.exposure = Math.max(0, st.exposure - 10);
      if (picked.id === "que_ky_duyen") {
        let nextQi = BigNum.from(st.qi).add(realm.requiredQi.mul(0.1));
        const maxCap = realm.requiredQi.mul(2.5);
        if (nextQi.gt(maxCap)) nextQi = maxCap;
        st.qi = nextQi.toJSON();
      }
      st.spiritMood = "warm";
      pushLog(st, `[Quẻ Thiên Cơ] ${picked.name} — ${picked.desc}`, "ascension", serverNowMs);
      return { ok: true, data: { omen: st.dailyOmen } };
    }

    case "name_world": {
      if (realm.tierId !== "chaos") {
        return { ok: false, msg: "Chỉ bậc Hồng Mông Cảnh mới đủ đạo vận đặt tên Tiểu Thế Giới mới khai sinh." };
      }
      if ((st.createdWorlds || []).length >= 30) {
        return { ok: false, msg: "Tinh Hải đã lưu đủ 30 Tiểu Thế Giới tiêu biểu." };
      }
      const worldName = String(payload.worldName ?? "").replace(/[\u0000-\u001F\u007F<>{}[\]]/g, "").trim().slice(0, 32);
      if (worldName.length < 2) return { ok: false, msg: "Tên Tiểu Thế Giới cần từ 2 đến 32 ký tự." };
      const mythos = `Giữa Hồng Mông Tinh Hải, ${st.name} cùng Mặc Ngọc khẽ gọi tên "${worldName}" — vạn vật nơi ấy bắt đầu sinh sôi thanh bình.`;
      st.createdWorlds = st.createdWorlds || [];
      st.createdWorlds.unshift({ name: worldName, year: Math.floor(st.age), mythos });
      pushHistory(st, `Khai Sinh: ${worldName}`, mythos, serverNowMs);
      pushLog(st, mythos, "ascension", serverNowMs);
      st.spiritMood = "celebrate";
      return { ok: true, data: { worldName, mythos } };
    }

    case "reincarnate": {
      const isExpired = !realm.isImmortalLifespan && st.age >= getMaxLifespan(st);
      const earnedFruits = getReincarnationFruits(st.s);
      if (!isExpired && earnedFruits <= 0) {
        return { ok: false, msg: "Cần đạt tối thiểu Trúc Cơ Sơ Kỳ mới đủ đạo vận ngưng tụ Đạo Quả để chủ động luân hồi." };
      }
      const poem = buildLifePoem(st.name, realm.fullName, getSanctuary(st).name, st.age, earnedFruits);
      const prevChronicles = Array.isArray(st.lifeChronicles) ? st.lifeChronicles.slice(0, 29) : [];
      prevChronicles.unshift({
        life: st.reincarnations + 1,
        peakRealm: realm.fullName,
        age: Math.floor(st.age),
        daoFruitsEarned: earnedFruits,
        poem,
      });

      const next = createInitialServerState();
      next.initialized = true;
      next.name = st.name;
      next.gender = st.gender;
      next.highestS = Math.max(st.highestS, st.s);
      next.reincarnations = st.reincarnations + 1;
      next.daoFruits = st.daoFruits + earnedFruits;
      next.chatHistory = st.chatHistory.slice(-14);
      next.daoHistory = st.daoHistory.slice(0, 45);
      next.lifeChronicles = prevChronicles;
      next.createdWorlds = Array.isArray(st.createdWorlds) ? st.createdWorlds.slice(0, 30) : [];
      next.uiPrefs = st.uiPrefs;
      next.tone = st.tone;
      next.focusCompletedCount = st.focusCompletedCount;
      if (earnedFruits === 0) {
        next.essence = 110;
        next.hasBreakPill = true;
      }
      syncMemories(next);
      pushHistory(next, `Chuyển Thế Kiếp Thứ ${next.reincarnations + 1}`, `Viên tịch tại ${realm.fullName}.`, serverNowMs);
      pushLog(next, `Chuyển thế luân hồi kiếp thứ ${next.reincarnations + 1} (+${earnedFruits} Đạo Quả).`, "ascension", serverNowMs);
      Object.assign(st, next);
      return { ok: true, data: { earnedFruits } };
    }

    case "set_profile": {
      if (typeof payload.name === "string") st.name = sanitizeDaoName(payload.name);
      if (payload.gender === "male" || payload.gender === "female") st.gender = payload.gender;
      if (payload.tone === "friendly" || payload.tone === "classic") st.tone = payload.tone;
      return { ok: true };
    }

    case "set_prefs": {
      if (payload.theme === "dark" || payload.theme === "light") st.uiPrefs.theme = payload.theme;
      if (payload.fontScale === "normal" || payload.fontScale === "large") st.uiPrefs.fontScale = payload.fontScale;
      if (typeof payload.autoBreakMinor === "boolean") st.autoBreakMinor = payload.autoBreakMinor;
      return { ok: true };
    }

    case "reset": {
      const fresh = createInitialServerState();
      Object.assign(st, fresh);
      return { ok: true };
    }

    default:
      return { ok: false, msg: "Hành động không hợp lệ." };
  }
}
