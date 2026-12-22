// Mesin game Valdoria Online (prototipe): dunia top-down canvas,
// combat real-time, quest, inventory, mini boss, pemain & chat simulasi.
import {
ARMORS, CHAT_LINES, CHAT_REPLIES, CLASS_ARMOR, CLASS_WEAPON, DESTINY_NODES, ENEMIES,
LEVEL_CAP, MARKET_TAX, MAT, MAT_PRICE, QUESTS, RECIPES, SIM_PLAYERS, WEAPONS,
classDef, makeItem, materialItem, potionItem, rollEquipment, weaponSkills, xpNeed,
type ArmorType, type ClassId, type Item, type Progress, type WeaponType,
} from "./data";

export const WORLD_W = 3400;
export const WORLD_H = 2350;
export const YELLOW_X = 1780; // Reruntuhan Bintang: zona kuning
export const RED_X = 2620; // Tanah Merah Kristal: zona merah full-loot (simulasi)
export const DUNGEON = { x: 350, y: 1880, w: 900, h: 400 };
export const PORTAL = { x: 2120, y: 790 };
export const CITY = { x: 110, y: 400, w: 800, h: 900 };
export const PLAZA = { x: 510, y: 880 };

export interface ChatMsg { id: number; name: string; text: string; kind: "world" | "system" | "self" }
export interface Toast { id: number; text: string }

interface Enemy {
  id: number; kind: string; x: number; y: number; homeX: number; homeY: number;
  hp: number; maxHp: number; alive: boolean; respawnAt: number;
  attackCd: number; wanderT: number; tx: number; ty: number;
  slowUntil: number; poisonDps: number; poisonUntil: number;
  flash: number; walkPhase: number; facing: number; aggro: boolean; slamCd: number;
}
interface SimPlayer {
  name: string; classId: ClassId; level: number; guild: string;
  x: number; y: number; tx: number; ty: number; waitT: number;
  walkPhase: number; facing: number; attackAnim: number; attackT: number;
}
export interface Npc { id: string; name: string; role: string; x: number; y: number; color: string; hair: string }
interface Projectile {
  x: number; y: number; vx: number; vy: number; targetId: number;
  dmg: number; crit: boolean; kind: string; color: string; aoe: number; life: number; poison: boolean;
}
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; size: number; grav: number }
interface Floater { x: number; y: number; text: string; color: string; life: number; big: boolean }
interface Ring { x: number; y: number; r: number; maxR: number; life: number; maxLife: number; color: string }
interface Decor { kind: string; x: number; y: number; s: number; seed: number }
interface Building { x: number; y: number; w: number; h: number; roof: string; wall: string; label: string }

export interface Game {
  name: string; classId: ClassId; title: string;
  level: number; xp: number; gold: number; hp: number; mp: number;
  x: number; y: number; facing: number; walkPhase: number; moving: boolean;
  attackCd: number; attackAnim: number; skillCds: number[];
  shield: number; shieldUntil: number; speedUntil: number; critUntil: number;
  invisUntil: number; guaranteedCrit: boolean; hurtFlash: number;
  kills: number; bossKills: number; playSeconds: number;
  questIndex: number; questProgress: number; questState: "available" | "active" | "ready";
  inventory: Item[]; equipment: { weapon: Item | null; armor: Item | null; accessory: Item | null };
  enemies: Enemy[]; sims: SimPlayer[]; npcs: Npc[];
  projectiles: Projectile[]; particles: Particle[]; floaters: Floater[]; rings: Ring[];
  decor: Decor[]; buildings: Building[]; speckles: { x: number; y: number; s: number; c: string }[];
  chat: ChatMsg[]; toasts: Toast[];
  banner: { title: string; sub: string; until: number } | null;
  zone: string; time: number; nextChatAt: number; chatIdx: number;
  replyAt: number; replyFrom: string;
  moveTarget: { x: number; y: number } | null;
  bossSlam: { x: number; y: number; r: number; at: number } | null;
  dead: boolean; deadUntil: number;
  camX: number; camY: number;
  // Albion-style
  destiny: Record<string, number>;
  mountOwned: boolean; mounted: boolean;
  dungeonClears: number;
  islandCrops: number[]; islandStorage: Item[];
  gatherNodes: GatherNode[];
  market: Record<string, number>; marketT: number;
  redConfirmed: boolean; pendingRedWarning: boolean;
  dungeon: { active: boolean; wave: number } | null;
  gatherCd: number;
}
export interface GatherNode {
  id: number; kind: "ore" | "wood" | "crystal";
  x: number; y: number; amount: number; maxAmount: number; respawnAt: number;
}

let seq = 1;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const dist = (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// RNG deterministik untuk dekorasi agar dunia konsisten tiap sesi.
function seeded(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export function inCity(x: number, y: number): boolean {
  return x > CITY.x && x < CITY.x + CITY.w && y > CITY.y && y < CITY.y + CITY.h;
}
export function zoneOf(x: number, y = 880): string {
  if (y > DUNGEON.y - 60) return "Dungeon: Gua Kristal";
  if (x < CITY.x + CITY.w) return "Kota Valdoria";
  if (x < YELLOW_X) return "Hutan Kristal";
  if (x < RED_X) return "Reruntuhan Bintang";
  return "Tanah Merah Kristal";
}
export type ZoneKind = "blue" | "yellow" | "red" | "dungeon";
export function zoneKind(x: number, y = 880): ZoneKind {
  if (y > DUNGEON.y - 60) return "dungeon";
  if (x < YELLOW_X) return "blue";
  if (x < RED_X) return "yellow";
  return "red";
}
export const ZONE_LABEL: Record<ZoneKind, string> = {
  blue: "🔵 Zona Biru — aman",
  yellow: "🟡 Zona Kuning — PvP knockdown, loot aman",
  red: "🔴 Zona Merah — FULL LOOT!",
  dungeon: "🕳️ Dungeon instanced",
};

export function currentWeaponType(g: Game): WeaponType {
  const w = g.equipment.weapon;
  if (w?.weaponType) return w.weaponType;
  if (w) {
    if (/tongkat/i.test(w.name)) return "staff";
    if (/busur/i.test(w.name)) return "bow";
    if (/belati/i.test(w.name)) return "dagger";
    if (/pedang/i.test(w.name)) return "sword";
  }
  return CLASS_WEAPON[g.classId];
}
export function currentArmorType(g: Game): ArmorType {
  return g.equipment.armor?.armorType ?? CLASS_ARMOR[g.classId];
}
export function currentSkills(g: Game) {
  return weaponSkills(currentWeaponType(g));
}
export function destinyUnlocked(g: Game, nodeId: string): boolean {
  const node = DESTINY_NODES.find((n) => n.id === nodeId);
  if (!node) return false;
  return (g.destiny[nodeId] ?? 0) >= node.fameNeed;
}
export function addFame(g: Game, nodeId: string, amount: number) {
  const node = DESTINY_NODES.find((n) => n.id === nodeId);
  if (!node) return;
  const before = g.destiny[nodeId] ?? 0;
  if (before >= node.fameNeed) return;
  const after = Math.min(node.fameNeed, before + amount);
  g.destiny[nodeId] = after;
  floater(g, g.x, g.y - 84, `+${amount} Fame ${node.name}`, "#c4b5fd");
  if (after >= node.fameNeed) {
    showBanner(g, "Destiny Board Terbuka!", `${node.icon} ${node.name} — ${node.bonus}`);
    toast(g, `Destiny Board: ${node.name} terbuka! ${node.bonus}`);
    addChat(g, "Sistem", `${g.name} membuka node Destiny Board "${node.name}".`, "system");
    burst(g, g.x, g.y - 24, "#c4b5fd", 36, 190);
  }
}

export function stats(g: Game) {
  const c = classDef(g.classId);
  const wt = currentWeaponType(g);
  const at = currentArmorType(g);
  const wDef = WEAPONS[wt];
  const aDef = ARMORS[at];
  const eq = [g.equipment.weapon, g.equipment.armor, g.equipment.accessory];
  const eqAtk = eq.reduce((s, i) => s + (i?.atk ?? 0), 0);
  const eqDef = eq.reduce((s, i) => s + (i?.def ?? 0), 0);
  const eqHp = eq.reduce((s, i) => s + (i?.hp ?? 0), 0);
  const lv = g.level - 1;
  const atkBonus = destinyUnlocked(g, "combat") ? 1.08 : 1;
  const hpBonus = destinyUnlocked(g, "combat2") ? 1.1 : 1;
  return {
    maxHp: Math.round((c.baseHp + lv * 26 + eqHp) * aDef.hpMult * hpBonus),
    maxMp: Math.round(c.baseMp + lv * 9),
    atk: Math.round((c.baseAtk + lv * 3.2 + eqAtk) * wDef.atkMult * aDef.atkMult * atkBonus),
    def: Math.round((c.baseDef + lv * 1.1 + eqDef) * aDef.defMult),
    crit: c.crit + wDef.critBonus + (destinyUnlocked(g, "combat2") ? 0.05 : 0) + (g.time < g.critUntil ? 0.25 : 0),
    speed: c.speed * wDef.speedMult * aDef.speedMult
      * (g.mounted ? 1.65 : 1)
      * (g.time < g.speedUntil ? 1.35 : 1) * (g.time < g.invisUntil ? 1.2 : 1),
    range: wDef.range,
  };
}

function buildWorld(): Pick<Game, "decor" | "buildings" | "speckles" | "enemies" | "sims" | "npcs" | "gatherNodes"> {
  const rnd = seeded(20261220);
  const decor: Decor[] = [];
  // Hutan Kristal: pohon + kristal
  for (let i = 0; i < 150; i++) {
    const x = 960 + rnd() * 820, y = 60 + rnd() * 1580;
    if (Math.abs(y - 880) < 90) continue; // jalur utama
    decor.push({ kind: rnd() < 0.16 ? "crystal" : "tree", x, y, s: 0.8 + rnd() * 0.7, seed: rnd() });
  }
  // Reruntuhan: pilar + batu + kristal
  for (let i = 0; i < 80; i++) {
    const x = 1820 + rnd() * 720, y = 60 + rnd() * 1580;
    if (Math.abs(y - 880) < 80) continue;
    const r = rnd();
    decor.push({ kind: r < 0.3 ? "pillar" : r < 0.55 ? "crystal" : r < 0.8 ? "rock" : "deadtree", x, y, s: 0.8 + rnd() * 0.8, seed: rnd() });
  }
  // Tanah Merah: pohon mati + kristal merah + batu
  for (let i = 0; i < 70; i++) {
    const x = RED_X + 40 + rnd() * 720, y = 60 + rnd() * 1580;
    if (Math.abs(y - 880) < 80) continue;
    const r = rnd();
    decor.push({ kind: r < 0.4 ? "deadtree" : r < 0.7 ? "rock" : "crystal", x, y, s: 0.9 + rnd() * 0.8, seed: rnd() });
  }
  // Kota: lampu, pohon kota, bunga
  for (let i = 0; i < 26; i++) {
    decor.push({ kind: "lamp", x: 170 + rnd() * 680, y: 460 + rnd() * 780, s: 1, seed: rnd() });
  }
  for (let i = 0; i < 40; i++) {
    decor.push({ kind: rnd() < 0.5 ? "flower" : "tuft", x: 140 + rnd() * 740, y: 430 + rnd() * 840, s: 0.7 + rnd() * 0.6, seed: rnd() });
  }
  for (let i = 0; i < 220; i++) {
    decor.push({ kind: rnd() < 0.6 ? "tuft" : "flower", x: 40 + rnd() * 2520, y: 40 + rnd() * 1620, s: 0.6 + rnd() * 0.7, seed: rnd() });
  }

  const buildings: Building[] = [
    { x: 215, y: 500, w: 190, h: 140, roof: "#8a4b2f", wall: "#e8dcc4", label: "Penginapan Bintang" },
    { x: 640, y: 500, w: 200, h: 140, roof: "#5b4a8a", wall: "#e2d8f0", label: "Menara Sihir" },
    { x: 215, y: 1010, w: 190, h: 140, roof: "#2f6e5e", wall: "#dcead9", label: "Pasar Valdoria" },
    { x: 640, y: 1010, w: 200, h: 140, roof: "#8a2f3a", wall: "#f0dcd4", label: "Balai Guild" },
    { x: 215, y: 730, w: 130, h: 110, roof: "#6e5a2f", wall: "#eadfc0", label: "Pandai Besi" },
    { x: 700, y: 730, w: 130, h: 110, roof: "#2f5e8a", wall: "#d8e6f0", label: "Apotek Ramuan" },
  ];

  const speckles: Game["speckles"] = [];
  for (let i = 0; i < 900; i++) {
    speckles.push({ x: rnd() * WORLD_W, y: rnd() * WORLD_H, s: 2 + rnd() * 5, c: rnd() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.05)" });
  }

  const spawn = (kind: string, x: number, y: number): Enemy => {
    const d = ENEMIES[kind] as (typeof ENEMIES)[string];
    return {
      id: seq++, kind, x, y, homeX: x, homeY: y, hp: d.hp, maxHp: d.hp,
      alive: true, respawnAt: 0, attackCd: 0, wanderT: rand(0, 3), tx: x, ty: y,
      slowUntil: 0, poisonDps: 0, poisonUntil: 0, flash: 0, walkPhase: rand(0, 6),
      facing: 1, aggro: false, slamCd: 6,
    };
  };
  const enemies: Enemy[] = [];
  const spots: [string, number, number][] = [
    ["slime", 1080, 700], ["slime", 1150, 1020], ["slime", 1250, 560], ["slime", 1320, 1150],
    ["slime", 1420, 760], ["slime", 1180, 1300], ["slime", 1500, 420], ["slime", 1050, 1250],
    ["goblin", 1380, 950], ["goblin", 1480, 620], ["goblin", 1560, 1080], ["goblin", 1640, 780],
    ["goblin", 1450, 1350], ["goblin", 1680, 480], ["goblin", 1330, 300],
    ["wolf", 1720, 1150], ["wolf", 1850, 700], ["wolf", 1950, 1250], ["wolf", 2050, 950], ["wolf", 1880, 350],
    ["skeleton", 2050, 600], ["skeleton", 2150, 1100], ["skeleton", 2250, 800], ["skeleton", 2350, 1250],
    ["skeleton", 2450, 650], ["skeleton", 2000, 1450], ["skeleton", 2400, 300],
    ["golem", 2300, 460],
    // Zona kuning: rival PvP simulasi
    ["rival", 1980, 1050], ["rival", 2280, 1150], ["rival", 2480, 700],
    // Zona merah: raider PvP simulasi + monster kuat, reward tinggi
    ["raider", 2820, 760], ["raider", 3050, 1050], ["raider", 3250, 620],
    ["skeleton", 2880, 1250], ["wolf", 2980, 420], ["skeleton", 3180, 1350],
    ["cultist", 2750, 1150], ["cultist", 3120, 850],
  ];
  for (const [k, x, y] of spots) enemies.push(spawn(k, x, y));

  const sims: SimPlayer[] = SIM_PLAYERS.map((s, i) => ({
    ...s,
    x: 350 + (i % 4) * 130 + rand(-30, 30), y: 780 + Math.floor(i / 4) * 200 + rand(-30, 30),
    tx: PLAZA.x, ty: PLAZA.y, waitT: rand(0, 4), walkPhase: rand(0, 6), facing: 1,
    attackAnim: 0, attackT: rand(2, 6),
  }));

  const npcs: Npc[] = [
    { id: "aldric", name: "Kepala Desa Aldric", role: "Pemberi Quest", x: 575, y: 905, color: "#7a4a21", hair: "#d8d8d8" },
    { id: "mira", name: "Mira", role: "Merchant Pasar", x: 415, y: 965, color: "#2f6e5e", hair: "#3a2415" },
    { id: "bram", name: "Bram", role: "Penjaga Gerbang", x: 855, y: 825, color: "#4a5568", hair: "#1c1c22" },
  ];

  const gatherNodes: GatherNode[] = [];
  const gSpots: [GatherNode["kind"], number, number][] = [
    ["wood", 1080, 520], ["wood", 1240, 1180], ["wood", 1460, 500], ["wood", 1600, 1250],
    ["ore", 1180, 820], ["ore", 1520, 980], ["ore", 1360, 1420],
    ["crystal", 1620, 700], ["crystal", 1700, 1120],
    ["ore", 1920, 620], ["ore", 2200, 1280], ["crystal", 2050, 420], ["crystal", 2400, 1080],
    ["wood", 1980, 1420], ["ore", 2520, 520],
    ["crystal", 2780, 560], ["crystal", 3080, 1240], ["ore", 2920, 980], ["ore", 3220, 760],
    ["wood", 2850, 1400], ["crystal", 3300, 1080],
  ];
  for (const [kind, x, y] of gSpots) {
    gatherNodes.push({ id: seq++, kind, x, y, amount: 3, maxAmount: 3, respawnAt: 0 });
  }

  return { decor, buildings, speckles, enemies, sims, npcs, gatherNodes };
}

export function createGame(progress: Progress | null, name: string, classId: ClassId): Game {
  const world = buildWorld();
  const g: Game = {
    name: progress?.name ?? name,
    classId: progress?.classId ?? classId,
    title: progress?.title ?? "",
    level: progress?.level ?? 1,
    xp: progress?.xp ?? 0,
    gold: progress?.gold ?? 100,
    hp: 1, mp: 1,
    x: progress?.x ?? PLAZA.x, y: progress?.y ?? PLAZA.y + 60,
    facing: 1, walkPhase: 0, moving: false,
    attackCd: 0, attackAnim: 0, skillCds: [0, 0, 0],
    shield: 0, shieldUntil: 0, speedUntil: 0, critUntil: 0,
    invisUntil: 0, guaranteedCrit: false, hurtFlash: 0,
    kills: progress?.kills ?? 0, bossKills: progress?.bossKills ?? 0,
    playSeconds: progress?.playSeconds ?? 0,
    questIndex: progress?.questIndex ?? 0,
    questProgress: progress?.questProgress ?? 0,
    questState: progress?.questState ?? "available",
    inventory: progress?.inventory ?? [potionItem("potion_hp", 5), potionItem("potion_mp", 3)],
    equipment: progress?.equipment ?? {
      weapon: makeItem({ name: `${classDef(classId).weaponName} Latihan`, slot: "weapon", atk: 4, price: 20, weaponType: CLASS_WEAPON[classId], tier: 1 }),
      armor: null, accessory: null,
    },
    ...world,
    projectiles: [], particles: [], floaters: [], rings: [],
    chat: [], toasts: [],
    banner: null, zone: zoneOf(progress?.x ?? PLAZA.x),
    time: 0, nextChatAt: 5, chatIdx: Math.floor(Math.random() * CHAT_LINES.length),
    replyAt: 0, replyFrom: "",
    moveTarget: null, bossSlam: null,
    dead: false, deadUntil: 0, camX: PLAZA.x, camY: PLAZA.y,
    destiny: { ...(progress?.destiny ?? {}) },
    mountOwned: progress?.mountOwned ?? false, mounted: false,
    dungeonClears: progress?.dungeonClears ?? 0,
    islandCrops: progress?.islandCrops?.length ? [...progress.islandCrops] : [0, 0, 0, 0, 0, 0],
    islandStorage: progress?.islandStorage ?? [],
    market: {}, marketT: 0,
    redConfirmed: false, pendingRedWarning: false,
    dungeon: null, gatherCd: 0,
  };
  for (const name of Object.keys(MAT_PRICE)) g.market[name] = rand(0.85, 1.2);
  const st = stats(g);
  g.hp = clamp(progress?.hp ?? st.maxHp, 1, st.maxHp);
  g.mp = clamp(progress?.mp ?? st.maxMp, 0, st.maxMp);
  g.camX = g.x; g.camY = g.y;
  addChat(g, "Sistem", `Selamat datang di Valdoria Online, ${g.name}! Kamu adalah apa yang kamu pakai — ganti senjata untuk ganti skill. Bicara dengan Kepala Desa Aldric (tanda !) untuk quest pertamamu.`, "system");
  addChat(g, "Sistem", "Prototipe single-player ala sandbox MMORPG: Destiny Board, gathering→refining→crafting, market, zona biru/kuning/merah. Pemain lain & PvP adalah simulasi; multiplayer server asli tahap berikutnya.", "system");
  showBanner(g, "Kota Valdoria", "Zona aman · Kota awal Chapter 1");
  return g;
}

export function toProgress(g: Game): Progress {
  return {
    name: g.name, classId: g.classId, level: g.level, xp: Math.floor(g.xp),
    gold: Math.floor(g.gold), hp: Math.max(1, Math.round(g.hp)), mp: Math.round(g.mp),
    x: Math.round(g.x), y: Math.round(g.y), kills: g.kills, bossKills: g.bossKills,
    questIndex: g.questIndex, questProgress: g.questProgress, questState: g.questState,
    inventory: g.inventory.slice(0, 60), equipment: g.equipment,
    title: g.title, playSeconds: Math.floor(g.playSeconds),
    destiny: g.destiny, mountOwned: g.mountOwned, dungeonClears: g.dungeonClears,
    islandCrops: g.islandCrops, islandStorage: g.islandStorage.slice(0, 60),
  };
}

export function addChat(g: Game, name: string, text: string, kind: ChatMsg["kind"]) {
  g.chat.push({ id: seq++, name, text, kind });
  if (g.chat.length > 60) g.chat.splice(0, g.chat.length - 60);
}
export function toast(g: Game, text: string) {
  g.toasts.push({ id: seq++, text });
  if (g.toasts.length > 4) g.toasts.shift();
}
export function showBanner(g: Game, title: string, sub: string) {
  g.banner = { title, sub, until: g.time + 3.2 };
}
function floater(g: Game, x: number, y: number, text: string, color: string, big = false) {
  g.floaters.push({ x: x + rand(-8, 8), y, text, color, life: 1.1, big });
}
function burst(g: Game, x: number, y: number, color: string, n: number, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = rand(speed * 0.3, speed);
    g.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rand(0.35, 0.8), maxLife: 0.8, color, size: rand(2, 4.5), grav: 160 });
  }
}

// ---------- Combat ----------
function nearestEnemy(g: Game, maxDist: number): Enemy | null {
  let best: Enemy | null = null, bd = maxDist;
  for (const e of g.enemies) {
    if (!e.alive) continue;
    const d = dist(g.x, g.y, e.x, e.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function damageEnemy(g: Game, e: Enemy, raw: number, crit: boolean) {
  if (!e.alive) return;
  const d = ENEMIES[e.kind] as (typeof ENEMIES)[string];
  const amount = Math.max(1, Math.round(raw * rand(0.9, 1.12) - d.def));
  e.hp -= amount;
  e.flash = 0.15;
  e.aggro = true;
  floater(g, e.x, e.y - d.radius - 14, crit ? `${amount}!` : `${amount}`, crit ? "#fbbf24" : "#ffffff", crit);
  burst(g, e.x, e.y - 10, crit ? "#fbbf24" : "#fca5a5", crit ? 10 : 5, 110);
  if (e.hp <= 0) killEnemy(g, e);
}

function killEnemy(g: Game, e: Enemy) {
  const d = ENEMIES[e.kind] as (typeof ENEMIES)[string];
  e.alive = false; e.aggro = false;
  e.respawnAt = e.y > DUNGEON.y - 60 ? Infinity : g.time + (d.boss ? 90 : 14);
  g.kills++;
  burst(g, e.x, e.y - 12, d.boss ? "#38bdf8" : "#a7f3d0", d.boss ? 60 : 16, d.boss ? 240 : 150);
  g.rings.push({ x: e.x, y: e.y, r: 6, maxR: d.boss ? 190 : 70, life: 0.5, maxLife: 0.5, color: d.boss ? "#38bdf8" : "#a7f3d0" });
  const gold = Math.round(rand(d.gold[0], d.gold[1]));
  g.gold += gold;
  floater(g, e.x, e.y - 44, `+${gold} Silver`, "#e2e8f0");
  gainXp(g, d.xp);
  const zk = zoneKind(e.x, e.y);
  addFame(g, "combat", d.boss ? 60 : zk === "red" ? 26 : zk === "yellow" ? 16 : 10);
  if (d.boss || zk === "red") addFame(g, "combat2", d.boss ? 80 : 30);
  // Drop
  const roll = Math.random();
  if (d.boss) {
    g.bossKills++;
    const item = rollEquipment(g.classId, "epic", g.level);
    addToInventory(g, item);
    toast(g, `Mini Boss tumbang! Drop Epic: ${item.name}`);
    addChat(g, "Sistem", `${g.name} mengalahkan Golem Kristal, mini boss Reruntuhan Bintang!`, "system");
    addToInventory(g, potionItem("potion_hp", 3));
  } else if (roll < 0.16) {
    const grade = e.kind === "skeleton" && Math.random() < 0.35 ? "rare" : Math.random() < 0.22 ? "rare" : "common";
    const item = rollEquipment(g.classId, grade, Math.max(g.level, d.level));
    addToInventory(g, item);
    toast(g, `Drop: ${item.name} (${grade === "rare" ? "Rare" : "Common"})`);
  } else if (roll < 0.34) {
    addToInventory(g, potionItem(Math.random() < 0.65 ? "potion_hp" : "potion_mp", 1));
    floater(g, g.x, g.y - 56, "+Ramuan", "#fda4af");
  } else if (roll < 0.5) {
    addToInventory(g, materialItem(MAT.shard, 1));
    floater(g, g.x, g.y - 56, "+Pecahan Kristal", "#7dd3fc");
  }
  // Quest
  if (g.questState === "active") {
    const q = QUESTS[Math.min(g.questIndex, QUESTS.length - 1)] as (typeof QUESTS)[number];
    if (q.targetKind === "any" || q.targetKind === e.kind) {
      g.questProgress = Math.min(q.count, g.questProgress + 1);
      if (g.questProgress >= q.count) {
        g.questState = "ready";
        toast(g, `Quest selesai: ${q.title} — kembali ke ${q.giver}!`);
        addChat(g, "Sistem", `Quest "${q.title}" selesai. Kembali ke ${q.giver} di Kota Valdoria.`, "system");
      } else {
        toast(g, `${q.objective}: ${g.questProgress}/${q.count}`);
      }
    }
  }
}

function gainXp(g: Game, amount: number) {
  if (g.level >= LEVEL_CAP) return;
  g.xp += amount;
  floater(g, g.x, g.y - 70, `+${amount} XP`, "#86efac");
  while (g.level < LEVEL_CAP && g.xp >= xpNeed(g.level)) {
    g.xp -= xpNeed(g.level);
    g.level++;
    const st = stats(g);
    g.hp = st.maxHp; g.mp = st.maxMp;
    burst(g, g.x, g.y - 20, "#fde68a", 42, 200);
    g.rings.push({ x: g.x, y: g.y, r: 8, maxR: 120, life: 0.7, maxLife: 0.7, color: "#fde68a" });
    showBanner(g, `LEVEL UP! Lv${g.level}`, levelUpNote(g));
    addChat(g, "Sistem", `${g.name} naik ke level ${g.level}!`, "system");
    for (const s of currentSkills(g)) {
      if (s.unlockLevel === g.level) toast(g, `Skill baru terbuka: ${s.name} ${s.icon}`);
    }
  }
}
function levelUpNote(g: Game): string {
  if (g.level === 20 || g.level === 40 || g.level === 60) return "Class upgrade terbuka! (tahap berikutnya)";
  return `HP & MP pulih penuh · Cap Lv${LEVEL_CAP}`;
}

function damagePlayer(g: Game, raw: number) {
  if (g.dead || inCity(g.x, g.y)) return;
  let amount = Math.max(1, Math.round(raw * rand(0.85, 1.15) - stats(g).def * 0.7));
  if (g.time < g.shieldUntil && g.shield > 0) {
    const absorbed = Math.min(g.shield, amount);
    g.shield -= absorbed; amount -= absorbed;
    floater(g, g.x, g.y - 62, `Perisai -${absorbed}`, "#7dd3fc");
    if (amount <= 0) return;
  }
  g.hp -= amount;
  g.hurtFlash = 0.25;
  floater(g, g.x, g.y - 62, `-${amount}`, "#f87171", true);
  burst(g, g.x, g.y - 16, "#f87171", 6, 100);
  if (g.hp <= 0) {
    g.dead = true; g.deadUntil = g.time + 2.4; g.hp = 0; g.mounted = false;
    const zk = zoneKind(g.x, g.y);
    if (zk === "red") {
      // Full-loot (simulasi, versi ramah prototipe): kehilangan sebagian
      // material/loot di tas, equipment yang terpasang tetap aman.
      const lost: string[] = [];
      g.inventory = g.inventory.filter((item) => {
        if (item.slot === "material" || item.slot === "potion_hp" || item.slot === "potion_mp") {
          const lose = Math.ceil(item.qty / 2);
          lost.push(`${item.name} ×${lose}`);
          item.qty -= lose;
          return item.qty > 0;
        }
        return true;
      });
      showBanner(g, "💀 Mati di Zona Merah — Full Loot!", lost.length ? `Loot dirampas: ${lost.join(", ")}. Equipment terpasang tetap aman.` : "Tidak ada loot yang dirampas. Equipment terpasang tetap aman.");
      addChat(g, "Sistem", `${g.name} mati di Zona Merah dan kehilangan sebagian loot tasnya (full-loot simulasi).`, "system");
      toast(g, lost.length ? `Full-loot: kehilangan ${lost.join(", ")}` : "Full-loot: tasmu kosong, tidak ada yang hilang");
    } else if (zk === "yellow") {
      showBanner(g, "Knockdown di Zona Kuning", "Kamu hanya pingsan — loot & equipment aman, tidak ada yang hilang.");
      addChat(g, "Sistem", `${g.name} knockdown di Zona Kuning (loot aman).`, "system");
    } else {
      showBanner(g, "Kamu Tumbang", "Kristal Bintang memulangkanmu ke Kota Valdoria…");
      addChat(g, "Sistem", `${g.name} tumbang dan dipulangkan ke kota.`, "system");
    }
    g.dungeon = null;
    for (const e of g.enemies) e.aggro = false;
  }
}

export function basicAttack(g: Game) {
  if (g.dead || g.attackCd > 0) return;
  if (g.mounted) { toast(g, "Turun dari mount dulu untuk menyerang (tombol 🐴)"); return; }
  const st = stats(g);
  const wt = currentWeaponType(g);
  g.attackCd = wt === "dagger" ? 0.34 : wt === "bow" ? 0.4 : 0.46;
  g.attackAnim = 0.28;
  const target = nearestEnemy(g, st.range + 70);
  if (target) g.facing = target.x >= g.x ? 1 : -1;
  const crit = g.guaranteedCrit || Math.random() < st.crit;
  const dmg = st.atk * (crit ? (g.guaranteedCrit ? 2.4 : 1.7) : 1);
  g.guaranteedCrit = false;
  if (g.time < g.invisUntil) g.invisUntil = 0;
  if (st.range > 120) {
    // Jarak jauh: proyektil
    const tx = target ? target.x : g.x + g.facing * 260;
    const ty = target ? target.y - 14 : g.y - 14;
    const d = Math.max(1, dist(g.x, g.y - 26, tx, ty));
    const spd = 560;
    g.projectiles.push({
      x: g.x + g.facing * 16, y: g.y - 26,
      vx: ((tx - g.x) / d) * spd, vy: ((ty - (g.y - 26)) / d) * spd,
      targetId: target?.id ?? -1, dmg, crit,
      kind: wt === "staff" ? "magic" : "arrow",
      color: wt === "staff" ? "#38bdf8" : "#fde68a",
      aoe: 0, life: 1.1, poison: false,
    });
  } else if (target && dist(g.x, g.y, target.x, target.y) <= st.range + 46) {
    damageEnemy(g, target, dmg, crit);
  }
}

export function useSkill(g: Game, idx: number): string | null {
  if (g.dead) return null;
  if (g.mounted) return "Turun dari mount dulu untuk memakai skill";
  const skill = currentSkills(g)[idx];
  if (!skill) return null;
  if (g.level < skill.unlockLevel) return `${skill.name} terbuka di Lv${skill.unlockLevel}`;
  if ((g.skillCds[idx] ?? 0) > 0) return `${skill.name} masih cooldown`;
  if (g.mp < skill.mp) return "MP tidak cukup — minum Ramuan MP";
  const st = stats(g);
  g.mp -= skill.mp;
  g.skillCds[idx] = skill.cooldown;
  g.attackAnim = 0.4;
  const target = nearestEnemy(g, 460);
  if (target) g.facing = target.x >= g.x ? 1 : -1;

  switch (skill.id) {
    case "shield_slash": {
      g.rings.push({ x: g.x, y: g.y, r: 10, maxR: 130, life: 0.4, maxLife: 0.4, color: "#93c5fd" });
      for (const e of g.enemies) {
        if (e.alive && dist(g.x, g.y, e.x, e.y) < 135) {
          e.slowUntil = g.time + 2.5;
          damageEnemy(g, e, st.atk * 1.5, Math.random() < st.crit);
        }
      }
      break;
    }
    case "vanguard_leap": {
      if (target) { g.x = target.x - g.facing * 46; g.y = target.y + 10; }
      g.rings.push({ x: g.x, y: g.y, r: 10, maxR: 150, life: 0.5, maxLife: 0.5, color: "#fca5a5" });
      burst(g, g.x, g.y, "#d6c9a8", 22, 180);
      for (const e of g.enemies) {
        if (e.alive && dist(g.x, g.y, e.x, e.y) < 150) damageEnemy(g, e, st.atk * 1.9, Math.random() < st.crit);
      }
      break;
    }
    case "crystal_bastion": {
      g.shield = Math.round(st.maxHp * 0.35);
      g.shieldUntil = g.time + 8;
      g.hp = Math.min(st.maxHp, g.hp + st.maxHp * 0.15);
      g.rings.push({ x: g.x, y: g.y, r: 10, maxR: 80, life: 0.6, maxLife: 0.6, color: "#38bdf8" });
      floater(g, g.x, g.y - 70, "Benteng Kristal!", "#7dd3fc", true);
      break;
    }
    case "fireball": {
      const tx = target ? target.x : g.x + g.facing * 300;
      const ty = target ? target.y - 14 : g.y - 14;
      const d = Math.max(1, dist(g.x, g.y - 30, tx, ty));
      g.projectiles.push({
        x: g.x + g.facing * 18, y: g.y - 30,
        vx: ((tx - g.x) / d) * 480, vy: ((ty - (g.y - 30)) / d) * 480,
        targetId: target?.id ?? -1, dmg: st.atk * 2.1, crit: Math.random() < st.crit,
        kind: "fire", color: "#fb923c", aoe: 95, life: 1.2, poison: false,
      });
      break;
    }
    case "frost_nova": {
      g.rings.push({ x: g.x, y: g.y, r: 10, maxR: 175, life: 0.55, maxLife: 0.55, color: "#a5f3fc" });
      burst(g, g.x, g.y - 16, "#a5f3fc", 30, 220);
      for (const e of g.enemies) {
        if (e.alive && dist(g.x, g.y, e.x, e.y) < 180) {
          e.slowUntil = g.time + 3.5;
          damageEnemy(g, e, st.atk * 1.6, Math.random() < st.crit);
        }
      }
      break;
    }
    case "crystal_light": {
      const heal = Math.round(st.maxHp * 0.45);
      g.hp = Math.min(st.maxHp, g.hp + heal);
      g.mp = Math.min(st.maxMp, g.mp + st.maxMp * 0.25);
      burst(g, g.x, g.y - 24, "#fde68a", 30, 120);
      floater(g, g.x, g.y - 74, `+${heal} HP`, "#86efac", true);
      break;
    }
    case "triple_shot": {
      const baseA = target ? Math.atan2(target.y - 14 - (g.y - 26), target.x - g.x) : (g.facing > 0 ? 0 : Math.PI);
      for (const off of [-0.16, 0, 0.16]) {
        g.projectiles.push({
          x: g.x + g.facing * 16, y: g.y - 26,
          vx: Math.cos(baseA + off) * 620, vy: Math.sin(baseA + off) * 620,
          targetId: -1, dmg: st.atk * 1.05, crit: Math.random() < st.crit,
          kind: "arrow", color: "#fde68a", aoe: 0, life: 0.85, poison: false,
        });
      }
      break;
    }
    case "arrow_rain": {
      const cx = target ? target.x : g.x + g.facing * 240;
      const cy = target ? target.y : g.y;
      g.rings.push({ x: cx, y: cy, r: 10, maxR: 150, life: 0.7, maxLife: 0.7, color: "#fde68a" });
      for (let i = 0; i < 26; i++) {
        g.particles.push({
          x: cx + rand(-130, 130), y: cy + rand(-90, 40) - 130,
          vx: rand(-20, 20), vy: 420, life: rand(0.25, 0.45), maxLife: 0.45,
          color: "#fde68a", size: 2.4, grav: 0,
        });
      }
      for (const e of g.enemies) {
        if (e.alive && dist(cx, cy, e.x, e.y) < 155) damageEnemy(g, e, st.atk * 1.8, Math.random() < st.crit);
      }
      break;
    }
    case "wind_step": {
      g.speedUntil = g.time + 6;
      g.critUntil = g.time + 6;
      burst(g, g.x, g.y - 14, "#a7f3d0", 18, 130);
      floater(g, g.x, g.y - 70, "Langkah Angin!", "#a7f3d0", true);
      break;
    }
    case "shadow_strike": {
      if (target) {
        burst(g, g.x, g.y - 18, "#475569", 14, 120);
        g.x = target.x + (target.x >= g.x ? 44 : -44);
        g.y = target.y + 8;
        g.facing = target.x >= g.x ? 1 : -1;
        damageEnemy(g, target, st.atk * 2.5, true);
      } else {
        g.x += g.facing * 150;
        burst(g, g.x, g.y - 18, "#475569", 14, 120);
      }
      break;
    }
    case "venom": {
      const tx = target ? target.x : g.x + g.facing * 240;
      const ty = target ? target.y - 14 : g.y - 14;
      const d = Math.max(1, dist(g.x, g.y - 26, tx, ty));
      g.projectiles.push({
        x: g.x + g.facing * 16, y: g.y - 26,
        vx: ((tx - g.x) / d) * 580, vy: ((ty - (g.y - 26)) / d) * 580,
        targetId: target?.id ?? -1, dmg: st.atk * 1.2, crit: Math.random() < st.crit,
        kind: "venom", color: "#4ade80", aoe: 0, life: 1, poison: true,
      });
      break;
    }
    case "vanish": {
      g.invisUntil = g.time + 4;
      g.guaranteedCrit = true;
      burst(g, g.x, g.y - 18, "#64748b", 20, 110);
      floater(g, g.x, g.y - 70, "Menghilang…", "#cbd5e1", true);
      for (const e of g.enemies) e.aggro = false;
      break;
    }
  }
  return null;
}

export function usePotion(g: Game, kind: "potion_hp" | "potion_mp"): string | null {
  const item = g.inventory.find((i) => i.slot === kind && i.qty > 0);
  if (!item) return kind === "potion_hp" ? "Ramuan HP habis — beli di Merchant Mira" : "Ramuan MP habis — beli di Merchant Mira";
  const st = stats(g);
  if (kind === "potion_hp") {
    if (g.hp >= st.maxHp) return "HP sudah penuh";
    const heal = Math.round(st.maxHp * 0.45);
    g.hp = Math.min(st.maxHp, g.hp + heal);
    floater(g, g.x, g.y - 70, `+${heal} HP`, "#86efac", true);
    burst(g, g.x, g.y - 20, "#fda4af", 14, 90);
  } else {
    if (g.mp >= st.maxMp) return "MP sudah penuh";
    const restore = Math.round(st.maxMp * 0.5);
    g.mp = Math.min(st.maxMp, g.mp + restore);
    floater(g, g.x, g.y - 70, `+${restore} MP`, "#c4b5fd", true);
    burst(g, g.x, g.y - 20, "#c4b5fd", 14, 90);
  }
  item.qty--;
  if (item.qty <= 0) g.inventory = g.inventory.filter((i) => i.id !== item.id);
  return null;
}

export function addToInventory(g: Game, item: Item) {
  if (item.slot === "potion_hp" || item.slot === "potion_mp" || item.slot === "material") {
    const existing = g.inventory.find((i) => i.slot === item.slot && i.name === item.name);
    if (existing) { existing.qty += item.qty; return; }
  }
  if (g.inventory.length >= 40) { toast(g, "Tas penuh! Jual item ke Merchant Mira."); return; }
  g.inventory.push(item);
}

export function equipItem(g: Game, itemId: string) {
  const idx = g.inventory.findIndex((i) => i.id === itemId);
  const item = g.inventory[idx];
  if (!item || (item.slot !== "weapon" && item.slot !== "armor" && item.slot !== "accessory")) return;
  const current = g.equipment[item.slot];
  g.equipment[item.slot] = item;
  g.inventory.splice(idx, 1);
  if (current) g.inventory.push(current);
  const st = stats(g);
  g.hp = Math.min(g.hp, st.maxHp);
  if (item.slot === "weapon" && item.weaponType) {
    toast(g, `Memakai ${item.name} — skill berubah ke ${WEAPONS[item.weaponType].label}!`);
  } else if (item.slot === "armor" && item.armorType) {
    toast(g, `Memakai ${item.name} — ${ARMORS[item.armorType].label}: ${ARMORS[item.armorType].desc}`);
  } else {
    toast(g, `Memakai ${item.name}`);
  }
}
export function unequipItem(g: Game, slot: "weapon" | "armor" | "accessory") {
  const item = g.equipment[slot];
  if (!item) return;
  g.equipment[slot] = null;
  g.inventory.push(item);
  g.hp = Math.min(g.hp, stats(g).maxHp);
}
export function marketPrice(g: Game, item: Item): number {
  const mult = g.market[item.name] ?? 1;
  return Math.max(1, Math.round(item.price * mult));
}
export function sellItem(g: Game, itemId: string) {
  const idx = g.inventory.findIndex((i) => i.id === itemId);
  const item = g.inventory[idx];
  if (!item) return;
  const gross = marketPrice(g, item) * item.qty;
  const net = Math.floor(gross * (1 - MARKET_TAX));
  g.gold += net;
  // Supply naik -> harga turun (simulasi supply/demand)
  if (g.market[item.name] !== undefined) {
    g.market[item.name] = clamp((g.market[item.name] as number) * 0.94, 0.55, 1.9);
  }
  g.inventory.splice(idx, 1);
  toast(g, `Terjual ${item.name}: +${net} Silver (pajak pasar 5%)`);
}
export function buyPotion(g: Game, kind: "potion_hp" | "potion_mp"): string | null {
  const price = kind === "potion_hp" ? 30 : 25;
  if (g.gold < price) return "Silver tidak cukup";
  g.gold -= price;
  addToInventory(g, potionItem(kind, 1));
  toast(g, `Membeli ${kind === "potion_hp" ? "Ramuan HP" : "Ramuan MP"} (-${price} Silver)`);
  return null;
}

// ---------- Quest & NPC ----------
export function currentQuest(g: Game) {
  return QUESTS[Math.min(g.questIndex, QUESTS.length - 1)] as (typeof QUESTS)[number];
}
export function nearestNpc(g: Game): Npc | null {
  let best: Npc | null = null, bd = 125;
  for (const n of g.npcs) {
    const d = dist(g.x, g.y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
export function acceptQuest(g: Game) {
  const q = currentQuest(g);
  g.questState = "active";
  g.questProgress = 0;
  toast(g, `Quest diterima: ${q.title}`);
  addChat(g, "Sistem", `Quest baru: ${q.title} — ${q.objective} (${q.count}).`, "system");
}
export function turnInQuest(g: Game) {
  const q = currentQuest(g);
  g.gold += q.rewardGold;
  if (q.id === "q1") addToInventory(g, potionItem("potion_hp", 3));
  if (q.id === "q2") {
    const item = rollEquipment(g.classId, "rare", Math.max(3, g.level));
    item.slot = "weapon";
    item.name = `${classDef(g.classId).weaponName} Kristal Karavan`;
    item.atk = Math.max(item.atk, 14);
    item.def = 0;
    addToInventory(g, item);
  }
  if (q.id === "q3") {
    const item = rollEquipment(g.classId, "epic", Math.max(6, g.level));
    item.slot = "accessory";
    item.name = "Amulet Pecahan Bintang";
    addToInventory(g, item);
    g.title = "Penjaga Pecahan Bintang";
    showBanner(g, "Gelar Baru!", "Penjaga Pecahan Bintang");
    addChat(g, "Sistem", `${g.name} memperoleh gelar "Penjaga Pecahan Bintang"!`, "system");
  }
  gainXp(g, 60 + g.questIndex * 50);
  toast(g, `Quest selesai! +${q.rewardGold} Silver · ${q.rewardText}`);
  if (q.repeatable) {
    g.questState = "available";
    g.questProgress = 0;
  } else {
    g.questIndex = Math.min(g.questIndex + 1, QUESTS.length - 1);
    g.questState = "available";
    g.questProgress = 0;
  }
}

export function sendChat(g: Game, text: string) {
  const clean = text.trim().slice(0, 120);
  if (!clean) return;
  addChat(g, g.name, clean, "self");
  if (Math.random() < 0.6) {
    g.replyAt = g.time + rand(2, 5);
    g.replyFrom = (SIM_PLAYERS[Math.floor(Math.random() * SIM_PLAYERS.length)] as (typeof SIM_PLAYERS)[number]).name;
  }
}


// ---------- Albion-style systems ----------
export function nearestGatherNode(g: Game): GatherNode | null {
  let best: GatherNode | null = null, bd = 105;
  for (const n of g.gatherNodes) {
    if (n.amount <= 0) continue;
    const d = dist(g.x, g.y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
export const GATHER_LABEL: Record<GatherNode["kind"], string> = {
  ore: "⛏️ Tambang Bijih Besi", wood: "🪓 Tebang Kayu Kristal", crystal: "💠 Panen Pecahan Kristal",
};
export function gather(g: Game): string | null {
  if (g.dead) return null;
  if (g.mounted) return "Turun dari mount dulu untuk gathering";
  if (g.gatherCd > 0) return null;
  const node = nearestGatherNode(g);
  if (!node) return "Tidak ada node gathering di dekatmu";
  g.gatherCd = 0.9;
  g.attackAnim = 0.35;
  g.facing = node.x >= g.x ? 1 : -1;
  node.amount--;
  if (node.amount <= 0) node.respawnAt = g.time + 50;
  const zk = zoneKind(node.x, node.y);
  let qty = zk === "red" ? 4 : zk === "yellow" ? 3 : 2;
  if (destinyUnlocked(g, "gather")) qty += 1;
  if (node.kind === "crystal" && destinyUnlocked(g, "gather2")) qty *= 2;
  const matName = node.kind === "ore" ? MAT.ore : node.kind === "wood" ? MAT.wood : MAT.shard;
  addToInventory(g, materialItem(matName, qty));
  burst(g, node.x, node.y - 18, node.kind === "crystal" ? "#7dd3fc" : "#d6c9a8", 14, 120);
  floater(g, g.x, g.y - 66, `+${qty} ${matName}`, "#a7f3d0", true);
  addFame(g, "gather", zk === "red" ? 24 : zk === "yellow" ? 17 : 12);
  if (zk !== "blue") addFame(g, "gather2", zk === "red" ? 24 : 14);
  return null;
}

function countMat(g: Game, name: string): number {
  return g.inventory.filter((i) => i.slot === "material" && i.name === name)
    .reduce((sum, i) => sum + i.qty, 0);
}
function consumeMat(g: Game, name: string, qty: number) {
  let left = qty;
  for (const item of g.inventory) {
    if (left <= 0) break;
    if (item.slot === "material" && item.name === name) {
      const take = Math.min(item.qty, left);
      item.qty -= take; left -= take;
    }
  }
  g.inventory = g.inventory.filter((i) => i.qty > 0);
}
export function canCraft(g: Game, recipeId: string): boolean {
  const r = RECIPES.find((x) => x.id === recipeId);
  if (!r) return false;
  if (r.requireNode && !destinyUnlocked(g, r.requireNode)) return false;
  return r.inputs.every((i) => countMat(g, i.name) >= i.qty);
}
export function doRecipe(g: Game, recipeId: string): string | null {
  const r = RECIPES.find((x) => x.id === recipeId);
  if (!r) return null;
  if (r.requireNode && !destinyUnlocked(g, r.requireNode)) {
    const node = DESTINY_NODES.find((n) => n.id === r.requireNode);
    return `Terkunci: buka node Destiny Board "${node?.name}" dulu`;
  }
  for (const i of r.inputs) {
    if (countMat(g, i.name) < i.qty) return `Butuh ${i.qty}× ${i.name} (punya ${countMat(g, i.name)})`;
  }
  for (const i of r.inputs) consumeMat(g, i.name, i.qty);
  const master = destinyUnlocked(g, "craft2") ? 1.2 : 1;
  const mkWeapon = (name: string, wt: WeaponType, atk: number, grade: Item["grade"], tier: number) =>
    makeItem({ name, slot: "weapon", grade, atk: Math.round(atk * master), price: 60 * tier, weaponType: wt, tier });
  const mkArmor = (name: string, at: ArmorType, def: number, hp: number) =>
    makeItem({ name, slot: "armor", grade: "common", def: Math.round(def * master), hp: Math.round(hp * master), price: 150, armorType: at, tier: 2 });
  switch (r.id) {
    case "r_bar": case "r_plank": case "r_pure": {
      const out = r.id === "r_bar" ? MAT.bar : r.id === "r_plank" ? MAT.plank : MAT.pure;
      const qty = destinyUnlocked(g, "refine2") && Math.random() < 0.25 ? 2 : 1;
      addToInventory(g, materialItem(out, qty));
      toast(g, `Refining selesai: +${qty} ${out}${qty > 1 ? " (bonus Ahli Kristal!)" : ""}`);
      break;
    }
    case "c_sword": addToInventory(g, mkWeapon("Pedang Besi", "sword", 16, "common", 2)); break;
    case "c_staff": addToInventory(g, mkWeapon("Tongkat Kristal", "staff", 18, "common", 2)); break;
    case "c_bow": addToInventory(g, mkWeapon("Busur Kristal", "bow", 17, "common", 2)); break;
    case "c_dagger": addToInventory(g, mkWeapon("Belati Besi", "dagger", 17, "common", 2)); break;
    case "c_plate": addToInventory(g, mkArmor("Zirah Pelat Besi", "plate", 9, 60)); break;
    case "c_cloth": addToInventory(g, mkArmor("Jubah Kristal", "cloth", 4, 35)); break;
    case "c_leather": addToInventory(g, mkArmor("Zirah Kulit Kristal", "leather", 6, 45)); break;
    case "c_potion": addToInventory(g, potionItem("potion_hp", 3)); break;
    case "c_sword3": addToInventory(g, mkWeapon("Pedang Kristal Bintang", "sword", 30, "rare", 3)); break;
    case "c_staff3": addToInventory(g, mkWeapon("Tongkat Bintang", "staff", 32, "rare", 3)); break;
  }
  if (r.kind === "craft") toast(g, `Crafting selesai: ${r.name} masuk tas — pakai untuk ganti skill!`);
  addFame(g, r.fameNode, r.fame);
  burst(g, g.x, g.y - 24, "#fde68a", 16, 120);
  return null;
}

// Market kota: harga bergerak simulasi supply/demand pemain.
export interface MarketListing { id: string; name: string; icon: string; basePrice: number; desc: string }
export const MARKET_LISTINGS: MarketListing[] = [
  { id: "m_ore", name: MAT.ore, icon: "⛏️", basePrice: MAT_PRICE[MAT.ore] as number, desc: "Material refining batangan" },
  { id: "m_wood", name: MAT.wood, icon: "🪵", basePrice: MAT_PRICE[MAT.wood] as number, desc: "Material refining papan" },
  { id: "m_shard", name: MAT.shard, icon: "💠", basePrice: MAT_PRICE[MAT.shard] as number, desc: "Material kristal murni" },
  { id: "m_bar", name: MAT.bar, icon: "🧱", basePrice: MAT_PRICE[MAT.bar] as number, desc: "Hasil refining, bahan crafting" },
  { id: "m_plank", name: MAT.plank, icon: "🪚", basePrice: MAT_PRICE[MAT.plank] as number, desc: "Hasil refining, bahan crafting" },
  { id: "m_pure", name: MAT.pure, icon: "🔷", basePrice: MAT_PRICE[MAT.pure] as number, desc: "Bahan gear Tier 2-3" },
  { id: "m_sword", name: "Pedang Baja Pasar", icon: "⚔️", basePrice: 180, desc: "Senjata pedang Tier 2 — skill Knight" },
  { id: "m_staff", name: "Tongkat Pasar", icon: "🪄", basePrice: 190, desc: "Senjata tongkat Tier 2 — skill Mage" },
  { id: "m_bow", name: "Busur Pasar", icon: "🏹", basePrice: 185, desc: "Senjata busur Tier 2 — skill Archer" },
  { id: "m_dagger", name: "Belati Pasar", icon: "🗡️", basePrice: 185, desc: "Senjata belati Tier 2 — skill Assassin" },
  { id: "m_plate", name: "Zirah Pelat Pasar", icon: "🛡️", basePrice: 210, desc: "Armor pelat Tier 2 — tank" },
  { id: "m_cloth", name: "Jubah Pasar", icon: "🧥", basePrice: 190, desc: "Armor kain Tier 2 — caster" },
  { id: "m_leather", name: "Zirah Kulit Pasar", icon: "🥋", basePrice: 200, desc: "Armor kulit Tier 2 — lincah" },
];
export function listingPrice(g: Game, l: MarketListing): number {
  return Math.max(1, Math.round(l.basePrice * (g.market[l.name] ?? 1)));
}
export function buyListing(g: Game, listingId: string): string | null {
  const l = MARKET_LISTINGS.find((x) => x.id === listingId);
  if (!l) return null;
  const price = listingPrice(g, l);
  if (g.gold < price) return `Silver tidak cukup (butuh ${price})`;
  g.gold -= price;
  // Demand naik -> harga naik
  g.market[l.name] = clamp((g.market[l.name] ?? 1) * 1.06, 0.55, 1.9);
  if (l.id.startsWith("m_") && (MAT_PRICE[l.name] !== undefined)) {
    addToInventory(g, materialItem(l.name, 1));
  } else if (l.id === "m_sword") addToInventory(g, makeItem({ name: l.name, slot: "weapon", grade: "common", atk: 15, price: 150, weaponType: "sword", tier: 2 }));
  else if (l.id === "m_staff") addToInventory(g, makeItem({ name: l.name, slot: "weapon", grade: "common", atk: 17, price: 160, weaponType: "staff", tier: 2 }));
  else if (l.id === "m_bow") addToInventory(g, makeItem({ name: l.name, slot: "weapon", grade: "common", atk: 16, price: 155, weaponType: "bow", tier: 2 }));
  else if (l.id === "m_dagger") addToInventory(g, makeItem({ name: l.name, slot: "weapon", grade: "common", atk: 16, price: 155, weaponType: "dagger", tier: 2 }));
  else if (l.id === "m_plate") addToInventory(g, makeItem({ name: l.name, slot: "armor", grade: "common", def: 8, hp: 55, price: 170, armorType: "plate", tier: 2 }));
  else if (l.id === "m_cloth") addToInventory(g, makeItem({ name: l.name, slot: "armor", grade: "common", def: 4, hp: 32, price: 155, armorType: "cloth", tier: 2 }));
  else if (l.id === "m_leather") addToInventory(g, makeItem({ name: l.name, slot: "armor", grade: "common", def: 6, hp: 42, price: 165, armorType: "leather", tier: 2 }));
  toast(g, `Membeli ${l.name} (-${price} Silver) — cek tas untuk memakai`);
  return null;
}

export const MOUNT_PRICE = 500;
export function buyMount(g: Game): string | null {
  if (g.mountOwned) return "Kamu sudah punya Kuda Kristal";
  if (g.gold < MOUNT_PRICE) return `Silver tidak cukup (mount ${MOUNT_PRICE} Silver)`;
  g.gold -= MOUNT_PRICE;
  g.mountOwned = true;
  toast(g, "🐴 Kuda Kristal dibeli! Tekan tombol mount untuk naik/turun (+65% kecepatan)");
  return null;
}
export function toggleMount(g: Game): string | null {
  if (!g.mountOwned) return `Belum punya mount — beli Kuda Kristal di Market (${MOUNT_PRICE} Silver)`;
  if (g.dungeon) return "Tidak bisa naik mount di dalam dungeon";
  g.mounted = !g.mounted;
  toast(g, g.mounted ? "🐴 Naik Kuda Kristal — kecepatan +65%, tidak bisa menyerang" : "Turun dari mount");
  return null;
}

// Pulau pribadi: plot tanam herba + storage aman dari full-loot.
export function plantCrop(g: Game, idx: number): string | null {
  if ((g.islandCrops[idx] ?? 0) > 0) return "Plot sudah ditanami";
  g.islandCrops[idx] = Date.now() + 60_000;
  toast(g, "🌱 Herba Kristal ditanam — panen dalam 60 detik");
  return null;
}
export function harvestCrop(g: Game, idx: number): string | null {
  const readyAt = g.islandCrops[idx] ?? 0;
  if (readyAt === 0) return "Plot kosong — tanam dulu";
  if (Date.now() < readyAt) return `Belum siap panen (${Math.ceil((readyAt - Date.now()) / 1000)} detik lagi)`;
  g.islandCrops[idx] = 0;
  addToInventory(g, materialItem(MAT.herb, 3));
  toast(g, "🌿 Panen: +3 Herba Kristal (craft Ramuan HP di menu Craft)");
  addFame(g, "gather", 10);
  return null;
}
export function depositToIsland(g: Game, itemId: string) {
  const idx = g.inventory.findIndex((i) => i.id === itemId);
  const item = g.inventory[idx];
  if (!item) return;
  g.inventory.splice(idx, 1);
  const existing = g.islandStorage.find((i) => i.slot === item.slot && i.name === item.name);
  if (existing && item.slot === "material") existing.qty += item.qty;
  else g.islandStorage.push(item);
  toast(g, `${item.name} disimpan di storage pulau (aman dari full-loot)`);
}
export function withdrawFromIsland(g: Game, itemId: string) {
  const idx = g.islandStorage.findIndex((i) => i.id === itemId);
  const item = g.islandStorage[idx];
  if (!item) return;
  g.islandStorage.splice(idx, 1);
  addToInventory(g, item);
  toast(g, `${item.name} diambil dari storage pulau`);
}

export function confirmRedZone(g: Game) {
  g.redConfirmed = true;
  g.pendingRedWarning = false;
  showBanner(g, "🔴 Tanah Merah Kristal", "Zona Merah FULL-LOOT — reward & fame tertinggi. Hati-hati raider!");
  toast(g, "Kamu memasuki Zona Merah. Mati = kehilangan sebagian loot tas!");
}
export function nearPortal(g: Game): boolean {
  return !g.dungeon && dist(g.x, g.y, PORTAL.x, PORTAL.y) < 130;
}
function spawnDungeonWave(g: Game, wave: number) {
  const cx = DUNGEON.x + DUNGEON.w / 2, cy = DUNGEON.y + DUNGEON.h / 2;
  const kinds: string[][] = [
    ["cultist", "cultist", "skeleton"],
    ["cultist", "skeleton", "skeleton", "wolf"],
    ["dungeonboss"],
  ];
  const list = kinds[Math.min(wave - 1, 2)] as string[];
  list.forEach((kind, i) => {
    const d = ENEMIES[kind] as (typeof ENEMIES)[string];
    const a = (i / list.length) * Math.PI * 2;
    g.enemies.push({
      id: seq++, kind, x: cx + Math.cos(a) * 260, y: cy + Math.sin(a) * 120,
      homeX: cx, homeY: cy, hp: d.hp, maxHp: d.hp, alive: true, respawnAt: Infinity,
      attackCd: 0, wanderT: 0, tx: cx, ty: cy, slowUntil: 0, poisonDps: 0, poisonUntil: 0,
      flash: 0, walkPhase: rand(0, 6), facing: -1, aggro: true, slamCd: 6,
    });
  });
  showBanner(g, `Dungeon Wave ${wave}/3`, wave === 3 ? "Boss: Penjaga Gua Kristal!" : "Kalahkan semua musuh untuk lanjut");
}
export function enterDungeon(g: Game): string | null {
  if (g.dungeon) return null;
  if (g.mounted) g.mounted = false;
  g.dungeon = { active: true, wave: 1 };
  g.x = DUNGEON.x + 90; g.y = DUNGEON.y + DUNGEON.h / 2;
  g.camX = g.x; g.camY = g.y; g.moveTarget = null;
  spawnDungeonWave(g, 1);
  addChat(g, "Sistem", `${g.name} memasuki Dungeon Gua Kristal (instanced, simulasi single-player).`, "system");
  return null;
}
export function exitDungeon(g: Game) {
  g.dungeon = null;
  g.enemies = g.enemies.filter((e) => e.y < DUNGEON.y - 60);
  g.x = PORTAL.x; g.y = PORTAL.y + 70;
  g.camX = g.x; g.camY = g.y; g.moveTarget = null;
  toast(g, "Keluar dari dungeon, kembali ke Reruntuhan Bintang");
}
function dungeonWaveCleared(g: Game) {
  if (!g.dungeon) return;
  const remaining = g.enemies.some((e) => e.alive && e.y > DUNGEON.y - 60);
  if (remaining) return;
  if (g.dungeon.wave < 3) {
    g.dungeon.wave++;
    spawnDungeonWave(g, g.dungeon.wave);
  } else {
    g.dungeonClears++;
    const lootSilver = Math.round(rand(400, 700));
    g.gold += lootSilver;
    const item = rollEquipment(g.classId, "rare", Math.max(6, g.level));
    addToInventory(g, item);
    addToInventory(g, materialItem(MAT.pure, 2));
    showBanner(g, "🏆 Dungeon Selesai!", `+${lootSilver} Silver · Drop Rare: ${item.name} · +2 Kristal Murni`);
    addChat(g, "Sistem", `${g.name} menyelesaikan Dungeon Gua Kristal! (total ${g.dungeonClears}×)`, "system");
    addFame(g, "combat2", 60);
    exitDungeon(g);
  }
}

// ---------- Update ----------
export interface Input { joyX: number; joyY: number; keys: Set<string> }

function collide(g: Game) {
  if (g.dungeon) {
    g.x = clamp(g.x, DUNGEON.x + 30, DUNGEON.x + DUNGEON.w - 30);
    g.y = clamp(g.y, DUNGEON.y + 40, DUNGEON.y + DUNGEON.h - 24);
    return;
  }
  g.x = clamp(g.x, 36, WORLD_W - 36);
  g.y = clamp(g.y, 60, 1700 - 30);
  const solids: { x: number; y: number; w: number; h: number }[] = [
    ...g.buildings.map((b) => ({ x: b.x, y: b.y + 26, w: b.w, h: b.h - 10 })),
    { x: PLAZA.x - 34, y: 560, w: 68, h: 130 }, // menara kristal
    { x: PLAZA.x - 52, y: PLAZA.y - 118, w: 104, h: 44 }, // air mancur
  ];
  for (const s of solids) {
    const nx = clamp(g.x, s.x, s.x + s.w), ny = clamp(g.y, s.y, s.y + s.h);
    const d = dist(g.x, g.y, nx, ny);
    if (d < 22 && d > 0.01) {
      g.x = nx + ((g.x - nx) / d) * 22;
      g.y = ny + ((g.y - ny) / d) * 22;
    } else if (d <= 0.01) {
      g.y = s.y + s.h + 22;
    }
  }
}

export function update(g: Game, dt: number, input: Input) {
  g.time += dt;
  g.playSeconds += dt;
  const st = stats(g);

  if (g.dead && g.time >= g.deadUntil) {
    g.dead = false;
    g.x = PLAZA.x; g.y = PLAZA.y + 60;
    g.hp = st.maxHp; g.mp = st.maxMp;
    toast(g, "Kamu hidup kembali di Kota Valdoria.");
  }

  // Gerak pemain
  let mx = input.joyX, my = input.joyY;
  if (input.keys.has("a") || input.keys.has("arrowleft")) mx -= 1;
  if (input.keys.has("d") || input.keys.has("arrowright")) mx += 1;
  if (input.keys.has("w") || input.keys.has("arrowup")) my -= 1;
  if (input.keys.has("s") || input.keys.has("arrowdown")) my += 1;
  if ((mx !== 0 || my !== 0) && !g.dead) {
    g.moveTarget = null;
    const len = Math.hypot(mx, my) || 1;
    g.x += (mx / len) * st.speed * dt;
    g.y += (my / len) * st.speed * dt;
    if (mx !== 0) g.facing = mx > 0 ? 1 : -1;
    g.moving = true;
  } else if (g.moveTarget && !g.dead) {
    const d = dist(g.x, g.y, g.moveTarget.x, g.moveTarget.y);
    if (d < 14) { g.moveTarget = null; g.moving = false; }
    else {
      g.x += ((g.moveTarget.x - g.x) / d) * st.speed * dt;
      g.y += ((g.moveTarget.y - g.y) / d) * st.speed * dt;
      g.facing = g.moveTarget.x >= g.x ? 1 : -1;
      g.moving = true;
    }
  } else {
    g.moving = false;
  }
  if (g.moving) g.walkPhase += dt * 11;
  collide(g);

  // Gerbang Zona Merah: peringatan dulu sebelum masuk
  if (!g.redConfirmed && g.x >= RED_X && g.y < DUNGEON.y - 60) {
    g.x = RED_X - 6;
    g.pendingRedWarning = true;
    g.moveTarget = null;
  }
  g.gatherCd = Math.max(0, g.gatherCd - dt);
  // Node gathering respawn
  for (const n of g.gatherNodes) {
    if (n.amount <= 0 && g.time >= n.respawnAt) n.amount = n.maxAmount;
  }
  // Harga market bergerak (simulasi supply/demand pemain lain)
  g.marketT -= dt;
  if (g.marketT <= 0) {
    g.marketT = 6;
    for (const k of Object.keys(g.market)) {
      g.market[k] = clamp((g.market[k] as number) * rand(0.96, 1.05), 0.55, 1.9);
    }
    for (const l of MARKET_LISTINGS) {
      if (g.market[l.name] === undefined) g.market[l.name] = rand(0.85, 1.2);
    }
  }
  if (g.dungeon) dungeonWaveCleared(g);

  // Zona & banner
  const zone = zoneOf(g.x, g.y);
  if (zone !== g.zone) {
    g.zone = zone;
    const zk = zoneKind(g.x, g.y);
    const sub = zone === "Kota Valdoria" ? "🔵 Zona Biru aman · HP/MP pulih cepat · Market & Pulau"
      : zone === "Hutan Kristal" ? "🔵 Zona Biru Lv1-4 · Gathering aman"
      : zone === "Reruntuhan Bintang" ? "🟡 Zona Kuning Lv4-8 · PvP knockdown (loot aman) · Portal Dungeon"
      : zone === "Tanah Merah Kristal" ? "🔴 Zona Merah FULL-LOOT · Reward & fame tertinggi"
      : "Dungeon instanced · 3 wave + boss";
    void zk;
    showBanner(g, zone, sub);
  }

  // Regen
  const city = inCity(g.x, g.y);
  if (!g.dead) {
    g.hp = Math.min(st.maxHp, g.hp + (city ? st.maxHp * 0.06 : st.maxHp * 0.006) * dt);
    g.mp = Math.min(st.maxMp, g.mp + (city ? st.maxMp * 0.1 : st.maxMp * 0.035) * dt);
  }
  g.attackCd = Math.max(0, g.attackCd - dt);
  g.attackAnim = Math.max(0, g.attackAnim - dt);
  g.hurtFlash = Math.max(0, g.hurtFlash - dt);
  g.skillCds = g.skillCds.map((c) => Math.max(0, c - dt));

  // Musuh
  for (const e of g.enemies) {
    const d = ENEMIES[e.kind] as (typeof ENEMIES)[string];
    if (!e.alive) {
      if (g.time >= e.respawnAt) {
        e.alive = true; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY; e.aggro = false;
        if (d.boss) addChat(g, "Sistem", "Golem Kristal muncul kembali di Reruntuhan Bintang!", "system");
      }
      continue;
    }
    e.flash = Math.max(0, e.flash - dt);
    e.attackCd = Math.max(0, e.attackCd - dt);
    if (e.poisonUntil > g.time && e.poisonDps > 0) {
      e.hp -= e.poisonDps * dt;
      if (Math.random() < dt * 3) floater(g, e.x, e.y - d.radius - 10, "racun", "#4ade80");
      if (e.hp <= 0) { killEnemy(g, e); continue; }
    }
    const pd = dist(e.x, e.y, g.x, g.y);
    const playerSafe = city || g.dead || g.time < g.invisUntil;
    if (!e.aggro && !playerSafe && pd < d.aggro) e.aggro = true;
    if (e.aggro && (playerSafe || dist(e.x, e.y, e.homeX, e.homeY) > 620)) {
      e.aggro = false;
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.2);
    }
    const slow = g.time < e.slowUntil ? 0.45 : 1;
    if (e.aggro && !playerSafe) {
      e.facing = g.x >= e.x ? 1 : -1;
      if (pd > d.radius + 34) {
        e.x += ((g.x - e.x) / pd) * d.speed * slow * dt;
        e.y += ((g.y - e.y) / pd) * d.speed * slow * dt;
        e.walkPhase += dt * 9;
      } else if (e.attackCd <= 0) {
        e.attackCd = d.boss ? 1.5 : 1.15;
        damagePlayer(g, d.atk);
      }
      // Slam mini boss
      if (d.boss) {
        e.slamCd -= dt;
        if (e.slamCd <= 0 && pd < 320 && !g.bossSlam) {
          e.slamCd = 7;
          g.bossSlam = { x: g.x, y: g.y, r: 150, at: g.time + 1.1 };
          toast(g, "Golem Kristal menghantam tanah — menjauh dari lingkaran merah!");
        }
      }
    } else {
      // Kembali / berkeliaran di sekitar rumah
      e.wanderT -= dt;
      if (e.wanderT <= 0) {
        e.wanderT = rand(2, 5);
        e.tx = e.homeX + rand(-110, 110);
        e.ty = e.homeY + rand(-110, 110);
      }
      const wd = dist(e.x, e.y, e.tx, e.ty);
      if (wd > 12) {
        e.x += ((e.tx - e.x) / wd) * d.speed * 0.35 * slow * dt;
        e.y += ((e.ty - e.y) / wd) * d.speed * 0.35 * slow * dt;
        e.facing = e.tx >= e.x ? 1 : -1;
        e.walkPhase += dt * 7;
      }
      if (e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03 * dt);
    }
    // Musuh tidak masuk kota
    if (inCity(e.x, e.y)) e.x = CITY.x + CITY.w + 30;
    e.x = clamp(e.x, 36, WORLD_W - 36);
    e.y = clamp(e.y, 60, WORLD_H - 30);
  }

  // Slam boss meledak
  if (g.bossSlam && g.time >= g.bossSlam.at) {
    const s = g.bossSlam;
    g.bossSlam = null;
    burst(g, s.x, s.y, "#fb923c", 40, 260);
    g.rings.push({ x: s.x, y: s.y, r: 10, maxR: s.r, life: 0.45, maxLife: 0.45, color: "#ef4444" });
    if (dist(g.x, g.y, s.x, s.y) < s.r) damagePlayer(g, 46);
  }

  // Proyektil
  for (const p of g.projectiles) {
    p.life -= dt;
    if (p.targetId >= 0) {
      const t = g.enemies.find((e) => e.id === p.targetId && e.alive);
      if (t) {
        const d = Math.max(1, dist(p.x, p.y, t.x, t.y - 14));
        const spd = Math.hypot(p.vx, p.vy);
        p.vx = ((t.x - p.x) / d) * spd;
        p.vy = ((t.y - 14 - p.y) / d) * spd;
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === "fire" || p.kind === "magic") {
      g.particles.push({ x: p.x, y: p.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.3, maxLife: 0.3, color: p.color, size: 3, grav: 0 });
    }
    for (const e of g.enemies) {
      if (!e.alive) continue;
      const d = ENEMIES[e.kind] as (typeof ENEMIES)[string];
      if (dist(p.x, p.y, e.x, e.y - 14) < d.radius + 12) {
        p.life = 0;
        if (p.aoe > 0) {
          burst(g, p.x, p.y, "#fb923c", 26, 210);
          g.rings.push({ x: p.x, y: p.y + 14, r: 8, maxR: p.aoe, life: 0.4, maxLife: 0.4, color: "#fb923c" });
          for (const e2 of g.enemies) {
            if (e2.alive && dist(p.x, p.y, e2.x, e2.y - 14) < p.aoe) damageEnemy(g, e2, p.dmg, p.crit);
          }
        } else {
          if (p.poison) { e.poisonDps = stats(g).atk * 0.55; e.poisonUntil = g.time + 5; }
          damageEnemy(g, e, p.dmg, p.crit);
        }
        break;
      }
    }
  }
  g.projectiles = g.projectiles.filter((p) => p.life > 0);

  // Pemain simulasi berkeliaran
  for (const s of g.sims) {
    s.attackAnim = Math.max(0, s.attackAnim - dt);
    s.attackT -= dt;
    if (s.attackT <= 0) { s.attackT = rand(3, 8); if (!inCity(s.x, s.y)) s.attackAnim = 0.3; }
    if (s.waitT > 0) { s.waitT -= dt; continue; }
    const d = dist(s.x, s.y, s.tx, s.ty);
    if (d < 20) {
      s.waitT = rand(1.5, 5);
      const toForest = Math.random() < 0.45;
      s.tx = toForest ? rand(1000, 1650) : rand(260, 800);
      s.ty = toForest ? rand(500, 1250) : rand(560, 1180);
    } else {
      const spd = classDef(s.classId).speed * 0.72;
      s.x += ((s.tx - s.x) / d) * spd * dt;
      s.y += ((s.ty - s.y) / d) * spd * dt;
      s.facing = s.tx >= s.x ? 1 : -1;
      s.walkPhase += dt * 10;
    }
  }

  // Chat dunia simulasi
  if (g.time >= g.nextChatAt) {
    g.nextChatAt = g.time + rand(7, 15);
    const line = CHAT_LINES[g.chatIdx % CHAT_LINES.length] as (typeof CHAT_LINES)[number];
    g.chatIdx++;
    addChat(g, line.name, line.text, "world");
  }
  if (g.replyAt > 0 && g.time >= g.replyAt) {
    g.replyAt = 0;
    addChat(g, g.replyFrom, CHAT_REPLIES[Math.floor(Math.random() * CHAT_REPLIES.length)] as string, "world");
  }

  // Efek
  for (const p of g.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const f of g.floaters) { f.life -= dt; f.y -= 42 * dt; }
  g.floaters = g.floaters.filter((f) => f.life > 0);
  for (const r of g.rings) { r.life -= dt; r.r = r.maxR * (1 - r.life / r.maxLife); }
  g.rings = g.rings.filter((r) => r.life > 0);

  // Kamera halus
  g.camX += (g.x - g.camX) * Math.min(1, dt * 6);
  g.camY += (g.y - g.camY) * Math.min(1, dt * 6);
}

// ---------- Render ----------
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function viewScale(w: number, h: number): number {
  return clamp(Math.min(w / 900, h / 560), 0.55, 1.15);
}

export function render(g: Game, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const scale = viewScale(w, h);
  const vw = w / scale, vh = h / scale;
  const camX = clamp(g.camX, vw / 2 - 60, WORLD_W - vw / 2 + 60);
  const camY = clamp(g.camY, vh / 2 - 60, WORLD_H - vh / 2 + 60);
  const ox = w / 2 - camX * scale, oy = h / 2 - camY * scale;
  const inView = (x: number, y: number, m = 160) =>
    x > camX - vw / 2 - m && x < camX + vw / 2 + m && y > camY - vh / 2 - m && y < camY + vh / 2 + m;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Tanah dasar per zona
  ctx.fillStyle = "#4a7c43";
  ctx.fillRect(camX - vw / 2 - 80, camY - vh / 2 - 80, vw + 160, vh + 160);
  ctx.fillStyle = "#3d6b3a"; // hutan lebih gelap
  ctx.fillRect(CITY.x + CITY.w, 0, 1780 - (CITY.x + CITY.w), WORLD_H);
  ctx.fillStyle = "#5c5a68"; // reruntuhan (zona kuning)
  ctx.fillRect(YELLOW_X, 0, RED_X - YELLOW_X, 1700);
  ctx.fillStyle = "rgba(234,179,8,0.10)";
  ctx.fillRect(YELLOW_X, 0, RED_X - YELLOW_X, 1700);
  ctx.fillStyle = "#4a2430"; // tanah merah (zona merah full-loot)
  ctx.fillRect(RED_X, 0, WORLD_W - RED_X, 1700);
  ctx.fillStyle = "rgba(220,38,38,0.13)";
  ctx.fillRect(RED_X, 0, WORLD_W - RED_X, 1700);
  ctx.fillStyle = "#6b6878";
  ctx.fillRect(YELLOW_X, 0, 26, 1700);
  // Garis batas zona merah
  ctx.fillStyle = "#dc2626";
  for (let y = 30; y < 1700; y += 90) ctx.fillRect(RED_X - 4, y, 8, 46);
  // Arena dungeon
  ctx.fillStyle = "#17141f";
  ctx.fillRect(0, 1700, WORLD_W, WORLD_H - 1700);
  ctx.fillStyle = "#2a2536";
  rr(ctx, DUNGEON.x, DUNGEON.y, DUNGEON.w, DUNGEON.h, 28); ctx.fill();
  ctx.strokeStyle = "#574b78"; ctx.lineWidth = 10;
  rr(ctx, DUNGEON.x, DUNGEON.y, DUNGEON.w, DUNGEON.h, 28); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.06)"; ctx.lineWidth = 2;
  for (let x = DUNGEON.x + 60; x < DUNGEON.x + DUNGEON.w; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, DUNGEON.y + 10); ctx.lineTo(x, DUNGEON.y + DUNGEON.h - 10); ctx.stroke();
  }
  for (let y = DUNGEON.y + 60; y < DUNGEON.y + DUNGEON.h; y += 60) {
    ctx.beginPath(); ctx.moveTo(DUNGEON.x + 10, y); ctx.lineTo(DUNGEON.x + DUNGEON.w - 10, y); ctx.stroke();
  }

  // Jalur utama timur-barat
  ctx.fillStyle = "#b59a6b";
  ctx.fillRect(0, 838, WORLD_W, 84);
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  ctx.fillRect(0, 838, WORLD_W, 6);
  ctx.fillRect(0, 916, WORLD_W, 6);
  // Jalur kota utara-selatan
  ctx.fillStyle = "#b59a6b";
  ctx.fillRect(PLAZA.x - 42, CITY.y, 84, CITY.h);

  // Area kota berbatu
  ctx.fillStyle = "#9a958c";
  rr(ctx, CITY.x, CITY.y, CITY.w, CITY.h, 36);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.14)";
  ctx.lineWidth = 2;
  for (let x = CITY.x + 40; x < CITY.x + CITY.w; x += 40) {
    if (!inView(x, camY, vw)) continue;
    ctx.beginPath(); ctx.moveTo(x, CITY.y + 8); ctx.lineTo(x, CITY.y + CITY.h - 8); ctx.stroke();
  }
  for (let y = CITY.y + 40; y < CITY.y + CITY.h; y += 40) {
    ctx.beginPath(); ctx.moveTo(CITY.x + 8, y); ctx.lineTo(CITY.x + CITY.w - 8, y); ctx.stroke();
  }
  // Plaza
  ctx.fillStyle = "#b3aa9c";
  ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, 190, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#d4a94e"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, 190, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, 130, 0, Math.PI * 2); ctx.stroke();
  // Tembok kota + gerbang
  ctx.strokeStyle = "#6e675e"; ctx.lineWidth = 14;
  rr(ctx, CITY.x, CITY.y, CITY.w, CITY.h, 36); ctx.stroke();
  ctx.fillStyle = "#b59a6b";
  ctx.fillRect(CITY.x + CITY.w - 10, 838, 20, 84); // lubang gerbang
  ctx.fillStyle = "#57504a";
  ctx.fillRect(CITY.x + CITY.w - 16, 806, 32, 40);
  ctx.fillRect(CITY.x + CITY.w - 16, 914, 32, 40);

  // Speckle tanah
  for (const s of g.speckles) {
    if (!inView(s.x, s.y, 20)) continue;
    ctx.fillStyle = s.c;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, Math.PI * 2); ctx.fill();
  }

  // Lingkaran slam boss (telegraph)
  if (g.bossSlam) {
    const s = g.bossSlam;
    const t = clamp(1 - (s.at - g.time) / 1.1, 0, 1);
    ctx.fillStyle = "rgba(239,68,68,0.22)";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(239,68,68,0.4)";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * t, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
  }
  // Penanda tap-to-move
  if (g.moveTarget) {
    const p = 8 + Math.sin(g.time * 8) * 3;
    ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(g.moveTarget.x, g.moveTarget.y, p + 8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#fde68a";
    ctx.beginPath(); ctx.arc(g.moveTarget.x, g.moveTarget.y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // Ring efek di tanah
  for (const r of g.rings) {
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = clamp(r.life / r.maxLife, 0, 1) * 0.85;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(1, r.r), 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Daftar gambar terurut Y
  type DrawItem = { y: number; fn: () => void };
  const items: DrawItem[] = [];

  for (const b of g.buildings) {
    if (!inView(b.x + b.w / 2, b.y + b.h / 2, 320)) continue;
    items.push({ y: b.y + b.h, fn: () => drawBuilding(ctx, b) });
  }
  // Menara kristal + air mancur
  items.push({ y: 700, fn: () => drawCrystalTower(ctx, g.time) });
  items.push({ y: PLAZA.y - 60, fn: () => drawFountain(ctx, g.time) });

  for (const d of g.decor) {
    if (!inView(d.x, d.y, 140)) continue;
    if (d.kind === "tuft" || d.kind === "flower") {
      drawSmallDecor(ctx, d);
    } else {
      items.push({ y: d.y, fn: () => drawDecor(ctx, d, g.time) });
    }
  }
  for (const n of g.gatherNodes) {
    if (!inView(n.x, n.y, 140)) continue;
    items.push({ y: n.y, fn: () => drawGatherNode(ctx, g, n) });
  }
  if (inView(PORTAL.x, PORTAL.y, 260)) {
    items.push({ y: PORTAL.y + 30, fn: () => drawPortal(ctx, g.time) });
  }
  for (const n of g.npcs) {
    items.push({ y: n.y, fn: () => drawNpc(ctx, g, n) });
  }
  for (const s of g.sims) {
    if (!inView(s.x, s.y)) continue;
    items.push({ y: s.y, fn: () => drawSim(ctx, s) });
  }
  for (const e of g.enemies) {
    if (!e.alive || !inView(e.x, e.y, 200)) continue;
    items.push({ y: e.y, fn: () => drawEnemy(ctx, g, e) });
  }
  items.push({ y: g.y, fn: () => drawPlayer(ctx, g) });

  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.fn();

  // Proyektil
  for (const p of g.projectiles) {
    if (p.kind === "arrow") {
      const a = Math.atan2(p.vy, p.vx);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
      ctx.strokeStyle = "#8a6b3f"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(11, 0); ctx.stroke();
      ctx.fillStyle = "#e5e7eb";
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(8, -4); ctx.lineTo(8, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f87171";
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-19, -5); ctx.lineTo(-17, 0); ctx.lineTo(-19, 5); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.kind === "fire" ? 17 : 13);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, p.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.kind === "fire" ? 17 : 13, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Partikel
  for (const p of g.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Angka damage
  ctx.textAlign = "center";
  for (const f of g.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.font = f.big ? "bold 25px system-ui, sans-serif" : "bold 17px system-ui, sans-serif";
    ctx.strokeStyle = "rgba(0,0,0,0.65)"; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Vignette + kilau luka
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(4,8,20,0.42)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  if (g.hurtFlash > 0) {
    ctx.fillStyle = `rgba(220,38,38,${Math.min(0.16, g.hurtFlash * 0.55)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (g.dead) {
    ctx.fillStyle = "rgba(5,5,16,0.55)";
    ctx.fillRect(0, 0, w, h);
  }
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number) {
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(x, y + 4, rx, rx * 0.36, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: Building) {
  shadow(ctx, b.x + b.w / 2, b.y + b.h, b.w * 0.52);
  ctx.fillStyle = b.wall;
  rr(ctx, b.x, b.y + 34, b.w, b.h - 34, 6); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = 2; ctx.stroke();
  // Atap
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(b.x - 12, b.y + 44);
  ctx.lineTo(b.x + b.w / 2, b.y - 26);
  ctx.lineTo(b.x + b.w + 12, b.y + 44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.stroke();
  // Pintu + jendela
  ctx.fillStyle = "#5a4028";
  rr(ctx, b.x + b.w / 2 - 17, b.y + b.h - 58, 34, 58, 12); ctx.fill();
  ctx.fillStyle = "#fde68a";
  for (const wx of [b.x + 26, b.x + b.w - 52]) {
    rr(ctx, wx, b.y + 62, 26, 30, 4); ctx.fill();
    ctx.strokeStyle = "#8a6b3f"; ctx.lineWidth = 2; ctx.stroke();
  }
  // Papan nama
  ctx.font = "bold 15px Georgia, serif";
  ctx.textAlign = "center";
  const tw = ctx.measureText(b.label).width + 22;
  ctx.fillStyle = "rgba(20,16,10,0.78)";
  rr(ctx, b.x + b.w / 2 - tw / 2, b.y + b.h + 6, tw, 24, 8); ctx.fill();
  ctx.fillStyle = "#f5e6c4";
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h + 23);
}

function drawCrystalTower(ctx: CanvasRenderingContext2D, time: number) {
  const x = PLAZA.x, baseY = 700;
  shadow(ctx, x, baseY, 66);
  ctx.fillStyle = "#7d766c";
  ctx.beginPath();
  ctx.moveTo(x - 46, baseY); ctx.lineTo(x - 30, baseY - 150);
  ctx.lineTo(x + 30, baseY - 150); ctx.lineTo(x + 46, baseY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#948c80";
  rr(ctx, x - 40, baseY - 168, 80, 24, 6); ctx.fill();
  // Kristal Bintang melayang
  const cy = baseY - 225 + Math.sin(time * 1.6) * 7;
  const glow = ctx.createRadialGradient(x, cy, 4, x, cy, 95);
  glow.addColorStop(0, "rgba(125,211,252,0.75)");
  glow.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, cy, 95, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7dd3fc";
  ctx.beginPath();
  ctx.moveTo(x, cy - 52); ctx.lineTo(x + 26, cy - 8); ctx.lineTo(x + 13, cy + 44);
  ctx.lineTo(x - 13, cy + 44); ctx.lineTo(x - 26, cy - 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.moveTo(x, cy - 52); ctx.lineTo(x + 13, cy - 6); ctx.lineTo(x, cy + 20); ctx.lineTo(x - 13, cy - 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, cy - 52); ctx.lineTo(x + 26, cy - 8); ctx.lineTo(x + 13, cy + 44);
  ctx.lineTo(x - 13, cy + 44); ctx.lineTo(x - 26, cy - 8); ctx.closePath(); ctx.stroke();
  ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(20,16,10,0.78)";
  rr(ctx, x - 78, baseY + 8, 156, 24, 8); ctx.fill();
  ctx.fillStyle = "#bae6fd";
  ctx.fillText("Menara Kristal Bintang", x, baseY + 25);
}

function drawFountain(ctx: CanvasRenderingContext2D, time: number) {
  const x = PLAZA.x, y = PLAZA.y - 78;
  shadow(ctx, x, y + 34, 58);
  ctx.fillStyle = "#8d877d";
  ctx.beginPath(); ctx.ellipse(x, y + 22, 58, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath(); ctx.ellipse(x, y + 18, 48, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#a8a29a";
  rr(ctx, x - 9, y - 34, 18, 54, 6); ctx.fill();
  ctx.fillStyle = "rgba(186,230,253,0.9)";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + time * 0.7;
    const r = 26 + Math.sin(time * 3 + i) * 6;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + 14 + Math.sin(a) * r * 0.36, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(x, y - 40 + Math.sin(time * 2.4) * 3, 7, 0, Math.PI * 2); ctx.fill();
}

function drawSmallDecor(ctx: CanvasRenderingContext2D, d: Decor) {
  if (d.kind === "tuft") {
    ctx.strokeStyle = "rgba(34,84,36,0.8)"; ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(d.x + i * 5, d.y);
      ctx.quadraticCurveTo(d.x + i * 8, d.y - 12 * d.s, d.x + i * 11, d.y - 17 * d.s);
      ctx.stroke();
    }
  } else {
    const colors = ["#f9a8d4", "#fde68a", "#fca5a5", "#c4b5fd"];
    ctx.fillStyle = colors[Math.floor(d.seed * 4) % 4] as string;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(i * 1.7) * 6, d.y + Math.sin(i * 1.7) * 4, 3.4 * d.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fef08a";
    ctx.beginPath(); ctx.arc(d.x, d.y, 2.6 * d.s, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDecor(ctx: CanvasRenderingContext2D, d: Decor, time: number) {
  const s = d.s;
  if (d.kind === "tree") {
    shadow(ctx, d.x, d.y, 30 * s);
    ctx.fillStyle = "#5a4028";
    rr(ctx, d.x - 6 * s, d.y - 34 * s, 12 * s, 36 * s, 5); ctx.fill();
    const greens = ["#2f6b33", "#37803d", "#43934a"];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i] as string;
      ctx.beginPath();
      ctx.arc(d.x + (i - 1) * 20 * s, d.y - (52 + (i === 1 ? 20 : 0)) * s, (30 - i * 3) * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath(); ctx.arc(d.x - 12 * s, d.y - 78 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
  } else if (d.kind === "deadtree") {
    shadow(ctx, d.x, d.y, 24 * s);
    ctx.strokeStyle = "#3f3a44"; ctx.lineWidth = 7 * s; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 4 * s, d.y - 62 * s); ctx.stroke();
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath(); ctx.moveTo(d.x + 2 * s, d.y - 42 * s); ctx.lineTo(d.x - 30 * s, d.y - 72 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d.x + 3 * s, d.y - 52 * s); ctx.lineTo(d.x + 34 * s, d.y - 84 * s); ctx.stroke();
    ctx.lineCap = "butt";
  } else if (d.kind === "crystal") {
    shadow(ctx, d.x, d.y, 20 * s);
    const pulse = 0.75 + Math.sin(time * 2 + d.seed * 9) * 0.25;
    const glow = ctx.createRadialGradient(d.x, d.y - 26 * s, 2, d.x, d.y - 26 * s, 52 * s);
    glow.addColorStop(0, `rgba(125,211,252,${0.5 * pulse})`);
    glow.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(d.x, d.y - 26 * s, 52 * s, 0, Math.PI * 2); ctx.fill();
    for (const [off, hh] of [[-14, 34], [0, 56], [14, 40]] as const) {
      ctx.fillStyle = off === 0 ? "#7dd3fc" : "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(d.x + (off - 9) * s, d.y);
      ctx.lineTo(d.x + off * s, d.y - hh * s);
      ctx.lineTo(d.x + (off + 9) * s, d.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 1.6; ctx.stroke();
    }
  } else if (d.kind === "pillar") {
    shadow(ctx, d.x, d.y, 26 * s);
    ctx.fillStyle = "#8f8b99";
    rr(ctx, d.x - 15 * s, d.y - 78 * s, 30 * s, 78 * s, 4); ctx.fill();
    ctx.fillStyle = "#a5a1b0";
    rr(ctx, d.x - 20 * s, d.y - 88 * s, 40 * s, 14 * s, 4); ctx.fill();
    rr(ctx, d.x - 20 * s, d.y - 12 * s, 40 * s, 12 * s, 4); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.2)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(d.x - 6 * s, d.y - 74 * s); ctx.lineTo(d.x - 6 * s, d.y - 14 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d.x + 7 * s, d.y - 74 * s); ctx.lineTo(d.x + 7 * s, d.y - 14 * s); ctx.stroke();
  } else if (d.kind === "rock") {
    shadow(ctx, d.x, d.y, 24 * s);
    ctx.fillStyle = "#76727f";
    ctx.beginPath();
    ctx.moveTo(d.x - 26 * s, d.y);
    ctx.lineTo(d.x - 14 * s, d.y - 26 * s);
    ctx.lineTo(d.x + 8 * s, d.y - 34 * s);
    ctx.lineTo(d.x + 26 * s, d.y - 12 * s);
    ctx.lineTo(d.x + 24 * s, d.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(d.x - 14 * s, d.y - 26 * s); ctx.lineTo(d.x + 8 * s, d.y - 34 * s);
    ctx.lineTo(d.x + 4 * s, d.y - 10 * s); ctx.lineTo(d.x - 10 * s, d.y - 8 * s);
    ctx.closePath(); ctx.fill();
  } else if (d.kind === "lamp") {
    shadow(ctx, d.x, d.y, 12);
    ctx.fillStyle = "#3f3a33";
    rr(ctx, d.x - 3, d.y - 52, 6, 52, 3); ctx.fill();
    const glow = ctx.createRadialGradient(d.x, d.y - 60, 2, d.x, d.y - 60, 44);
    glow.addColorStop(0, "rgba(253,224,171,0.8)");
    glow.addColorStop(1, "rgba(253,224,171,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(d.x, d.y - 60, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fde68a";
    rr(ctx, d.x - 8, d.y - 70, 16, 20, 5); ctx.fill();
    ctx.strokeStyle = "#3f3a33"; ctx.lineWidth = 2; ctx.stroke();
  }
}


function drawGatherNode(ctx: CanvasRenderingContext2D, g: Game, n: GatherNode) {
  const depleted = n.amount <= 0;
  ctx.save();
  if (depleted) ctx.globalAlpha = 0.35;
  shadow(ctx, n.x, n.y, 30);
  if (n.kind === "ore") {
    const grad = ctx.createLinearGradient(n.x, n.y - 52, n.x, n.y);
    grad.addColorStop(0, "#8b8fa3"); grad.addColorStop(1, "#4b4f63");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(n.x - 34, n.y); ctx.lineTo(n.x - 20, n.y - 40); ctx.lineTo(n.x + 4, n.y - 54);
    ctx.lineTo(n.x + 30, n.y - 30); ctx.lineTo(n.x + 34, n.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#d7b26a";
    for (const [ox, oy] of [[-14, -26], [6, -38], [16, -18], [-2, -14]] as const) {
      ctx.beginPath(); ctx.arc(n.x + ox, n.y + oy, 4.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (n.kind === "wood") {
    ctx.fillStyle = "#4a3421";
    rr(ctx, n.x - 8, n.y - 44, 16, 46, 6); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(n.x - 3, n.y - 40); ctx.lineTo(n.x - 3, n.y - 4); ctx.stroke();
    const layers: [number, number, string][] = [[-66, 46, "#1e4d2a"], [-96, 36, "#276636"], [-122, 25, "#32804a"]];
    for (const [oy, r, col] of layers) {
      const grad = ctx.createRadialGradient(n.x - r * 0.35, n.y + oy - r * 0.3, 4, n.x, n.y + oy, r);
      grad.addColorStop(0, col); grad.addColorStop(1, "#14331d");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(n.x, n.y + oy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath(); ctx.arc(n.x + 12, n.y - 92, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(n.x - 16, n.y - 66, 3.4, 0, Math.PI * 2); ctx.fill();
  } else {
    const pulse = 0.75 + Math.sin(g.time * 2.4 + n.id) * 0.25;
    const glow = ctx.createRadialGradient(n.x, n.y - 34, 2, n.x, n.y - 34, 70);
    glow.addColorStop(0, `rgba(125,211,252,${0.55 * pulse})`);
    glow.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(n.x, n.y - 34, 70, 0, Math.PI * 2); ctx.fill();
    for (const [off, hh, wdt] of [[-20, 44, 13], [0, 74, 17], [20, 54, 14]] as const) {
      const grad = ctx.createLinearGradient(n.x + off, n.y - hh, n.x + off, n.y);
      grad.addColorStop(0, "#e0f2fe"); grad.addColorStop(0.5, "#38bdf8"); grad.addColorStop(1, "#0369a1");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(n.x + off - wdt, n.y); ctx.lineTo(n.x + off, n.y - hh); ctx.lineTo(n.x + off + wdt, n.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#075985"; ctx.lineWidth = 1.8; ctx.stroke();
    }
  }
  ctx.restore();
  if (!depleted) {
    const bobY = Math.sin(g.time * 3 + n.id) * 3;
    ctx.font = "17px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(n.kind === "ore" ? "⛏️" : n.kind === "wood" ? "🪓" : "💠", n.x, n.y - 92 + bobY);
    // sisa node
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    rr(ctx, n.x - 20, n.y + 8, 40, 7, 3.5); ctx.fill();
    ctx.fillStyle = "#4ade80";
    rr(ctx, n.x - 19, n.y + 9, 38 * (n.amount / n.maxAmount), 5, 2.5); ctx.fill();
  }
}

function drawPortal(ctx: CanvasRenderingContext2D, time: number) {
  const { x, y } = PORTAL;
  shadow(ctx, x, y + 36, 58);
  const glow = ctx.createRadialGradient(x, y - 40, 4, x, y - 40, 110);
  glow.addColorStop(0, "rgba(192,132,252,0.65)");
  glow.addColorStop(1, "rgba(124,58,237,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y - 40, 110, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#a855f7"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(x, y - 40, 42, 74, 0, 0, Math.PI * 2); ctx.stroke();
  const inner = ctx.createRadialGradient(x, y - 40, 2, x, y - 40, 66);
  inner.addColorStop(0, "rgba(245,208,254,0.95)");
  inner.addColorStop(0.6, "rgba(168,85,247,0.75)");
  inner.addColorStop(1, "rgba(76,29,149,0.9)");
  ctx.fillStyle = inner;
  ctx.beginPath(); ctx.ellipse(x, y - 40, 36, 66, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y - 40, 22 + Math.sin(time * 3) * 4, 46 + Math.cos(time * 3) * 6, time * 0.8, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(20,10,30,0.82)";
  rr(ctx, x - 92, y + 44, 184, 25, 8); ctx.fill();
  ctx.fillStyle = "#e9d5ff";
  ctx.fillText("🕳️ Portal Dungeon Gua Kristal", x, y + 61);
}

interface HumanoidOpts {
  x: number; y: number; facing: number; walkPhase: number; moving: boolean;
  attackAnim: number; main: string; dark: string; accent: string; skin: string; hair: string;
  classId: ClassId | "npc"; scale?: number; alpha?: number;
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

// Karakter manusia proporsi dewasa realistis: kepala kecil relatif badan,
// shading gradien kulit/armor metal, wajah 3/4 dengan alis-mata-hidung-rahang,
// armor berlapis, jubah berlipat, senjata bergradien. Bukan kartun chibi.
function drawHumanoid(ctx: CanvasRenderingContext2D, o: HumanoidOpts) {
  const s = o.scale ?? 1;
  const bob = o.moving ? Math.abs(Math.sin(o.walkPhase)) * 3.2 : Math.sin(o.walkPhase * 0.3) * 0.9;
  const swing = o.attackAnim > 0 ? Math.sin((0.28 - Math.min(o.attackAnim, 0.28)) / 0.28 * Math.PI) : 0;
  const legSwing = o.moving ? Math.sin(o.walkPhase) * 11 : 0;
  const armSwing = o.moving ? Math.sin(o.walkPhase) * 7 : 0;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(o.facing * s, s);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  shadow(ctx, 0, 3, 24);

  // Jubah berlipat di belakang
  if (o.classId === "knight" || o.classId === "mage" || o.classId === "assassin" || o.classId === "archer") {
    const capeCol = o.classId === "knight" ? "#7f1d1d" : o.dark;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = shade(capeCol.startsWith("#") ? capeCol : "#333333", i * 14 - 10);
      ctx.beginPath();
      ctx.moveTo(-6 - i * 3, -78 - bob);
      ctx.quadraticCurveTo(-26 - i * 4, -48 - bob, -22 - i * 3 + legSwing * 0.35, -4 + i * 2);
      ctx.lineTo(-10 - i * 2, -6 + i * 2);
      ctx.quadraticCurveTo(-14 - i * 2, -46 - bob, -2 - i * 2, -76 - bob);
      ctx.closePath(); ctx.fill();
    }
  }

  // Kaki: paha + betis + sepatu bot
  const leg = (hipX: number, swingAmt: number, front: boolean) => {
    const kneeX = hipX + swingAmt * 0.55, kneeY = -27 - bob * 0.3;
    const footX = hipX + swingAmt, footY = -3 - Math.max(0, swingAmt) * 0.12;
    ctx.strokeStyle = shade(o.dark, front ? 16 : -6);
    ctx.lineWidth = 10.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(hipX, -46 - bob * 0.5); ctx.lineTo(kneeX, kneeY); ctx.stroke();
    ctx.lineWidth = 8.5;
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY - 4); ctx.stroke();
    ctx.lineCap = "butt";
    // Pelindung lutut + bot kulit
    ctx.fillStyle = shade(o.main, front ? 26 : 4);
    ctx.beginPath(); ctx.arc(kneeX, kneeY, 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3b2a1c";
    ctx.beginPath();
    ctx.moveTo(footX - 5, footY - 8); ctx.lineTo(footX + 4, footY - 8);
    ctx.lineTo(footX + 10, footY - 1); ctx.lineTo(footX + 10, footY + 2);
    ctx.lineTo(footX - 5, footY + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(footX - 4, footY - 8, 3, 7);
  };
  leg(-5, legSwing, false);
  leg(6, -legSwing, true);

  // Torso tapered dengan gradien metal/kain
  const torsoGrad = ctx.createLinearGradient(-15, -84 - bob, 16, -42 - bob);
  torsoGrad.addColorStop(0, shade(o.main, 44));
  torsoGrad.addColorStop(0.45, o.main);
  torsoGrad.addColorStop(1, shade(o.main, -38));
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-14, -80 - bob);
  ctx.quadraticCurveTo(0, -86 - bob, 15, -80 - bob);
  ctx.lineTo(11, -48 - bob);
  ctx.quadraticCurveTo(0, -43 - bob, -10, -48 - bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 1.8; ctx.stroke();
  // Pelat dada / lipatan kain
  ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-11, -72 - bob); ctx.quadraticCurveTo(1, -66 - bob, 13, -72 - bob); ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.moveTo(-10, -60 - bob); ctx.quadraticCurveTo(1, -54 - bob, 12, -60 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1, -84 - bob); ctx.lineTo(1, -50 - bob); ctx.stroke();
  // Emblem dada + sabuk kulit + gesper
  ctx.fillStyle = o.accent;
  ctx.beginPath();
  ctx.moveTo(1, -78 - bob); ctx.lineTo(4.4, -71 - bob); ctx.lineTo(1, -64 - bob); ctx.lineTo(-2.4, -71 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#4a3220";
  ctx.fillRect(-11, -50 - bob, 23, 6.5);
  ctx.fillStyle = "#c9a227";
  rr(ctx, -3, -50.5 - bob, 8, 7.5, 2); ctx.fill();
  ctx.fillStyle = "#6b5320";
  rr(ctx, -1, -48.6 - bob, 4, 3.6, 1); ctx.fill();
  // Rok armor / tasset
  ctx.fillStyle = shade(o.main, -18);
  for (const tx of [-10, -3, 4]) {
    ctx.beginPath();
    ctx.moveTo(tx, -44 - bob); ctx.lineTo(tx + 7, -44 - bob);
    ctx.lineTo(tx + 6, -34 - bob); ctx.lineTo(tx + 1, -34 - bob);
    ctx.closePath(); ctx.fill();
  }

  // Lengan belakang bersegmen
  const arm = (shX: number, handX: number, handY: number, front: boolean) => {
    const elX = (shX + handX) / 2 + (front ? 3 : -3), elY = ( -76 - bob + handY) / 2 + 4;
    ctx.strokeStyle = shade(o.main, front ? 10 : -22);
    ctx.lineWidth = 9.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(shX, -76 - bob); ctx.lineTo(elX, elY); ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(elX, elY); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.lineCap = "butt";
    // Sarung tangan kulit
    ctx.fillStyle = "#4a3626";
    ctx.beginPath(); ctx.arc(handX, handY, 4.6, 0, Math.PI * 2); ctx.fill();
  };
  arm(-12, -18 + armSwing * 0.7, -46 - bob, false);
  // Pauldron bahu berlapis
  for (const [px, front] of [[-13, false], [13, true]] as const) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = shade(o.main, (front ? 34 : 8) - i * 16);
      ctx.beginPath();
      ctx.ellipse(px, -79 - bob + i * 4.5, 9.5 - i * 1.4, 6.5 - i * 0.8, front ? 0.35 : -0.35, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.fillStyle = o.accent;
    ctx.beginPath(); ctx.arc(px, -83 - bob, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  // Leher + kepala dewasa (kecil relatif badan)
  ctx.fillStyle = shade(o.skin, -26);
  ctx.fillRect(-3.4, -92 - bob, 7.5, 9);
  const headGrad = ctx.createRadialGradient(-2, -102 - bob, 2, 1, -97 - bob, 13);
  headGrad.addColorStop(0, shade(o.skin, 26));
  headGrad.addColorStop(0.65, o.skin);
  headGrad.addColorStop(1, shade(o.skin, -34));
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(1, -98 - bob, 9.6, 11.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Rahang
  ctx.beginPath();
  ctx.moveTo(-6.5, -92 - bob);
  ctx.quadraticCurveTo(1, -85.5 - bob, 8.5, -92 - bob);
  ctx.quadraticCurveTo(1, -89 - bob, -6.5, -92 - bob);
  ctx.fillStyle = shade(o.skin, -16);
  ctx.fill();
  // Wajah 3/4: alis, mata, hidung, bibir
  ctx.strokeStyle = shade(o.hair, 6); ctx.lineWidth = 1.7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0.5, -101.5 - bob); ctx.lineTo(4.6, -102 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6.4, -102 - bob); ctx.lineTo(9.2, -101.4 - bob); ctx.stroke();
  ctx.lineCap = "butt";
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.ellipse(2.8, -99.6 - bob, 2.1, 1.25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(7.8, -99.6 - bob, 1.8, 1.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2b1d12";
  ctx.beginPath(); ctx.arc(3.4, -99.6 - bob, 1.05, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8.3, -99.6 - bob, 0.95, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = shade(o.skin, -52); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(6.2, -98.6 - bob); ctx.lineTo(7.3, -95.2 - bob); ctx.lineTo(5.9, -94.4 - bob); ctx.stroke();
  ctx.strokeStyle = "#9a5a4a"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(3.4, -91.6 - bob); ctx.quadraticCurveTo(6, -90.8 - bob, 8.4, -91.6 - bob); ctx.stroke();
  // Telinga
  ctx.fillStyle = shade(o.skin, -12);
  ctx.beginPath(); ctx.ellipse(-7.6, -97 - bob, 2.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();

  // Rambut / kerudung / helm
  if (o.classId === "mage" || o.classId === "archer" || o.classId === "assassin") {
    const hoodGrad = ctx.createLinearGradient(-13, -112 - bob, 13, -84 - bob);
    hoodGrad.addColorStop(0, shade(o.dark, 40));
    hoodGrad.addColorStop(1, shade(o.dark, -22));
    ctx.fillStyle = hoodGrad;
    ctx.beginPath();
    ctx.moveTo(-12.5, -84 - bob);
    ctx.quadraticCurveTo(-15, -106 - bob, -4, -111 - bob);
    ctx.quadraticCurveTo(10, -114 - bob, 13.5, -102 - bob);
    ctx.quadraticCurveTo(14.5, -92 - bob, 11, -84 - bob);
    ctx.lineTo(8.6, -88 - bob);
    ctx.quadraticCurveTo(11.5, -100 - bob, 4, -106.5 - bob);
    ctx.quadraticCurveTo(-7, -108 - bob, -9.6, -96 - bob);
    ctx.lineTo(-9.8, -84 - bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = o.accent; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-9.8, -86 - bob);
    ctx.quadraticCurveTo(-11, -104 - bob, 0, -107.5 - bob);
    ctx.quadraticCurveTo(10, -106 - bob, 9.4, -90 - bob);
    ctx.stroke();
    if (o.classId === "mage") {
      // Rambut panjang keluar kerudung
      ctx.fillStyle = o.hair;
      ctx.beginPath();
      ctx.moveTo(-8, -100 - bob);
      ctx.quadraticCurveTo(-14, -78 - bob, -11, -58 - bob);
      ctx.quadraticCurveTo(-7, -76 - bob, -5.5, -96 - bob);
      ctx.closePath(); ctx.fill();
    }
    if (o.classId === "assassin") {
      // Masker kain bawah wajah
      ctx.fillStyle = shade(o.dark, 18);
      ctx.beginPath();
      ctx.moveTo(-6, -94 - bob); ctx.lineTo(10, -94 - bob);
      ctx.quadraticCurveTo(8, -86 - bob, 1, -85.8 - bob);
      ctx.quadraticCurveTo(-5, -86 - bob, -6, -94 - bob);
      ctx.closePath(); ctx.fill();
    }
  } else {
    // Rambut pria dewasa berhelai
    ctx.fillStyle = o.hair;
    ctx.beginPath();
    ctx.ellipse(0.4, -105.5 - bob, 10, 6.4, -0.06, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(10.5, -100 - bob, 8.6, -97 - bob);
    ctx.quadraticCurveTo(7, -103 - bob, 2, -104 - bob);
    ctx.quadraticCurveTo(-5, -104.5 - bob, -8.4, -99 - bob);
    ctx.quadraticCurveTo(-10, -102 - bob, -9.4, -105.5 - bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(o.hair, 42); ctx.lineWidth = 1.3;
    for (const hx of [-6, -2, 2.5, 6.5]) {
      ctx.beginPath();
      ctx.moveTo(hx, -110 - bob);
      ctx.quadraticCurveTo(hx + 2.4, -106 - bob, hx + 1.6, -102.4 - bob);
      ctx.stroke();
    }
    if (o.classId === "knight") {
      // Diadem emas
      ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(1, -101 - bob, 9.8, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(6.5, -108.6 - bob, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Lengan depan + senjata detail
  const handX = 19 + swing * 15, handY = -52 - bob - swing * 20;
  arm(13, handX, handY, true);
  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(-0.42 - swing * 1.85);
  if (o.classId === "knight" || o.classId === "npc") {
    const blade = ctx.createLinearGradient(0, -4, 0, 4);
    blade.addColorStop(0, "#f1f5f9"); blade.addColorStop(0.5, "#94a3b8"); blade.addColorStop(1, "#e2e8f0");
    ctx.fillStyle = blade;
    ctx.beginPath(); ctx.moveTo(2, -3.4); ctx.lineTo(42, -2.2); ctx.lineTo(52, 0); ctx.lineTo(42, 2.2); ctx.lineTo(2, 3.4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.strokeStyle = "rgba(71,85,105,0.8)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(46, 0); ctx.stroke();
    ctx.fillStyle = "#b8912a"; rr(ctx, -2.5, -8.5, 5.5, 17, 2.4); ctx.fill();
    ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(0.2, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3b2a1c"; rr(ctx, -12, -2.8, 9.5, 5.6, 2.4); ctx.fill();
    ctx.fillStyle = "#c9a227"; ctx.beginPath(); ctx.arc(-13.4, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (o.classId === "mage") {
    ctx.strokeStyle = "#4a3220"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-8, 34); ctx.lineTo(11, -42); ctx.stroke();
    ctx.strokeStyle = "#6e4f2a"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-5, 24); ctx.lineTo(12, -34); ctx.stroke();
    ctx.lineCap = "butt";
    const orb = ctx.createRadialGradient(13, -50, 1, 13, -50, 19);
    orb.addColorStop(0, "#ffffff"); orb.addColorStop(0.45, "#38bdf8"); orb.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = orb;
    ctx.beginPath(); ctx.arc(13, -50, 19, 0, Math.PI * 2); ctx.fill();
    const cry = ctx.createLinearGradient(13, -62, 13, -38);
    cry.addColorStop(0, "#e0f2fe"); cry.addColorStop(1, "#0284c7");
    ctx.fillStyle = cry;
    ctx.beginPath();
    ctx.moveTo(13, -63); ctx.lineTo(20, -50); ctx.lineTo(13, -37); ctx.lineTo(6, -50);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#075985"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = "#b8912a"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(13, -50, 11.5, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  } else if (o.classId === "archer") {
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 4.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(2, 0, 33, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();
    ctx.strokeStyle = "#8a6b3f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(2, 0, 33, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();
    ctx.lineCap = "butt";
    const topX = 2 + Math.cos(-Math.PI * 0.44) * 33, topY = Math.sin(-Math.PI * 0.44) * 33;
    const botX = 2 + Math.cos(Math.PI * 0.44) * 33, botY = Math.sin(Math.PI * 0.44) * 33;
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(0 - swing * 10, 0); ctx.lineTo(botX, botY); ctx.stroke();
    // Anak panah siap
    ctx.strokeStyle = "#8a6b3f"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-swing * 10, 0); ctx.lineTo(34, 0); ctx.stroke();
    ctx.fillStyle = "#e5e7eb";
    ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(32, -3.6); ctx.lineTo(32, 3.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.moveTo(-swing * 10, 0); ctx.lineTo(-6 - swing * 10, -4.6); ctx.lineTo(-4 - swing * 10, 0); ctx.lineTo(-6 - swing * 10, 4.6); ctx.closePath(); ctx.fill();
    // Tabung panah di punggung digambar via aksen bahu
    ctx.fillStyle = "#6e4f2a";
    rr(ctx, -26, -34, 7, 20, 3); ctx.fill();
  } else if (o.classId === "assassin") {
    const blade = ctx.createLinearGradient(0, -3, 0, 3);
    blade.addColorStop(0, "#f1f5f9"); blade.addColorStop(0.55, "#7d8aa0"); blade.addColorStop(1, "#e2e8f0");
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(2, -3); ctx.quadraticCurveTo(22, -5, 36, 1);
    ctx.quadraticCurveTo(20, 3.4, 2, 3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#991b1b"; rr(ctx, -2.5, -6.5, 5, 13, 2); ctx.fill();
    ctx.fillStyle = "#1c1c22"; rr(ctx, -11, -2.4, 8.5, 4.8, 2.2); ctx.fill();
    ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(-12.4, 0, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Perisai knight bergradien + emblem bintang
  if (o.classId === "knight") {
    const shGrad = ctx.createLinearGradient(-30, -78 - bob, -6, -34 - bob);
    shGrad.addColorStop(0, "#b6c7de"); shGrad.addColorStop(0.5, "#6d87a8"); shGrad.addColorStop(1, "#42597a");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.moveTo(-29, -76 - bob); ctx.lineTo(-7, -76 - bob); ctx.lineTo(-7, -50 - bob);
    ctx.quadraticCurveTo(-7, -36 - bob, -18, -29 - bob);
    ctx.quadraticCurveTo(-29, -36 - bob, -29, -50 - bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = "#c9a227";
    ctx.beginPath();
    const cx = -18, cy = -58 - bob;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 8.5 : 3.6;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}


function nameplate(ctx: CanvasRenderingContext2D, x: number, y: number, lines: { text: string; color: string; size: number }[]) {
  ctx.textAlign = "center";
  let yy = y - (lines.length - 1) * 16;
  for (const l of lines) {
    ctx.font = `bold ${l.size}px system-ui, sans-serif`;
    ctx.strokeStyle = "rgba(0,0,0,0.72)"; ctx.lineWidth = 4;
    ctx.strokeText(l.text, x, yy);
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, x, yy);
    yy += 16;
  }
}
function hpBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, frac: number, color = "#ef4444") {
  ctx.fillStyle = "rgba(0,0,0,0.62)";
  rr(ctx, x - w / 2, y, w, 7, 3.5); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) { rr(ctx, x - w / 2 + 1, y + 1, Math.max(4, (w - 2) * clamp(frac, 0, 1)), 5, 2.5); ctx.fill(); }
}

function drawHorse(ctx: CanvasRenderingContext2D, g: Game) {
  const gallop = g.moving ? Math.sin(g.walkPhase * 1.35) : 0;
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(g.facing, 1);
  shadow(ctx, 0, 4, 52);
  // Kaki kuda
  ctx.strokeStyle = "#4a3423"; ctx.lineWidth = 9; ctx.lineCap = "round";
  for (const [lx, ph] of [[-34, 0], [-24, Math.PI], [26, Math.PI], [36, 0]] as const) {
    const sw = g.moving ? Math.sin(g.walkPhase * 1.35 + ph) * 15 : 0;
    ctx.beginPath(); ctx.moveTo(lx, -34); ctx.lineTo(lx + sw * 0.6, -16); ctx.lineTo(lx + sw, -2); ctx.stroke();
  }
  ctx.lineCap = "butt";
  // Badan bergradien
  const body = ctx.createLinearGradient(0, -78, 0, -30);
  body.addColorStop(0, "#7a5638"); body.addColorStop(0.55, "#5d4028"); body.addColorStop(1, "#3d2a19");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, -52, 48, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.ellipse(-6, -66, 34, 10, -0.08, 0, Math.PI * 2); ctx.fill();
  // Leher + kepala
  ctx.fillStyle = "#5d4028";
  ctx.beginPath();
  ctx.moveTo(34, -66); ctx.quadraticCurveTo(52, -92, 62, -96);
  ctx.lineTo(82, -84); ctx.quadraticCurveTo(84, -76, 74, -74);
  ctx.lineTo(56, -72); ctx.quadraticCurveTo(46, -58, 40, -48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2e2013";
  ctx.beginPath(); ctx.moveTo(56, -96); ctx.lineTo(60, -108); ctx.lineTo(66, -96); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#1a120a";
  ctx.beginPath(); ctx.arc(66, -88, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(79, -79, 2.4, 0, Math.PI * 2); ctx.fill();
  // Surai + ekor
  ctx.fillStyle = "#241708";
  ctx.beginPath();
  ctx.moveTo(58, -100); ctx.quadraticCurveTo(40, -84, 36, -58);
  ctx.quadraticCurveTo(46, -76, 52, -88);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-46, -64); ctx.quadraticCurveTo(-64, -44 + gallop * 5, -58, -16);
  ctx.quadraticCurveTo(-50, -40, -42, -52);
  ctx.closePath(); ctx.fill();
  // Pelana + kain biru-emas Valdoria
  ctx.fillStyle = "#1d4ed8";
  ctx.beginPath();
  ctx.moveTo(-20, -72); ctx.lineTo(18, -72); ctx.lineTo(22, -44); ctx.lineTo(-16, -44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = "#6e4f2a";
  rr(ctx, -15, -80, 32, 12, 5); ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, g: Game) {
  const c = classDef(g.classId);
  const st = stats(g);
  const visualClass: ClassId = currentWeaponType(g) === "sword" ? "knight"
    : currentWeaponType(g) === "staff" ? "mage"
    : currentWeaponType(g) === "bow" ? "archer" : "assassin";
  if (g.mounted) drawHorse(ctx, g);
  if (g.time < g.shieldUntil && g.shield > 0) {
    ctx.strokeStyle = "rgba(56,189,248,0.8)"; ctx.lineWidth = 3;
    ctx.fillStyle = "rgba(56,189,248,0.14)";
    ctx.beginPath(); ctx.ellipse(g.x, g.y - 38, 40, 52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  drawHumanoid(ctx, {
    x: g.x, y: g.y - (g.mounted ? 58 : 0), facing: g.facing, walkPhase: g.walkPhase,
    moving: g.moving && !g.mounted,
    attackAnim: g.attackAnim, main: c.colors.main, dark: c.colors.dark, accent: c.colors.accent,
    skin: c.colors.skin, hair: c.colors.hair, classId: visualClass,
    alpha: g.time < g.invisUntil ? 0.35 : 1,
  });
  const lines = [
    ...(g.title ? [{ text: `〈${g.title}〉`, color: "#fde68a", size: 13 }] : []),
    { text: `${g.name} · Lv${g.level}`, color: "#ffffff", size: 15 },
  ];
  nameplate(ctx, g.x, g.y - 126, lines);
  hpBar(ctx, g.x, g.y - 120 + (lines.length - 1) * 16, 62, g.hp / st.maxHp, "#22c55e");
}

function drawSim(ctx: CanvasRenderingContext2D, s: SimPlayer) {
  const c = classDef(s.classId);
  drawHumanoid(ctx, {
    x: s.x, y: s.y, facing: s.facing, walkPhase: s.walkPhase, moving: s.waitT <= 0,
    attackAnim: s.attackAnim, main: c.colors.main, dark: c.colors.dark, accent: c.colors.accent,
    skin: c.colors.skin, hair: c.colors.hair, classId: s.classId, scale: 0.96,
  });
  const lines = [
    ...(s.guild !== "-" ? [{ text: `[${s.guild}]`, color: "#a5b4fc", size: 12 }] : []),
    { text: `${s.name} · Lv${s.level}`, color: "#dbeafe", size: 13.5 },
  ];
  nameplate(ctx, s.x, s.y - 122, lines);
}

function drawNpc(ctx: CanvasRenderingContext2D, g: Game, n: Npc) {
  drawHumanoid(ctx, {
    x: n.x, y: n.y, facing: 1, walkPhase: g.time * 2, moving: false,
    attackAnim: 0, main: n.color, dark: "#3a332a", accent: "#d4a94e",
    skin: "#f0c8a0", hair: n.hair, classId: "npc",
  });
  nameplate(ctx, n.x, n.y - 124, [
    { text: n.role, color: "#fde68a", size: 12 },
    { text: n.name, color: "#ffffff", size: 14 },
  ]);
  // Penanda quest
  if (n.id === "aldric" && g.questState !== "active") {
    const bounce = Math.sin(g.time * 4.5) * 5;
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 5;
    const mark = g.questState === "ready" ? "?" : "!";
    ctx.strokeText(mark, n.x, n.y - 152 + bounce);
    ctx.fillStyle = g.questState === "ready" ? "#fbbf24" : "#fde047";
    ctx.fillText(mark, n.x, n.y - 152 + bounce);
  }
  if (n.id === "mira") {
    ctx.font = "20px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("🪙", n.x, n.y - 146 + Math.sin(g.time * 3) * 3);
  }
}

function drawEnemy(ctx: CanvasRenderingContext2D, g: Game, e: Enemy) {
  const d = ENEMIES[e.kind] as (typeof ENEMIES)[string];
  const flash = e.flash > 0;
  const bob = Math.abs(Math.sin(e.walkPhase)) * 4;
  // Rival/raider/cultist: manusia realistis seperti pemain (PvP simulasi)
  if (e.kind === "rival" || e.kind === "raider" || e.kind === "cultist") {
    const conf = e.kind === "rival"
      ? { main: "#7c2d12", dark: "#431407", accent: "#f59e0b", classId: "knight" as ClassId, label: "⚔️ Rival PvP (simulasi)" }
      : e.kind === "raider"
        ? { main: "#450a0a", dark: "#1c0505", accent: "#dc2626", classId: "assassin" as ClassId, label: "☠️ Raider Full-Loot (simulasi)" }
        : { main: "#3b0764", dark: "#1e0533", accent: "#c084fc", classId: "mage" as ClassId, label: d.name };
    drawHumanoid(ctx, {
      x: e.x, y: e.y, facing: e.facing, walkPhase: e.walkPhase, moving: e.aggro,
      attackAnim: e.attackCd > 0.85 ? 0.25 : 0,
      main: flash ? "#fca5a5" : conf.main, dark: conf.dark, accent: conf.accent,
      skin: "#d9a37e", hair: "#17110c", classId: conf.classId,
    });
    nameplate(ctx, e.x, e.y - 126, [
      { text: `${conf.label} · Lv${d.level}`, color: e.kind === "raider" ? "#f87171" : "#fcd34d", size: 13.5 },
    ]);
    if (e.hp < e.maxHp || e.aggro) hpBar(ctx, e.x, e.y - 120, 58, e.hp / e.maxHp, "#ef4444");
    return;
  }
  if (e.kind === "dungeonboss") {
    // Golem kristal hitam raksasa: pakai siluet golem diskala + tint ungu via overlay
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(e.facing * 1.25, 1.25);
    shadow(ctx, 0, 2, 56);
    const rock = flash ? "#ffffff" : "#3f3a52";
    const dark = flash ? "#fecaca" : "#272338";
    ctx.fillStyle = dark;
    rr(ctx, -34, -44, 26, 44, 8); ctx.fill();
    rr(ctx, 10, -44, 26, 44, 8); ctx.fill();
    const bodyGrad = ctx.createLinearGradient(0, -120, 0, -40);
    bodyGrad.addColorStop(0, shade(rock.startsWith("#") ? rock : "#3f3a52", 30));
    bodyGrad.addColorStop(1, dark);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-52, -46); ctx.lineTo(-44, -118 - bob * 0.3); ctx.lineTo(44, -118 - bob * 0.3);
    ctx.lineTo(52, -46); ctx.quadraticCurveTo(0, -32, -52, -46);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = dark;
    rr(ctx, -78, -112 - bob * 0.3, 30, 74, 13); ctx.fill();
    rr(ctx, 48, -112 - bob * 0.3, 30, 74, 13); ctx.fill();
    ctx.fillStyle = rock;
    ctx.beginPath(); ctx.arc(-63, -34, 19, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(63, -34, 19, 0, Math.PI * 2); ctx.fill();
    const pulse = 0.8 + Math.sin(g.time * 3.4) * 0.2;
    const glow = ctx.createRadialGradient(0, -88, 3, 0, -88, 56);
    glow.addColorStop(0, `rgba(192,132,252,${0.9 * pulse})`);
    glow.addColorStop(1, "rgba(124,58,237,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -88, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c084fc";
    ctx.beginPath();
    ctx.moveTo(0, -118); ctx.lineTo(18, -88); ctx.lineTo(0, -56); ctx.lineTo(-18, -88);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#6b21a8"; ctx.lineWidth = 2.4; ctx.stroke();
    for (const sx of [-48, 48]) {
      ctx.fillStyle = "#a855f7";
      ctx.beginPath();
      ctx.moveTo(sx - 11, -112); ctx.lineTo(sx, -146); ctx.lineTo(sx + 11, -112);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = dark;
    rr(ctx, -19, -148 - bob * 0.3, 38, 32, 9); ctx.fill();
    ctx.fillStyle = "#e879f9";
    ctx.beginPath(); ctx.arc(8, -134 - bob * 0.3, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-8, -134 - bob * 0.3, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    nameplate(ctx, e.x, e.y - 196, [
      { text: `★ ${d.name} · Lv${d.level} ★`, color: "#e9d5ff", size: 17 },
    ]);
    if (e.hp < e.maxHp || e.aggro) hpBar(ctx, e.x, e.y - 190, 120, e.hp / e.maxHp, "#a855f7");
    return;
  }
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(e.facing, 1);
  shadow(ctx, 0, 2, d.radius + 4);
  if (e.kind === "slime") {
    const squash = 1 + Math.sin(e.walkPhase * 1.6) * 0.14;
    ctx.scale(squash, 2 - squash > 1.3 ? 0.86 : 1 / squash);
    const grad = ctx.createRadialGradient(-6, -26, 4, 0, -18, 34);
    grad.addColorStop(0, flash ? "#ffffff" : "#a5f3fc");
    grad.addColorStop(1, flash ? "#fca5a5" : "#0891b2");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(0, -16, 25, 21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.moveTo(-4, -48); ctx.lineTo(3, -30); ctx.lineTo(10, -44); ctx.lineTo(8, -28); ctx.lineTo(-6, -28);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#164e63";
    ctx.beginPath(); ctx.arc(8, -20, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, -20, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#164e63"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(2, -12, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (e.kind === "goblin") {
    const skin = flash ? "#ffffff" : "#65a30d";
    ctx.strokeStyle = "#3f6212"; ctx.lineWidth = 8; ctx.lineCap = "round";
    const ls = Math.sin(e.walkPhase) * 8;
    ctx.beginPath(); ctx.moveTo(-4, -20); ctx.lineTo(-4 + ls, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -20); ctx.lineTo(5 - ls, -2); ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = flash ? "#fecaca" : "#713f12";
    rr(ctx, -13, -46 - bob * 0.4, 26, 30, 8); ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(1, -56 - bob * 0.4, 12, 0, Math.PI * 2); ctx.fill();
    // Telinga panjang
    ctx.beginPath(); ctx.moveTo(-9, -60 - bob * 0.4); ctx.lineTo(-26, -70 - bob * 0.4); ctx.lineTo(-8, -50 - bob * 0.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -60 - bob * 0.4); ctx.lineTo(26, -72 - bob * 0.4); ctx.lineTo(11, -50 - bob * 0.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(6, -57 - bob * 0.4, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1a2e05"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(2, -49 - bob * 0.4); ctx.lineTo(10, -48 - bob * 0.4); ctx.stroke();
    // Belati
    ctx.strokeStyle = skin; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(11, -40 - bob * 0.4); ctx.lineTo(20, -28 - bob * 0.4); ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = "#d7dee8";
    ctx.beginPath(); ctx.moveTo(20, -30 - bob * 0.4); ctx.lineTo(36, -22 - bob * 0.4); ctx.lineTo(21, -24 - bob * 0.4); ctx.closePath(); ctx.fill();
  } else if (e.kind === "wolf") {
    const fur = flash ? "#ffffff" : "#3b3f52";
    ctx.strokeStyle = fur; ctx.lineWidth = 7; ctx.lineCap = "round";
    const ls = Math.sin(e.walkPhase * 1.4) * 10;
    for (const [lx, ph] of [[-18, 0], [-10, Math.PI], [14, Math.PI], [22, 0]] as const) {
      ctx.beginPath(); ctx.moveTo(lx, -22); ctx.lineTo(lx + Math.sin(e.walkPhase * 1.4 + ph) * 9, -2); ctx.stroke();
    }
    void ls;
    ctx.lineCap = "butt";
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(0, -30 - bob * 0.5, 32, 17, 0, 0, Math.PI * 2); ctx.fill();
    // Ekor
    ctx.strokeStyle = fur; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-30, -36 - bob * 0.5); ctx.quadraticCurveTo(-46, -44 - bob, -48, -30); ctx.stroke();
    ctx.lineCap = "butt";
    // Kepala
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(34, -42 - bob * 0.5, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(26, -52 - bob * 0.5); ctx.lineTo(30, -66 - bob * 0.5); ctx.lineTo(36, -53 - bob * 0.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(38, -53 - bob * 0.5); ctx.lineTo(44, -66 - bob * 0.5); ctx.lineTo(48, -52 - bob * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#262a3d";
    ctx.beginPath(); ctx.ellipse(48, -38 - bob * 0.5, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(38, -45 - bob * 0.5, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(46, -34 - bob * 0.5); ctx.lineTo(49, -28 - bob * 0.5); ctx.lineTo(51, -34 - bob * 0.5); ctx.closePath(); ctx.fill();
    // Kristal punggung
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath(); ctx.moveTo(-8, -46 - bob * 0.5); ctx.lineTo(-2, -62 - bob * 0.5); ctx.lineTo(4, -46 - bob * 0.5); ctx.closePath(); ctx.fill();
  } else if (e.kind === "skeleton") {
    const bone = flash ? "#ffffff" : "#e7e5e4";
    ctx.strokeStyle = bone; ctx.lineWidth = 6.5; ctx.lineCap = "round";
    const ls = Math.sin(e.walkPhase) * 9;
    ctx.beginPath(); ctx.moveTo(-5, -24); ctx.lineTo(-5 + ls, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(6 - ls, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -52 - bob * 0.4); ctx.lineTo(0, -26); ctx.stroke();
    ctx.lineCap = "butt";
    // Rusuk
    ctx.lineWidth = 3.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.ellipse(0, -48 + i * 7 - bob * 0.4, 13, 5, 0, 0, Math.PI); ctx.stroke();
    }
    // Tengkorak
    ctx.fillStyle = bone;
    ctx.beginPath(); ctx.arc(1, -66 - bob * 0.4, 13, 0, Math.PI * 2); ctx.fill();
    rr(ctx, -6, -58 - bob * 0.4, 15, 9, 3); ctx.fill();
    ctx.fillStyle = "#1c1917";
    ctx.beginPath(); ctx.arc(6, -68 - bob * 0.4, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, -68 - bob * 0.4, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(6, -68 - bob * 0.4, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, -68 - bob * 0.4, 1.6, 0, Math.PI * 2); ctx.fill();
    // Pedang berkarat
    ctx.strokeStyle = bone; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(10, -48 - bob * 0.4); ctx.lineTo(19, -34 - bob * 0.4); ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = "#a8a29e";
    ctx.beginPath(); ctx.moveTo(19, -36 - bob * 0.4); ctx.lineTo(46, -46 - bob * 0.4); ctx.lineTo(48, -40 - bob * 0.4); ctx.lineTo(21, -30 - bob * 0.4); ctx.closePath(); ctx.fill();
    // Jubah sobek
    ctx.fillStyle = "rgba(76,29,149,0.75)";
    ctx.beginPath();
    ctx.moveTo(-10, -54 - bob * 0.4); ctx.lineTo(-22, -8); ctx.lineTo(-14, -14); ctx.lineTo(-8, -4); ctx.lineTo(-4, -30);
    ctx.closePath(); ctx.fill();
  } else if (e.kind === "golem") {
    const rock = flash ? "#ffffff" : "#6d6875";
    const dark = flash ? "#fecaca" : "#4c4754";
    // Kaki
    ctx.fillStyle = dark;
    rr(ctx, -34, -44, 26, 44, 8); ctx.fill();
    rr(ctx, 10, -44, 26, 44, 8); ctx.fill();
    // Badan raksasa
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(-52, -46); ctx.lineTo(-44, -118 - bob * 0.3); ctx.lineTo(44, -118 - bob * 0.3);
    ctx.lineTo(52, -46); ctx.quadraticCurveTo(0, -32, -52, -46);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 3; ctx.stroke();
    // Lengan
    ctx.fillStyle = dark;
    rr(ctx, -78, -112 - bob * 0.3, 30, 74, 13); ctx.fill();
    rr(ctx, 48, -112 - bob * 0.3, 30, 74, 13); ctx.fill();
    ctx.fillStyle = rock;
    ctx.beginPath(); ctx.arc(-63, -34, 19, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(63, -34, 19, 0, Math.PI * 2); ctx.fill();
    // Kristal dada + bahu
    const pulse = 0.8 + Math.sin(g.time * 3) * 0.2;
    const glow = ctx.createRadialGradient(0, -88, 3, 0, -88, 52);
    glow.addColorStop(0, `rgba(125,211,252,${0.85 * pulse})`);
    glow.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -88, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.moveTo(0, -116); ctx.lineTo(17, -88); ctx.lineTo(0, -58); ctx.lineTo(-17, -88);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 2.4; ctx.stroke();
    for (const sx of [-48, 48]) {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(sx - 10, -112); ctx.lineTo(sx, -142); ctx.lineTo(sx + 10, -112);
      ctx.closePath(); ctx.fill();
    }
    // Kepala + mata
    ctx.fillStyle = dark;
    rr(ctx, -19, -146 - bob * 0.3, 38, 32, 9); ctx.fill();
    ctx.fillStyle = "#f87171";
    ctx.beginPath(); ctx.arc(8, -132 - bob * 0.3, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-8, -132 - bob * 0.3, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Nameplate + HP musuh
  const topY = e.y - (d.boss ? 168 : 92);
  nameplate(ctx, e.x, topY, [
    { text: d.boss ? `★ ${d.name} · Lv${d.level} ★` : `${d.name} · Lv${d.level}`, color: d.boss ? "#fbbf24" : "#fecaca", size: d.boss ? 17 : 13.5 },
  ]);
  if (e.hp < e.maxHp || e.aggro) {
    hpBar(ctx, e.x, topY + 6, d.boss ? 110 : 56, e.hp / e.maxHp, d.boss ? "#f59e0b" : "#ef4444");
  }
  if (g.time < e.slowUntil) {
    ctx.font = "15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("❄️", e.x + d.radius + 8, topY + 4);
  }
}

export function renderMinimap(g: Game, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sx = w / WORLD_W, sy = h / WORLD_H;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#3d6b3a"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#2f5730"; ctx.fillRect((CITY.x + CITY.w) * sx, 0, (YELLOW_X - CITY.x - CITY.w) * sx, 1700 * sy);
  ctx.fillStyle = "#6b6238"; ctx.fillRect(YELLOW_X * sx, 0, (RED_X - YELLOW_X) * sx, 1700 * sy);
  ctx.fillStyle = "#5c2430"; ctx.fillRect(RED_X * sx, 0, w - RED_X * sx, 1700 * sy);
  ctx.fillStyle = "#17141f"; ctx.fillRect(0, 1700 * sy, w, h - 1700 * sy);
  ctx.fillStyle = "#a855f7";
  ctx.beginPath(); ctx.arc(PORTAL.x * sx, PORTAL.y * sy, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#9a958c";
  rr(ctx, CITY.x * sx, CITY.y * sy, CITY.w * sx, CITY.h * sy, 5); ctx.fill();
  ctx.fillStyle = "#b59a6b"; ctx.fillRect(0, 838 * sy, w, 84 * sy);
  // NPC quest
  ctx.fillStyle = "#fde047";
  ctx.beginPath(); ctx.arc(575 * sx, 905 * sy, 3.4, 0, Math.PI * 2); ctx.fill();
  // Musuh (titik merah kecil), boss bintang
  for (const e of g.enemies) {
    if (!e.alive) continue;
    const d = ENEMIES[e.kind] as (typeof ENEMIES)[string];
    if (d.boss) {
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("★", e.x * sx, e.y * sy + 4);
    } else {
      ctx.fillStyle = "rgba(239,68,68,0.85)";
      ctx.beginPath(); ctx.arc(e.x * sx, e.y * sy, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Pemain simulasi
  ctx.fillStyle = "#93c5fd";
  for (const s of g.sims) {
    ctx.beginPath(); ctx.arc(s.x * sx, s.y * sy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  // Pemain
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(g.x * sx, g.y * sy, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}
