// Data inti Valdoria Online — mengikuti keputusan terkunci desain v1.5:
// level cap 90, TIDAK ada Healer, pajak market 5% (guild 3% nanti),
// class upgrade Lv20-40-60, 2 hidden class terkunci, Kristal Bintang.

export type ClassId = "knight" | "mage" | "archer" | "assassin";
export type Grade = "common" | "rare" | "epic";
export type Slot = "weapon" | "armor" | "accessory" | "potion_hp" | "potion_mp" | "material";

export type WeaponType = "sword" | "staff" | "bow" | "dagger";
export type ArmorType = "plate" | "cloth" | "leather";

export interface Item {
  id: string;
  name: string;
  slot: Slot;
  grade: Grade;
  atk: number;
  def: number;
  hp: number;
  price: number;
  qty: number;
  weaponType?: WeaponType;
  armorType?: ArmorType;
  tier?: number;
  icon?: string;
}

export interface Progress {
  name: string;
  classId: ClassId;
  level: number;
  xp: number;
  gold: number;
  hp: number;
  mp: number;
  x: number;
  y: number;
  kills: number;
  bossKills: number;
  questIndex: number;
  questProgress: number;
  questState: "available" | "active" | "ready";
  inventory: Item[];
  equipment: { weapon: Item | null; armor: Item | null; accessory: Item | null };
  title: string;
  playSeconds: number;
  // Sistem Albion-style (opsional agar save lama tetap terbaca)
  destiny?: Record<string, number>;
  mountOwned?: boolean;
  dungeonClears?: number;
  islandCrops?: number[];
  islandStorage?: Item[];
}

export interface SkillDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  mp: number;
  cooldown: number; // detik
  unlockLevel: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  desc: string;
  weaponName: string;
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  speed: number;
  range: number; // jarak serangan dasar
  crit: number; // 0..1
  colors: { main: string; dark: string; accent: string; skin: string; hair: string };
  stats: { atk: number; def: number; hp: number; spd: number }; // 1..10 untuk tampilan
  skills: SkillDef[];
  upgrades: string[]; // Lv20, Lv40, Lv60
}

export const LEVEL_CAP = 90;
export const MARKET_TAX = 0.05; // pajak Pasar Valdoria 5% (terkunci)
export const GUILD_TAX = 0.03; // member guild 3% (terkunci, tahap guild)

export const CLASSES: ClassDef[] = [
  {
    id: "knight",
    name: "Knight",
    role: "Tank / Petarung Depan",
    desc: "Vanguard baja biru-emas dengan perisai Kristal Bintang. Paling tahan banting, memimpin barisan depan raid.",
    weaponName: "Pedang",
    baseHp: 260, baseMp: 70, baseAtk: 17, baseDef: 9, speed: 205, range: 86, crit: 0.1,
    colors: { main: "#5b7fa6", dark: "#33475e", accent: "#c0392b", skin: "#f0c8a0", hair: "#2b2b33" },
    stats: { atk: 6, def: 10, hp: 10, spd: 5 },
    skills: [
      { id: "shield_slash", name: "Tebasan Perisai", icon: "🛡️", desc: "Tebasan melingkar ke semua musuh di sekitar + memperlambat mereka.", mp: 12, cooldown: 5, unlockLevel: 1 },
      { id: "vanguard_leap", name: "Lompatan Vanguard", icon: "💥", desc: "Melompat ke musuh terdekat dan menghantam tanah (AoE).", mp: 18, cooldown: 9, unlockLevel: 2 },
      { id: "crystal_bastion", name: "Benteng Kristal", icon: "🔷", desc: "Perisai kristal menyerap damage dan memulihkan sedikit HP.", mp: 24, cooldown: 16, unlockLevel: 4 },
    ],
    upgrades: ["Lv20 · Kesatria Kristal", "Lv40 · Paladin Bintang", "Lv60 · Penjaga Takhta Valdoria"],
  },
  {
    id: "mage",
    name: "Mage",
    role: "DPS Sihir / Support",
    desc: "Penyihir berkerudung ungu-emas. Damage area terbesar; cabang support-nya sumber penyembuhan utama (tidak ada Healer).",
    weaponName: "Tongkat",
    baseHp: 175, baseMp: 150, baseAtk: 21, baseDef: 4, speed: 200, range: 300, crit: 0.12,
    colors: { main: "#4b2e6e", dark: "#2e1b47", accent: "#38bdf8", skin: "#f2cfae", hair: "#241a30" },
    stats: { atk: 10, def: 4, hp: 5, spd: 5 },
    skills: [
      { id: "fireball", name: "Bola Api", icon: "🔥", desc: "Bola api meledak di musuh terdekat (AoE kecil).", mp: 14, cooldown: 4, unlockLevel: 1 },
      { id: "frost_nova", name: "Nova Beku", icon: "❄️", desc: "Ledakan es di sekelilingmu: damage + musuh membeku melambat.", mp: 20, cooldown: 9, unlockLevel: 2 },
      { id: "crystal_light", name: "Cahaya Kristal", icon: "✨", desc: "Support: pulihkan HP besar dan sebagian MP (pengganti Healer).", mp: 26, cooldown: 18, unlockLevel: 4 },
    ],
    upgrades: ["Lv20 · Penyihir Bintang", "Lv40 · Archmage Kristal", "Lv60 · Sage Kristal Bintang"],
  },
  {
    id: "archer",
    name: "Archer",
    role: "DPS Jarak Jauh",
    desc: "Ranger berkerudung hijau-krem. Panah cepat, kritikal tinggi, lincah menjaga jarak dari musuh.",
    weaponName: "Busur",
    baseHp: 205, baseMp: 95, baseAtk: 19, baseDef: 5, speed: 228, range: 330, crit: 0.2,
    colors: { main: "#5a6e3c", dark: "#39471f", accent: "#d9c08a", skin: "#eec39b", hair: "#4a3520" },
    stats: { atk: 8, def: 5, hp: 6, spd: 8 },
    skills: [
      { id: "triple_shot", name: "Panah Beruntun", icon: "🏹", desc: "Tiga panah menyebar ke arah musuh terdekat.", mp: 12, cooldown: 5, unlockLevel: 1 },
      { id: "arrow_rain", name: "Hujan Panah", icon: "🌧️", desc: "Hujan panah menghujani area musuh terdekat.", mp: 20, cooldown: 10, unlockLevel: 2 },
      { id: "wind_step", name: "Langkah Angin", icon: "🍃", desc: "Kecepatan gerak + kritikal naik selama 6 detik.", mp: 16, cooldown: 16, unlockLevel: 4 },
    ],
    upgrades: ["Lv20 · Ranger Hutan Kristal", "Lv40 · Pemburu Bintang", "Lv60 · Legenda Panah Valdoria"],
  },
  {
    id: "assassin",
    name: "Assassin",
    role: "Burst / Pembunuh Bayangan",
    desc: "Wraith hitam-merah dari bayangan. Burst damage tertinggi, racun, dan menghilang sebelum musuh sadar.",
    weaponName: "Belati",
    baseHp: 195, baseMp: 90, baseAtk: 22, baseDef: 4, speed: 242, range: 78, crit: 0.26,
    colors: { main: "#26262e", dark: "#141419", accent: "#c0392b", skin: "#e8bd97", hair: "#101014" },
    stats: { atk: 9, def: 4, hp: 6, spd: 10 },
    skills: [
      { id: "shadow_strike", name: "Tusukan Bayangan", icon: "🗡️", desc: "Teleport ke belakang musuh terdekat, tusukan kritikal besar.", mp: 14, cooldown: 6, unlockLevel: 1 },
      { id: "venom", name: "Racun Ular", icon: "☠️", desc: "Belati beracun: damage + racun per detik selama 5 detik.", mp: 16, cooldown: 8, unlockLevel: 2 },
      { id: "vanish", name: "Hilang dalam Bayangan", icon: "🌑", desc: "Menghilang 4 detik; serangan berikutnya pasti kritikal besar.", mp: 20, cooldown: 18, unlockLevel: 4 },
    ],
    upgrades: ["Lv20 · Bayangan Valdoria", "Lv40 · Pembunuh Bintang Mati", "Lv60 · Wraith Kristal Hitam"],
  },
];

export const HIDDEN_CLASSES = [
  { name: "Penjaga Kristal", desc: "Gabungan Knight + Mage, tank-support penjaga Kristal Bintang.", hint: "Syarat membuka: rahasia — tahap berikutnya." },
  { name: "Pemburu Bayangan", desc: "Gabungan Assassin + Archer, pengintai penanda target.", hint: "Syarat membuka: rahasia — tahap berikutnya." },
];

export function classDef(id: ClassId): ClassDef {
  return CLASSES.find((c) => c.id === id) ?? (CLASSES[0] as ClassDef);
}

export function xpNeed(level: number): number {
  if (level >= LEVEL_CAP) return Infinity;
  const l = level - 1;
  return Math.round(80 + l * 55 + l * l * 6);
}

// ---------- Musuh ----------
export interface EnemyDef {
  kind: string;
  name: string;
  level: number;
  hp: number;
  atk: number;
  def: number;
  xp: number;
  gold: [number, number];
  speed: number;
  radius: number;
  aggro: number;
  boss?: boolean;
}

export const ENEMIES: Record<string, EnemyDef> = {
  slime: { kind: "slime", name: "Slime Kristal", level: 1, hp: 58, atk: 8, def: 0, xp: 24, gold: [4, 11], speed: 62, radius: 20, aggro: 170 },
  goblin: { kind: "goblin", name: "Goblin Pengganggu", level: 3, hp: 118, atk: 13, def: 2, xp: 38, gold: [9, 22], speed: 96, radius: 20, aggro: 210 },
  wolf: { kind: "wolf", name: "Serigala Bayangan", level: 4, hp: 145, atk: 16, def: 2, xp: 52, gold: [8, 20], speed: 148, radius: 22, aggro: 240 },
  skeleton: { kind: "skeleton", name: "Kerangka Reruntuhan", level: 6, hp: 215, atk: 20, def: 5, xp: 74, gold: [16, 38], speed: 84, radius: 20, aggro: 220 },
  golem: { kind: "golem", name: "Golem Kristal", level: 8, hp: 1500, atk: 30, def: 8, xp: 450, gold: [220, 380], speed: 66, radius: 44, aggro: 300, boss: true },
  rival: { kind: "rival", name: "Pemain Rival (simulasi)", level: 7, hp: 520, atk: 24, def: 6, xp: 120, gold: [90, 170], speed: 168, radius: 20, aggro: 300 },
  raider: { kind: "raider", name: "Perampok Zona Merah (simulasi)", level: 10, hp: 780, atk: 34, def: 8, xp: 220, gold: [200, 420], speed: 182, radius: 20, aggro: 340 },
  cultist: { kind: "cultist", name: "Pemuja Kristal Hitam", level: 7, hp: 300, atk: 24, def: 4, xp: 110, gold: [60, 130], speed: 120, radius: 20, aggro: 320 },
  dungeonboss: { kind: "dungeonboss", name: "Penjaga Gua Kristal", level: 11, hp: 1900, atk: 38, def: 9, xp: 700, gold: [500, 900], speed: 92, radius: 40, aggro: 420, boss: true },
};

// ---------- Quest ----------
export interface QuestDef {
  id: string;
  title: string;
  giver: string;
  story: string;
  objective: string;
  targetKind: string; // kind musuh, atau "any"
  count: number;
  rewardGold: number;
  rewardText: string;
  repeatable?: boolean;
}

export const QUESTS: QuestDef[] = [
  {
    id: "q1", title: "Pecahan Kristal Bintang", giver: "Kepala Desa Aldric",
    story: "Kristal Bintang yang menjaga Valdoria retak, dan pecahannya menyebar ke Hutan Kristal. Slime-slime di sana menyerap cahayanya dan jadi agresif. Kalahkan 5 Slime Kristal dan bawa kembali cahayanya.",
    objective: "Kalahkan Slime Kristal", targetKind: "slime", count: 5,
    rewardGold: 120, rewardText: "120 Gold + 3 Ramuan HP",
  },
  {
    id: "q2", title: "Goblin Pengganggu Karavan", giver: "Kepala Desa Aldric",
    story: "Karavan dagang guild disergap goblin di Hutan Kristal. Pajak pasar 5% sudah cukup berat tanpa goblin ikut memungut. Kalahkan 6 Goblin Pengganggu agar jalur karavan aman lagi.",
    objective: "Kalahkan Goblin Pengganggu", targetKind: "goblin", count: 6,
    rewardGold: 220, rewardText: "220 Gold + Senjata Rare",
  },
  {
    id: "q3", title: "Golem di Reruntuhan Bintang", giver: "Kepala Desa Aldric",
    story: "Di Reruntuhan Bintang, pecahan terbesar Kristal Bintang membangunkan Golem Kristal — mini boss penjaga reruntuhan. Kalahkan dia, dan Valdoria akan mengingat namamu.",
    objective: "Kalahkan Golem Kristal (Mini Boss)", targetKind: "golem", count: 1,
    rewardGold: 600, rewardText: "600 Gold + Aksesori Epic + Gelar",
  },
  {
    id: "q4", title: "Patroli Valdoria", giver: "Kepala Desa Aldric",
    story: "Selama Kristal Bintang belum pulih, Valdoria butuh patroli rutin. Kalahkan 8 monster apa pun di luar kota.",
    objective: "Kalahkan monster apa pun", targetKind: "any", count: 8,
    rewardGold: 180, rewardText: "180 Gold", repeatable: true,
  },
];

// ---------- Item ----------
let itemSeq = 1;
export function makeItem(partial: Partial<Item> & Pick<Item, "name" | "slot">): Item {
  return {
    id: `it${Date.now().toString(36)}${itemSeq++}`,
    grade: "common", atk: 0, def: 0, hp: 0, price: 10, qty: 1,
    ...partial,
  };
}

export const GRADE_LABEL: Record<Grade, string> = { common: "Common", rare: "Rare", epic: "Epic" };
export const GRADE_COLOR: Record<Grade, string> = { common: "#cbd5e1", rare: "#38bdf8", epic: "#c084fc" };
export const SLOT_LABEL: Record<Slot, string> = {
  weapon: "Senjata", armor: "Zirah", accessory: "Aksesori",
  potion_hp: "Ramuan HP", potion_mp: "Ramuan MP", material: "Material",
};

const WEAPON_SUFFIX: Record<Grade, string[]> = {
  common: ["Latihan", "Kota", "Perunggu"],
  rare: ["Kristal", "Bintang", "Penjaga"],
  epic: ["Kristal Bintang", "Legenda Valdoria", "Pecahan Langit"],
};
const ARMOR_NAMES: Record<Grade, string[]> = {
  common: ["Zirah Kulit", "Jubah Kain", "Baju Rantai"],
  rare: ["Zirah Kristal", "Jubah Bintang", "Pelat Penjaga"],
  epic: ["Zirah Kristal Bintang", "Jubah Legenda Valdoria"],
};
const ACC_NAMES: Record<Grade, string[]> = {
  common: ["Cincin Perunggu", "Kalung Kayu"],
  rare: ["Cincin Kristal", "Amulet Bintang"],
  epic: ["Amulet Pecahan Bintang", "Cincin Penjaga Kristal"],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] as T;
}

export function rollEquipment(classId: ClassId, grade: Grade, level: number): Item {
  const slot = pick(["weapon", "armor", "accessory"] as const);
  const mult = grade === "epic" ? 2.6 : grade === "rare" ? 1.7 : 1;
  const base = 4 + level * 1.6;
  if (slot === "weapon") {
    return makeItem({
      name: `${classDef(classId).weaponName} ${pick(WEAPON_SUFFIX[grade])}`,
      slot, grade, atk: Math.round(base * mult), price: Math.round(40 * mult + level * 6),
      weaponType: CLASS_WEAPON[classId], tier: grade === "epic" ? 4 : grade === "rare" ? 3 : 2,
    });
  }
  if (slot === "armor") {
    return makeItem({
      name: pick(ARMOR_NAMES[grade]), slot, grade,
      def: Math.round((2 + level * 0.9) * mult), hp: Math.round(18 * mult + level * 4),
      price: Math.round(36 * mult + level * 5),
      armorType: CLASS_ARMOR[classId], tier: grade === "epic" ? 4 : grade === "rare" ? 3 : 2,
    });
  }
  return makeItem({
    name: pick(ACC_NAMES[grade]), slot, grade,
    atk: Math.round(base * 0.45 * mult), hp: Math.round(12 * mult + level * 3),
    price: Math.round(34 * mult + level * 5),
  });
}

export function potionItem(kind: "potion_hp" | "potion_mp", qty: number): Item {
  return makeItem({
    name: kind === "potion_hp" ? "Ramuan HP" : "Ramuan MP",
    slot: kind, grade: "common", price: kind === "potion_hp" ? 30 : 25, qty,
  });
}

// ---------- Pemain simulasi & chat dunia ----------
export interface SimPlayerDef { name: string; classId: ClassId; level: number; guild: string }
export const SIM_PLAYERS: SimPlayerDef[] = [
  { name: "RakaPratama", classId: "knight", level: 24, guild: "Nusantara" },
  { name: "SintaMage", classId: "mage", level: 31, guild: "KristalBintang" },
  { name: "BayuArcher", classId: "archer", level: 18, guild: "Nusantara" },
  { name: "DewiShadow", classId: "assassin", level: 27, guild: "Bayangan" },
  { name: "GilangTank", classId: "knight", level: 12, guild: "-" },
  { name: "PutriAyu", classId: "mage", level: 9, guild: "-" },
  { name: "FajarSniper", classId: "archer", level: 35, guild: "KristalBintang" },
  { name: "RizkyAssa", classId: "assassin", level: 7, guild: "-" },
];

export const CHAT_LINES: { name: string; text: string }[] = [
  { name: "RakaPratama", text: "gas party Golem Kristal, butuh mage satu lagi" },
  { name: "SintaMage", text: "jual tongkat rare murah, cek Pasar Valdoria ya" },
  { name: "BayuArcher", text: "ada yang mau bantu quest goblin? susah sendiri wkwk" },
  { name: "DewiShadow", text: "pajak market 5% kerasa juga, untung guild cuma 3%" },
  { name: "GilangTank", text: "kapan raid 10 orang chapter 1 dibuka?" },
  { name: "PutriAyu", text: "hidden class Penjaga Kristal gimana cara bukanya??" },
  { name: "FajarSniper", text: "baru naik lv35, upgrade class berikutnya lv40 semangat" },
  { name: "RizkyAssa", text: "slime kristal lucu tapi sakit juga ya" },
  { name: "RakaPratama", text: "karavan guild berangkat 10 menit lagi, yang mau ikut kumpul di gerbang" },
  { name: "SintaMage", text: "ingat ya di sini ga ada healer, bawa ramuan yang banyak" },
  { name: "DewiShadow", text: "secret boss katanya cuma bisa dikalahkan sekali selamanya, beneran?" },
  { name: "BayuArcher", text: "no pay to win itu yang bikin betah main di sini" },
  { name: "GilangTank", text: "kota tiap zona aman, enak buat AFK bentar" },
  { name: "PutriAyu", text: "pecahan Kristal Bintang laku dijual berapa ya?" },
  { name: "FajarSniper", text: "world boss 20 orang nanti pasti rame banget" },
  { name: "RizkyAssa", text: "ada guild yang open member? baru main nih" },
];

export const CHAT_REPLIES = [
  "siap, gas!",
  "wkwk bener banget",
  "kumpul di plaza kota aja",
  "nanti party bareng ya",
  "semangat levelingnya!",
  "cek quest dari Kepala Desa Aldric dulu",
];

// ---------- Albion-style: you are what you wear ----------
export const CLASS_WEAPON: Record<ClassId, WeaponType> = {
  knight: "sword", mage: "staff", archer: "bow", assassin: "dagger",
};
export const CLASS_ARMOR: Record<ClassId, ArmorType> = {
  knight: "plate", mage: "cloth", archer: "leather", assassin: "leather",
};
export const WEAPON_CLASS: Record<WeaponType, ClassId> = {
  sword: "knight", staff: "mage", bow: "archer", dagger: "assassin",
};
export const WEAPONS: Record<WeaponType, { label: string; icon: string; range: number; atkMult: number; speedMult: number; critBonus: number; desc: string }> = {
  sword: { label: "Pedang & Perisai", icon: "⚔️", range: 92, atkMult: 1.0, speedMult: 1.0, critBonus: 0, desc: "Skill Knight: tebasan perisai, lompatan, benteng kristal." },
  staff: { label: "Tongkat Sihir", icon: "🪄", range: 305, atkMult: 1.12, speedMult: 0.97, critBonus: 0.02, desc: "Skill Mage: bola api, nova beku, cahaya penyembuh (tanpa Healer)." },
  bow: { label: "Busur", icon: "🏹", range: 335, atkMult: 1.02, speedMult: 1.08, critBonus: 0.08, desc: "Skill Archer: panah beruntun, hujan panah, langkah angin." },
  dagger: { label: "Belati", icon: "🗡️", range: 82, atkMult: 1.08, speedMult: 1.14, critBonus: 0.14, desc: "Skill Assassin: tusukan bayangan, racun, menghilang." },
};
export const ARMORS: Record<ArmorType, { label: string; icon: string; defMult: number; hpMult: number; atkMult: number; speedMult: number; desc: string }> = {
  plate: { label: "Zirah Pelat", icon: "🛡️", defMult: 1.6, hpMult: 1.25, atkMult: 0.94, speedMult: 0.94, desc: "Tank: DEF & HP besar, serangan/gerak sedikit lambat." },
  cloth: { label: "Jubah Kain", icon: "🧥", defMult: 0.6, hpMult: 0.9, atkMult: 1.18, speedMult: 1.0, desc: "Caster: damage terbesar, pertahanan tipis." },
  leather: { label: "Zirah Kulit", icon: "🥋", defMult: 1.0, hpMult: 1.0, atkMult: 1.05, speedMult: 1.09, desc: "Seimbang & lincah untuk DPS fisik." },
};
export function weaponSkills(wt: WeaponType): SkillDef[] {
  return classDef(WEAPON_CLASS[wt]).skills;
}

// ---------- Material, refining, crafting ----------
export const MAT = {
  ore: "Bijih Besi", wood: "Kayu Kristal", shard: "Pecahan Kristal", herb: "Herba Kristal",
  bar: "Batangan Besi", plank: "Papan Kayu", pure: "Kristal Murni",
} as const;
export const MAT_ICON: Record<string, string> = {
  "Bijih Besi": "⛏️", "Kayu Kristal": "🪵", "Pecahan Kristal": "💠", "Herba Kristal": "🌿",
  "Batangan Besi": "🧱", "Papan Kayu": "🪚", "Kristal Murni": "🔷",
};
export const MAT_PRICE: Record<string, number> = {
  "Bijih Besi": 14, "Kayu Kristal": 12, "Pecahan Kristal": 26, "Herba Kristal": 20,
  "Batangan Besi": 52, "Papan Kayu": 44, "Kristal Murni": 110,
};
export function materialItem(name: string, qty: number): Item {
  return makeItem({ name, slot: "material", grade: "common", price: MAT_PRICE[name] ?? 15, qty, icon: MAT_ICON[name] });
}

export interface Recipe {
  id: string; kind: "refine" | "craft"; name: string; icon: string;
  inputs: { name: string; qty: number }[];
  outputDesc: string; fameNode: string; fame: number; requireNode?: string;
}
export const RECIPES: Recipe[] = [
  { id: "r_bar", kind: "refine", name: "Lebur Batangan Besi", icon: "🧱", inputs: [{ name: MAT.ore, qty: 3 }], outputDesc: "1× Batangan Besi", fameNode: "refine", fame: 14 },
  { id: "r_plank", kind: "refine", name: "Gergaji Papan Kayu", icon: "🪚", inputs: [{ name: MAT.wood, qty: 3 }], outputDesc: "1× Papan Kayu", fameNode: "refine", fame: 14 },
  { id: "r_pure", kind: "refine", name: "Murnikan Kristal", icon: "🔷", inputs: [{ name: MAT.shard, qty: 3 }], outputDesc: "1× Kristal Murni", fameNode: "refine2", fame: 20, requireNode: "refine" },
  { id: "c_sword", kind: "craft", name: "Pedang Besi Tier 2", icon: "⚔️", inputs: [{ name: MAT.bar, qty: 2 }, { name: MAT.plank, qty: 1 }], outputDesc: "Senjata pedang ATK +16 (skill Knight)", fameNode: "craft", fame: 26 },
  { id: "c_staff", kind: "craft", name: "Tongkat Kristal Tier 2", icon: "🪄", inputs: [{ name: MAT.plank, qty: 2 }, { name: MAT.pure, qty: 1 }], outputDesc: "Senjata tongkat ATK +18 (skill Mage)", fameNode: "craft", fame: 26 },
  { id: "c_bow", kind: "craft", name: "Busur Kristal Tier 2", icon: "🏹", inputs: [{ name: MAT.plank, qty: 3 }, { name: MAT.shard, qty: 1 }], outputDesc: "Senjata busur ATK +17 (skill Archer)", fameNode: "craft", fame: 26 },
  { id: "c_dagger", kind: "craft", name: "Belati Besi Tier 2", icon: "🗡️", inputs: [{ name: MAT.bar, qty: 2 }], outputDesc: "Senjata belati ATK +17 (skill Assassin)", fameNode: "craft", fame: 26 },
  { id: "c_plate", kind: "craft", name: "Zirah Pelat Tier 2", icon: "🛡️", inputs: [{ name: MAT.bar, qty: 3 }], outputDesc: "Armor pelat DEF +9 HP +60", fameNode: "craft", fame: 26 },
  { id: "c_cloth", kind: "craft", name: "Jubah Kristal Tier 2", icon: "🧥", inputs: [{ name: MAT.plank, qty: 1 }, { name: MAT.pure, qty: 1 }], outputDesc: "Armor kain DEF +4 HP +35, damage naik", fameNode: "craft", fame: 26 },
  { id: "c_leather", kind: "craft", name: "Zirah Kulit Tier 2", icon: "🥋", inputs: [{ name: MAT.plank, qty: 2 }, { name: MAT.bar, qty: 1 }], outputDesc: "Armor kulit DEF +6 HP +45, lincah", fameNode: "craft", fame: 26 },
  { id: "c_potion", kind: "craft", name: "Ramuan HP ×3", icon: "🧪", inputs: [{ name: MAT.herb, qty: 2 }], outputDesc: "3× Ramuan HP dari herba pulau", fameNode: "craft", fame: 16 },
  { id: "c_sword3", kind: "craft", name: "Pedang Kristal Bintang Tier 3", icon: "🌟", inputs: [{ name: MAT.bar, qty: 3 }, { name: MAT.pure, qty: 2 }], outputDesc: "Senjata pedang Rare ATK +30", fameNode: "craft2", fame: 40, requireNode: "craft" },
  { id: "c_staff3", kind: "craft", name: "Tongkat Bintang Tier 3", icon: "🌟", inputs: [{ name: MAT.plank, qty: 3 }, { name: MAT.pure, qty: 2 }], outputDesc: "Senjata tongkat Rare ATK +32", fameNode: "craft2", fame: 40, requireNode: "craft" },
];

// ---------- Destiny Board ----------
export interface DestinyNode {
  id: string; branch: "combat" | "gathering" | "refining" | "crafting";
  name: string; icon: string; desc: string; fameNeed: number; bonus: string;
}
export const DESTINY_NODES: DestinyNode[] = [
  { id: "combat", branch: "combat", name: "Petarung Valdoria", icon: "⚔️", desc: "Fame dari mengalahkan monster & rival.", fameNeed: 120, bonus: "+8% ATK permanen" },
  { id: "combat2", branch: "combat", name: "Pemburu Boss", icon: "👑", desc: "Fame besar dari mini boss, dungeon & zona merah.", fameNeed: 260, bonus: "+10% HP & +5% kritikal" },
  { id: "gather", branch: "gathering", name: "Pengumpul Sumber Daya", icon: "⛏️", desc: "Fame dari gathering bijih, kayu, kristal.", fameNeed: 100, bonus: "Hasil gathering +1 tiap node" },
  { id: "gather2", branch: "gathering", name: "Penambang Kristal", icon: "💠", desc: "Gathering di zona kuning/merah memberi fame lebih besar.", fameNeed: 240, bonus: "Gathering kristal hasil dobel" },
  { id: "refine", branch: "refining", name: "Pelebur & Penggergaji", icon: "🔥", desc: "Fame dari refining bijih & kayu.", fameNeed: 80, bonus: "Membuka refining Kristal Murni" },
  { id: "refine2", branch: "refining", name: "Ahli Kristal", icon: "🔷", desc: "Fame dari memurnikan kristal.", fameNeed: 160, bonus: "Refining berpeluang hasil dobel 25%" },
  { id: "craft", branch: "crafting", name: "Pandai Besi Valdoria", icon: "🔨", desc: "Fame dari crafting gear Tier 2 & ramuan.", fameNeed: 100, bonus: "Membuka crafting Tier 3 Rare" },
  { id: "craft2", branch: "crafting", name: "Master Crafting", icon: "🌟", desc: "Fame dari crafting Tier 3.", fameNeed: 200, bonus: "Gear hasil craft +20% stat" },
];
export const BRANCH_LABEL: Record<DestinyNode["branch"], string> = {
  combat: "Combat", gathering: "Gathering", refining: "Refining", crafting: "Crafting",
};
