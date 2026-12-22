import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { OneScreen } from "@hatch/space-sdk/client";
import { api } from "./api";
import {
ARMORS, BRANCH_LABEL, CLASSES, DESTINY_NODES, GRADE_COLOR, GRADE_LABEL, HIDDEN_CLASSES,
LEVEL_CAP, QUESTS, RECIPES, SLOT_LABEL, WEAPONS,
classDef, xpNeed, type ClassId, type Item, type Progress,
} from "./game/data";
import {
GATHER_LABEL, MARKET_LISTINGS, MOUNT_PRICE, ZONE_LABEL,
acceptQuest, basicAttack, buyListing, buyMount, buyPotion, canCraft, confirmRedZone,
createGame, currentArmorType, currentQuest, currentSkills, currentWeaponType,
depositToIsland, destinyUnlocked, doRecipe, enterDungeon, equipItem, exitDungeon,
gather, harvestCrop, listingPrice, marketPrice, nearPortal, nearestGatherNode,
nearestNpc, plantCrop, render, renderMinimap, sellItem, sendChat, stats, toggleMount,
toProgress, turnInQuest, unequipItem, update, usePotion, useSkill, viewScale,
withdrawFromIsland, zoneKind,
WORLD_H, WORLD_W, type Game,
} from "./game/engine";
import knightImg from "./assets/class-knight-real.webp";
import mageImg from "./assets/class-mage-real.webp";
import archerImg from "./assets/class-archer-real.webp";
import assassinImg from "./assets/class-assassin-real.webp";
import { SourcePanel, type AssetFile } from "./SourcePanel";

const CLASS_IMG: Record<ClassId, string> = {
  knight: knightImg, mage: mageImg, archer: archerImg, assassin: assassinImg,
};

// Portrait class ikut masuk ZIP source code (diambil dari aset yang sama
// dengan yang ditampilkan game).
const SOURCE_ASSETS: AssetFile[] = [
  { path: "client/src/assets/class-knight-real.webp", url: knightImg },
  { path: "client/src/assets/class-mage-real.webp", url: mageImg },
  { path: "client/src/assets/class-archer-real.webp", url: archerImg },
  { path: "client/src/assets/class-assassin-real.webp", url: assassinImg },
];

type Panel = null | "tas" | "karakter" | "quest" | "chat" | "bantuan" | "npc" | "destiny" | "craft" | "market" | "pulau" | "guild" | "kode";

export function App() {
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: ["valdoria-save"], queryFn: () => api.loadProgress({}) });
  const [screen, setScreen] = useState<"menu" | "game">("menu");
  const [selectedClass, setSelectedClass] = useState<ClassId>("knight");
  const [charName, setCharName] = useState("");
  const [nameError, setNameError] = useState("");
  const [showSource, setShowSource] = useState(false);
  const gameRef = useRef<Game | null>(null);
  const [, setTick] = useState(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);

  const startGame = (progress: Progress | null) => {
    gameRef.current = createGame(progress, charName.trim() || "Petualang", selectedClass);
    setScreen("game");
  };

  if (screen === "game" && gameRef.current) {
    return (
      <GameScreen
        game={gameRef.current}
        bump={bump}
        onExitToMenu={() => {
          gameRef.current = null;
          setScreen("menu");
          void queryClient.invalidateQueries({ queryKey: ["valdoria-save"] });
        }}
      />
    );
  }

  const progress = saved.data?.progress ?? null;
  const sel = classDef(selectedClass);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72"
        style={{ background: "radial-gradient(ellipse 70% 100% at 50% 0%, rgba(56,189,248,0.28), transparent 70%)" }}
      />
      <main className="relative mx-auto w-full max-w-6xl px-4 pb-8 pt-safe landscape:pb-4">
        <header className="pt-6 text-center landscape:pt-2">
          <div className="crystal-glow text-3xl text-sky-300 landscape:hidden" aria-hidden>◆</div>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-wide text-amber-100 sm:text-4xl landscape:text-3xl">
            VALDORIA <span className="text-sky-300">ONLINE</span>
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--dim)]">
            Sandbox MMORPG fantasi Kristal Bintang ala Albion: kamu adalah apa yang kamu pakai.
            Gathering, refining, crafting, market pemain, Destiny Board, dungeon, mount, pulau pribadi,
            sampai Zona Merah full-loot. Cap Lv{LEVEL_CAP}.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-1.5 text-[11px] font-semibold">
            {["You Are What You Wear", "Destiny Board", "Gathering & Crafting", "Market Pemain · Pajak 5%", "Zona Biru/Kuning/Merah", "Dungeon & Mount", "Tanpa Healer", "No Pay-to-Win"].map((chip) => (
              <span key={chip} className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-amber-200">
                {chip}
              </span>
            ))}
          </div>
        </header>

        <p className="mx-auto mt-3 w-fit rounded-full bg-sky-500/15 px-4 py-1.5 text-xs font-bold text-sky-200 landscape:hidden">
          🔄 Putar HP ke landscape — Valdoria dimainkan menyamping
        </p>

        <section className="game-panel mt-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center" aria-label="Source code Valdoria">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold text-amber-100">💻 Source Code Valdoria</h2>
            <p className="mt-0.5 text-sm leading-snug text-[var(--dim)]">
              Kode lengkap game ini — frontend, engine, backend. Download ZIP-nya,
              extract di PC, buka foldernya di VS Code, lalu push ke GitHub.
            </p>
          </div>
          <button
            type="button"
            aria-label="Lihat dan download source code Valdoria"
            onClick={() => setShowSource(true)}
            className="w-full shrink-0 rounded-xl bg-gradient-to-b from-sky-400 to-sky-600 px-5 py-3 font-bold text-white shadow-lg shadow-sky-900/50 active:scale-95 sm:w-auto"
          >
            Lihat &amp; Download Kode
          </button>
        </section>

        {saved.isPending && <p className="mt-8 text-center text-sm text-[var(--dim)]">Memuat karakter tersimpan…</p>}

        {progress && (
          <section className="game-panel mt-7 flex items-center gap-4 p-4" aria-label="Karakter tersimpan">
            <img
              src={CLASS_IMG[progress.classId]}
              alt={`Portrait ${classDef(progress.classId).name}`}
              className="h-20 w-14 shrink-0 rounded-xl object-cover object-top"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold">
                {progress.name} <span className="text-sm font-semibold text-sky-300">Lv{progress.level} {classDef(progress.classId).name}</span>
              </p>
              <p className="text-sm text-[var(--dim)]">
                {progress.gold.toLocaleString("id-ID")} Silver · {progress.kills} monster dikalahkan
                {progress.title ? ` · 〈${progress.title}〉` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => startGame(progress)}
              className="shrink-0 rounded-xl bg-gradient-to-b from-sky-400 to-sky-600 px-5 py-3 font-bold text-white shadow-lg shadow-sky-900/50 active:scale-95"
            >
              Lanjutkan
            </button>
          </section>
        )}

        <h2 className="font-display mt-8 text-xl font-bold text-amber-100">
          {progress ? "Atau buat karakter baru" : "Pilih Class"}
        </h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Classless: pilihan ini hanya gear awalmu. Ganti senjata (pedang/tongkat/busur/belati) kapan pun untuk
          mengganti skill, ganti armor untuk mengubah peran. Tidak ada Healer — penyembuhan dari tongkat support & ramuan.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-3 landscape:grid-cols-4 lg:grid-cols-4">
          {CLASSES.map((c) => {
            const active = c.id === selectedClass;
            return (
              <button
                key={c.id}
                type="button"
                aria-label={`Pilih class ${c.name}`}
                aria-pressed={active}
                onClick={() => setSelectedClass(c.id)}
                className={`overflow-hidden rounded-2xl border-2 text-left transition active:scale-[0.98] ${
                  active
                    ? "border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.45)]"
                    : "border-[var(--border)] opacity-85"
                } bg-[var(--surface)]`}
              >
                <div className="relative">
                  <img src={CLASS_IMG[c.id]} alt={`Portrait ${c.name}`} className="h-36 w-full object-cover object-top sm:h-48 landscape:h-[34vh]" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-2 pt-8">
                    <p className="font-display text-lg font-bold leading-tight text-white">{c.name}</p>
                    <p className="text-[11px] font-semibold text-sky-300">{c.role}</p>
                  </div>
                  {active && (
                    <span className="absolute right-2 top-2 rounded-full bg-sky-500 px-2 py-0.5 text-[11px] font-bold text-white">
                      Terpilih
                    </span>
                  )}
                </div>
                <div className="space-y-1 px-3 py-2.5">
                  {(["atk", "def", "hp", "spd"] as const).map((k) => (
                    <div key={k} className="flex items-center gap-2 text-[10px] font-bold uppercase text-[var(--dim)]">
                      <span className="w-7">{k === "spd" ? "SPD" : k.toUpperCase()}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/50">
                        <span
                          className="block h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
                          style={{ width: `${c.stats[k] * 10}%` }}
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <section className="game-panel mt-4 p-4" aria-label={`Detail ${sel.name}`}>
          <p className="text-sm leading-relaxed">{sel.desc}</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {sel.skills.map((s) => (
              <li key={s.id} className="flex gap-2">
                <span aria-hidden>{s.icon}</span>
                <span>
                  <strong>{s.name}</strong>{" "}
                  <span className="text-[var(--dim)]">(Lv{s.unlockLevel}) — {s.desc}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[var(--dim)]">
            Class upgrade: {sel.upgrades.join(" → ")}
          </p>
        </section>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {HIDDEN_CLASSES.map((h) => (
            <div key={h.name} className="rounded-2xl border border-dashed border-purple-400/40 bg-purple-950/30 p-4">
              <p className="text-lg" aria-hidden>🔒</p>
              <p className="font-display font-bold text-purple-200">{h.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{h.desc}</p>
              <p className="mt-1 text-[11px] font-semibold text-purple-300">Hidden class terkunci · {h.hint}</p>
            </div>
          ))}
        </div>

        <section className="mt-6" aria-label="Buat karakter">
          <label htmlFor="char-name" className="text-sm font-bold">Nama Karakter</label>
          <input
            id="char-name"
            value={charName}
            onChange={(e) => { setCharName(e.target.value.slice(0, 16)); setNameError(""); }}
            placeholder="Contoh: Arzan07"
            maxLength={16}
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base outline-none focus:border-sky-400"
          />
          {nameError && <p className="mt-1.5 text-sm text-red-300" role="alert">{nameError}</p>}
          <button
            type="button"
            onClick={() => {
              if (charName.trim().length < 2) {
                setNameError("Nama karakter minimal 2 huruf ya.");
                return;
              }
              startGame(null);
            }}
            className="mt-3 w-full rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 py-4 text-lg font-black tracking-wide text-amber-950 shadow-lg shadow-amber-950/50 active:scale-[0.98]"
          >
            ⚔️ MASUK VALDORIA SEBAGAI {sel.name.toUpperCase()}
          </button>
          {progress && (
            <p className="mt-2 text-center text-xs text-[var(--dim)]">
              Karakter baru akan menimpa simpanan {progress.name} saat tersimpan otomatis.
            </p>
          )}
        </section>

        <footer className="mt-8 rounded-2xl border border-[var(--border)] bg-black/25 p-4 text-center text-xs leading-relaxed text-[var(--dim)]">
          <strong className="text-[var(--text)]">Prototipe playable</strong> — dunia, combat, quest, dan progres
          tersimpan sudah bisa dimainkan. Pemain lain &amp; chat dunia masih simulasi;
          server multiplayer asli adalah tahap berikutnya.
        </footer>
      </main>

      {showSource && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-2 pb-safe sm:items-center" role="dialog" aria-modal="true" aria-label="Source code Valdoria">
          <div className="game-panel max-h-[92%] w-full max-w-2xl overflow-y-auto p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-amber-100">💻 Source Code Valdoria</h2>
              <button
                type="button"
                aria-label="Tutup panel source code"
                onClick={() => setShowSource(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lg font-bold active:scale-95"
              >
                ✕
              </button>
            </div>
            <SourcePanel assets={SOURCE_ASSETS} />
          </div>
        </div>
      )}
    </div>
  );
}

// ================= Layar Game =================

function GameScreen({ game: g, bump, onExitToMenu }: { game: Game; bump: () => void; onExitToMenu: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef({ joyX: 0, joyY: 0, keys: new Set<string>() });
  const [panel, setPanel] = useState<Panel>(null);
  const [npcId, setNpcId] = useState<string | null>(null);
  const [chatText, setChatText] = useState("");
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [saveNote, setSaveNote] = useState("Progres tersimpan otomatis");
  const [confirmReset, setConfirmReset] = useState(false);
  const joyRef = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ dx: number; dy: number } | null>(null);
  const attackHoldRef = useRef<number | null>(null);

  const showError = useCallback((msg: string | null) => {
    if (!msg) return;
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, text: msg }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);

  const save = useCallback(async () => {
    try {
      await api.saveProgress({ progress: toProgress(g) });
      setSaveNote(`Tersimpan ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`);
    } catch {
      setSaveNote("Gagal menyimpan — coba lagi sebentar");
    }
  }, [g]);

  // Loop game + render
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let tickAcc = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      update(g, dt, inputRef.current);
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (canvas && wrap) {
        const w = wrap.clientWidth, h = wrap.clientHeight;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          render(g, ctx, w, h);
        }
      }
      const mm = minimapRef.current;
      if (mm) {
        const mctx = mm.getContext("2d");
        if (mctx) {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          if (mm.width !== 148 * dpr) { mm.width = 148 * dpr; mm.height = 97 * dpr; }
          mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderMinimap(g, mctx, 148, 97);
        }
      }
      // Toast dari engine → UI
      if (g.toasts.length > 0) {
        const fresh = g.toasts.splice(0, g.toasts.length);
        setToasts((t) => [...t, ...fresh].slice(-4));
        for (const f of fresh) {
          window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== f.id)), 3400);
        }
      }
      tickAcc += dt;
      if (tickAcc > 0.12) { tickAcc = 0; bump(); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [g, bump]);

  // Autosave
  useEffect(() => {
    const iv = window.setInterval(() => { void save(); }, 8000);
    const onVis = () => { if (document.visibilityState === "hidden") void save(); };
    document.addEventListener("visibilitychange", onVis);
    const t = window.setTimeout(() => { void save(); }, 1500);
    return () => {
      window.clearInterval(iv);
      window.clearTimeout(t);
      document.removeEventListener("visibilitychange", onVis);
      void save();
    };
  }, [save]);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      inputRef.current.keys.add(k);
      if (k === " " || k === "j") basicAttack(g);
      if (k === "1" || k === "2" || k === "3") showError(useSkill(g, Number(k) - 1));
      if (k === "q") showError(usePotion(g, "potion_hp"));
      if (k === "e") {
        const npc = nearestNpc(g);
        if (npc) { setNpcId(npc.id); setPanel("npc"); }
      }
      if (k === "i") setPanel((p) => (p === "tas" ? null : "tas"));
      if (k === "c") setPanel((p) => (p === "karakter" ? null : "karakter"));
      bump();
    };
    const up = (e: KeyboardEvent) => inputRef.current.keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [g, bump, showError]);

  const st = stats(g);
  const skills = currentSkills(g);
  const weaponType = currentWeaponType(g);
  const armorType = currentArmorType(g);
  const gatherNode = nearestGatherNode(g);
  const zk = zoneKind(g.x, g.y);
  const quest = currentQuest(g);
  const npc = nearestNpc(g);
  const potionHp = g.inventory.find((i) => i.slot === "potion_hp")?.qty ?? 0;
  const boss = g.enemies.find((e) => e.kind === "golem" && e.alive && (e.aggro || e.hp < e.maxHp));
  const banner = g.banner && g.time < g.banner.until ? g.banner : null;

  const onCanvasTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    const scale = viewScale(rect.width, rect.height);
    const vw = rect.width / scale, vh = rect.height / scale;
    const camX = Math.max(vw / 2 - 60, Math.min(WORLD_W - vw / 2 + 60, g.camX));
    const camY = Math.max(vh / 2 - 60, Math.min(WORLD_H - vh / 2 + 60, g.camY));
    g.moveTarget = {
      x: camX + (px - rect.width / 2) / scale,
      y: camY + (py - rect.height / 2) / scale,
    };
  };

  const joyHandlers = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      joyRef.current = { id: e.pointerId, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
      e.currentTarget.setPointerCapture(e.pointerId);
      moveJoy(e);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (joyRef.current?.id === e.pointerId) moveJoy(e);
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => endJoy(e),
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => endJoy(e),
  };
  const moveJoy = (e: React.PointerEvent<HTMLDivElement>) => {
    const j = joyRef.current;
    if (!j) return;
    let dx = e.clientX - j.cx, dy = e.clientY - j.cy;
    const len = Math.hypot(dx, dy);
    const max = 44;
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    setJoyKnob({ dx, dy });
    const dead = 7;
    inputRef.current.joyX = Math.abs(dx) < dead ? 0 : dx / max;
    inputRef.current.joyY = Math.abs(dy) < dead ? 0 : dy / max;
  };
  const endJoy = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyRef.current?.id !== e.pointerId) return;
    joyRef.current = null;
    setJoyKnob(null);
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
  };

  const startAttackHold = () => {
    basicAttack(g);
    bump();
    if (attackHoldRef.current) window.clearInterval(attackHoldRef.current);
    attackHoldRef.current = window.setInterval(() => basicAttack(g), 220);
  };
  const stopAttackHold = () => {
    if (attackHoldRef.current) window.clearInterval(attackHoldRef.current);
    attackHoldRef.current = null;
  };

  return (
    <OneScreen maxWidth="100%" className="bg-[#0b1220] text-[var(--text)]">
      <OneScreen.Fill>
        <div ref={wrapRef} className="relative h-full w-full overflow-hidden select-none">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full touch-none"
            aria-label="Dunia Valdoria Online"
            onPointerDown={onCanvasTap}
          />

          {/* Profil + bar */}
          <div className="hud-chip absolute left-2 top-2 z-10 flex origin-top-left items-center gap-2 p-2 pr-3 pt-safe landscape:scale-[0.85]">
            <img src={CLASS_IMG[g.classId]} alt="" className="h-12 w-10 rounded-lg object-cover object-top" />
            <div className="w-36 sm:w-44">
              <p className="truncate text-sm font-bold leading-tight">
                {g.name} <span className="text-sky-300">Lv{g.level}</span>
                <span className="ml-1 text-[11px] font-semibold text-slate-200">🥈 {Math.floor(g.gold).toLocaleString("id-ID")}</span>
              </p>
              <Bar frac={g.hp / st.maxHp} color="linear-gradient(90deg,#16a34a,#4ade80)" label={`${Math.ceil(g.hp)}/${st.maxHp}`} />
              <Bar frac={g.mp / st.maxMp} color="linear-gradient(90deg,#7c3aed,#a78bfa)" label={`${Math.floor(g.mp)}/${st.maxMp}`} />
              <Bar
                frac={g.level >= LEVEL_CAP ? 1 : g.xp / xpNeed(g.level)}
                color="linear-gradient(90deg,#d97706,#fbbf24)"
                label={g.level >= LEVEL_CAP ? "MAX" : `XP ${Math.floor(g.xp)}/${xpNeed(g.level)}`}
                thin
              />
            </div>
          </div>

          {/* Minimap + zona */}
          <div className="absolute right-2 top-2 z-10 origin-top-right pt-safe landscape:scale-[0.8]">
            <div className="hud-chip overflow-hidden p-1">
              <canvas ref={minimapRef} style={{ width: 148, height: 97 }} className="block rounded-lg" aria-label="Minimap Valdoria" />
            </div>
            <p className={`hud-chip mt-1 px-2 py-1 text-center text-[11px] font-bold ${zk === "red" ? "text-red-300" : zk === "yellow" ? "text-yellow-200" : "text-amber-100"}`}>
              {g.zone}<span className="block text-[9.5px] font-semibold opacity-90">{ZONE_LABEL[zk]}</span>
            </p>
          </div>

          {/* Boss bar */}
          {boss && (
            <div className="absolute left-1/2 top-24 z-10 w-[min(420px,72vw)] -translate-x-1/2">
              <p className="text-center font-display text-sm font-bold text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                ★ Golem Kristal · Mini Boss Lv8 ★
              </p>
              <div className="mt-1 h-4 overflow-hidden rounded-full border border-amber-500/70 bg-black/70">
                <div
                  className="h-full bg-gradient-to-r from-red-700 via-red-500 to-amber-500 transition-all duration-200"
                  style={{ width: `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Banner zona / level up */}
          {banner && (
            <div key={banner.title + banner.until} className="banner-in pointer-events-none absolute left-1/2 top-[22%] z-10 -translate-x-1/2 text-center">
              <p className="font-display text-3xl font-black tracking-wide text-amber-100 drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)] sm:text-4xl">
                {banner.title}
              </p>
              <p className="mt-1 text-sm font-semibold text-sky-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">{banner.sub}</p>
            </div>
          )}

          {/* Quest tracker */}
          <button
            type="button"
            aria-label="Lihat quest aktif"
            onClick={() => setPanel("quest")}
            className="hud-chip absolute right-2 top-[168px] z-10 w-40 p-2 text-left active:scale-[0.98] landscape:top-[126px] landscape:w-36"
          >
            <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">Quest</p>
            <p className="text-xs font-bold leading-snug">{quest.title}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--dim)]">
              {g.questState === "available" && `Bicara dengan ${quest.giver}`}
              {g.questState === "active" && `${quest.objective}: ${g.questProgress}/${quest.count}`}
              {g.questState === "ready" && `Selesai! Kembali ke ${quest.giver}`}
            </p>
          </button>

          {/* Menu tombol */}
          <nav className="absolute left-2 top-[118px] z-10 grid grid-cols-2 gap-1.5 landscape:left-1/2 landscape:top-2 landscape:flex landscape:max-w-[50vw] landscape:-translate-x-1/2 landscape:flex-wrap landscape:justify-center" aria-label="Menu game">
            {([
              ["tas", "🎒 Tas"],
              ["destiny", "🌳 Destiny"],
              ["craft", "🔨 Craft"],
              ["market", "🏪 Market"],
              ["pulau", "🏝️ Pulau"],
              ["karakter", "👤 Status"],
              ["quest", "📜 Quest"],
              ["guild", "🏰 Guild"],
              ["chat", "💬 Chat"],
              ["kode", "💻 Kode"],
              ["bantuan", "❓ Bantuan"],
            ] as [Panel, string][]).map(([p, label]) => (
              <button
                key={label}
                type="button"
                aria-label={`Buka ${label.replace(/^\S+\s/, "")}`}
                onClick={() => setPanel(panel === p ? null : p)}
                className={`hud-chip px-2.5 py-1.5 text-left text-[11px] font-bold active:scale-95 ${panel === p ? "text-sky-300" : ""}`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Chat preview */}
          <button
            type="button"
            aria-label="Buka chat dunia"
            onClick={() => setPanel("chat")}
            className="absolute bottom-[104px] left-2 z-10 w-[min(300px,58vw)] rounded-xl bg-black/45 px-2.5 py-1.5 text-left backdrop-blur-[2px] landscape:bottom-2 landscape:left-[148px] landscape:w-72"
          >
            {g.chat.slice(-3).map((m) => (
              <p key={m.id} className="truncate text-[11px] leading-relaxed">
                <span className={m.kind === "system" ? "font-bold text-amber-300" : m.kind === "self" ? "font-bold text-emerald-300" : "font-bold text-sky-300"}>
                  [{m.kind === "system" ? "Sistem" : m.name}]
                </span>{" "}
                <span className="text-white/90">{m.text}</span>
              </p>
            ))}
          </button>

          {/* Tombol bicara NPC */}
          {npc && panel !== "npc" && (
            <button
              type="button"
              aria-label={`Bicara dengan ${npc.name}`}
              onClick={() => { setNpcId(npc.id); setPanel("npc"); }}
              className="absolute bottom-[254px] left-1/2 z-10 -translate-x-1/2 rounded-full border border-amber-400/70 bg-amber-500/90 px-5 py-2.5 font-bold text-amber-950 shadow-lg active:scale-95"
            >
              💬 Bicara: {npc.name}
            </button>
          )}

          {/* Tombol kontekstual: gathering / portal / mount / keluar dungeon */}
          <div className="absolute bottom-[196px] left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5">
            {gatherNode && !panel && (
              <button
                type="button"
                aria-label={GATHER_LABEL[gatherNode.kind]}
                onPointerDown={(e) => { e.preventDefault(); showError(gather(g)); bump(); }}
                className="rounded-full border border-emerald-300/70 bg-emerald-600/95 px-5 py-2.5 font-bold text-white shadow-lg active:scale-95"
              >
                {GATHER_LABEL[gatherNode.kind]} ({gatherNode.amount}×)
              </button>
            )}
            {nearPortal(g) && !panel && (
              <button
                type="button"
                aria-label="Masuk Dungeon Gua Kristal"
                onClick={() => { showError(enterDungeon(g)); bump(); }}
                className="rounded-full border border-purple-300/70 bg-purple-700/95 px-5 py-2.5 font-bold text-white shadow-lg active:scale-95"
              >
                🕳️ Masuk Dungeon (3 wave + boss)
              </button>
            )}
            {g.dungeon && !panel && (
              <button
                type="button"
                aria-label="Keluar dungeon"
                onClick={() => { exitDungeon(g); bump(); }}
                className="rounded-full border border-slate-300/60 bg-slate-800/95 px-5 py-2 font-bold text-white shadow-lg active:scale-95"
              >
                Keluar Dungeon (wave {g.dungeon.wave}/3)
              </button>
            )}
          </div>
          <button
            type="button"
            aria-label={g.mounted ? "Turun dari mount" : "Naik mount Kuda Kristal"}
            onPointerDown={(e) => { e.preventDefault(); showError(toggleMount(g)); bump(); }}
            className={`absolute bottom-[168px] right-4 z-10 flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full border-2 font-bold text-white shadow-lg active:scale-95 ${g.mounted ? "border-amber-300 bg-amber-600/95" : "border-white/40 bg-slate-800/90"}`}
          >
            <span className="text-xl leading-none" aria-hidden>🐴</span>
            <span className="text-[8.5px]">{g.mounted ? "TURUN" : "MOUNT"}</span>
          </button>
          <p className="hud-chip absolute bottom-[150px] left-2 z-10 px-2.5 py-1 text-[11px] font-bold">
            {WEAPONS[weaponType].icon} {WEAPONS[weaponType].label} · {ARMORS[armorType].icon} {ARMORS[armorType].label}
          </p>

          {/* Peringatan Zona Merah */}
          {g.pendingRedWarning && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4" role="alertdialog" aria-modal="true" aria-label="Peringatan Zona Merah">
              <div className="game-panel w-full max-w-md border-red-500/70 p-5 text-center">
                <p className="text-4xl" aria-hidden>🔴☠️</p>
                <h2 className="font-display mt-2 text-2xl font-black text-red-300">ZONA MERAH — FULL LOOT</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
                  Di Tanah Merah Kristal, raider (pemain simulasi) bebas menyerangmu.
                  Kalau mati, <strong className="text-red-200">sebagian material &amp; ramuan di tasmu dirampas</strong> —
                  equipment yang terpasang tetap aman (versi ramah prototipe).
                  Imbalannya: silver, fame, dan hasil gathering tertinggi di Valdoria.
                  Simpan loot berharga di storage Pulau dulu kalau ragu.
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => { g.pendingRedWarning = false; bump(); }}
                    className="flex-1 rounded-xl bg-white/10 py-3 font-bold active:scale-95"
                  >
                    Mundur, belum siap
                  </button>
                  <button
                    type="button"
                    onClick={() => { confirmRedZone(g); bump(); }}
                    className="flex-1 rounded-xl bg-gradient-to-b from-red-500 to-red-800 py-3 font-black text-white active:scale-95"
                  >
                    Gas masuk Zona Merah
                  </button>
                </div>
              </div>
            </div>
          )}

          <p className="pointer-events-none absolute bottom-[318px] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/65 px-3 py-1 text-[11px] font-bold text-sky-200 landscape:hidden">
            🔄 Putar HP ke landscape
          </p>

          {/* Toast */}
          <div className="pointer-events-none absolute bottom-[306px] left-1/2 z-20 flex w-[min(420px,92vw)] -translate-x-1/2 flex-col items-center gap-1.5">
            {toasts.map((t) => (
              <p key={t.id} className="toast-in rounded-full bg-black/75 px-4 py-1.5 text-center text-xs font-bold text-amber-100">
                {t.text}
              </p>
            ))}
          </div>

          {/* Joystick */}
          <div
            role="application"
            aria-label="Joystick gerak"
            className="absolute bottom-6 left-5 z-10 h-[124px] w-[124px] touch-none rounded-full border-2 border-white/25 bg-black/30 backdrop-blur-[2px] landscape:bottom-4 landscape:left-4 landscape:h-[108px] landscape:w-[108px]"
            {...joyHandlers}
          >
            <div
              className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full border border-amber-300/60 bg-gradient-to-b from-slate-600/90 to-slate-800/90 shadow-lg"
              style={{ transform: `translate(calc(-50% + ${joyKnob?.dx ?? 0}px), calc(-50% + ${joyKnob?.dy ?? 0}px))` }}
            />
          </div>

          {/* Tombol combat */}
          <div className="absolute bottom-5 right-4 z-10 h-[168px] w-[168px] origin-bottom-right landscape:bottom-3 landscape:scale-[0.88]">
            <button
              type="button"
              aria-label="Serang"
              onPointerDown={(e) => { e.preventDefault(); startAttackHold(); }}
              onPointerUp={stopAttackHold}
              onPointerLeave={stopAttackHold}
              onPointerCancel={stopAttackHold}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute bottom-0 right-0 flex h-[82px] w-[82px] touch-none flex-col items-center justify-center rounded-full border-2 border-red-300/70 bg-gradient-to-b from-red-500/95 to-red-800/95 font-black text-white shadow-[0_8px_24px_rgba(220,38,38,0.5)] active:scale-95"
            >
              <span className="text-2xl" aria-hidden>⚔️</span>
              <span className="text-[11px]">SERANG</span>
            </button>
            {skills.map((s, i) => {
              const cd = g.skillCds[i] ?? 0;
              const locked = g.level < s.unlockLevel;
              const pos = [
                "bottom-[92px] right-[6px]",
                "bottom-[64px] right-[86px]",
                "bottom-[2px] right-[96px]",
              ][i];
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Skill ${s.name}${locked ? `, terbuka di level ${s.unlockLevel}` : ""}`}
                  onPointerDown={(e) => { e.preventDefault(); showError(useSkill(g, i)); bump(); }}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`absolute ${pos} flex h-[60px] w-[60px] touch-none flex-col items-center justify-center overflow-hidden rounded-full border-2 font-bold text-white shadow-lg active:scale-95 ${
                    locked
                      ? "border-slate-500/60 bg-slate-800/90 opacity-70"
                      : "border-sky-300/70 bg-gradient-to-b from-sky-500/95 to-indigo-800/95"
                  }`}
                >
                  <span className="text-xl leading-none" aria-hidden>{locked ? "🔒" : s.icon}</span>
                  <span className="mt-0.5 px-1 text-center text-[8.5px] leading-tight">
                    {locked ? `Lv${s.unlockLevel}` : s.name}
                  </span>
                  {cd > 0 && (
                    <span
                      className="absolute inset-x-0 bottom-0 bg-black/65"
                      style={{ height: `${(cd / s.cooldown) * 100}%` }}
                    />
                  )}
                  {cd > 0 && <span className="absolute inset-0 flex items-center justify-center text-sm font-black">{cd.toFixed(0)}</span>}
                </button>
              );
            })}
            <button
              type="button"
              aria-label={`Minum Ramuan HP, sisa ${potionHp}`}
              onPointerDown={(e) => { e.preventDefault(); showError(usePotion(g, "potion_hp")); bump(); }}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute bottom-[104px] right-[76px] flex h-[50px] w-[50px] touch-none flex-col items-center justify-center rounded-full border-2 border-rose-300/70 bg-gradient-to-b from-rose-500/95 to-rose-800/95 font-bold text-white shadow-lg active:scale-95"
            >
              <span className="text-lg leading-none" aria-hidden>🧪</span>
              <span className="text-[10px]">HP ×{potionHp}</span>
            </button>
          </div>

          {/* Panel */}
          {panel && (
            <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/45 p-2 pb-safe sm:items-center" role="dialog" aria-modal="true">
              <div className="game-panel max-h-[86%] w-full max-w-lg overflow-y-auto p-4 landscape:max-h-[94%] landscape:max-w-3xl">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-amber-100">
                    {panel === "tas" && "🎒 Tas & Equipment"}
                    {panel === "destiny" && "🌳 Destiny Board Valdoria"}
                    {panel === "craft" && "🔨 Refining & Crafting"}
                    {panel === "market" && "🏪 Market Kota Valdoria"}
                    {panel === "pulau" && "🏝️ Pulau Pribadi"}
                    {panel === "guild" && "🏰 Guild & Wilayah"}
                    {panel === "karakter" && "👤 Status Karakter"}
                    {panel === "quest" && "📜 Quest"}
                    {panel === "chat" && "💬 Chat Dunia (simulasi)"}
                    {panel === "kode" && "💻 Source Code Valdoria"}
                    {panel === "bantuan" && "❓ Bantuan"}
                    {panel === "npc" && (g.npcs.find((n) => n.id === npcId)?.name ?? "NPC")}
                  </h2>
                  <button
                    type="button"
                    aria-label="Tutup panel"
                    onClick={() => setPanel(null)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lg font-bold active:scale-95"
                  >
                    ✕
                  </button>
                </div>
                {panel === "tas" && <BagPanel g={g} bump={bump} showError={showError} />}
                {panel === "destiny" && <DestinyPanel g={g} />}
                {panel === "craft" && <CraftPanel g={g} bump={bump} showError={showError} />}
                {panel === "market" && <MarketPanel g={g} bump={bump} showError={showError} />}
                {panel === "pulau" && <IslandPanel g={g} bump={bump} showError={showError} />}
                {panel === "guild" && <GuildPanel g={g} />}
                {panel === "karakter" && (
                  <CharacterPanel
                    g={g} saveNote={saveNote} confirmReset={confirmReset}
                    setConfirmReset={setConfirmReset}
                    onReset={async () => {
                      try { await api.resetProgress({}); } catch { /* tetap keluar */ }
                      onExitToMenu();
                    }}
                    onSave={() => { void save(); }}
                    onExit={async () => { await save(); onExitToMenu(); }}
                  />
                )}
                {panel === "quest" && <QuestPanel g={g} />}
                {panel === "chat" && (
                  <div>
                    <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-xl bg-black/35 p-3">
                      {g.chat.map((m) => (
                        <p key={m.id} className="text-sm leading-relaxed">
                          <span className={m.kind === "system" ? "font-bold text-amber-300" : m.kind === "self" ? "font-bold text-emerald-300" : "font-bold text-sky-300"}>
                            [{m.kind === "system" ? "Sistem" : m.name}]
                          </span>{" "}
                          {m.text}
                        </p>
                      ))}
                    </div>
                    <form
                      className="mt-3 flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendChat(g, chatText);
                        setChatText("");
                        bump();
                      }}
                    >
                      <input
                        aria-label="Tulis pesan chat dunia"
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value.slice(0, 120))}
                        placeholder="Tulis pesan… (pemain simulasi bisa membalas)"
                        className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-black/35 px-3 py-2.5 outline-none focus:border-sky-400"
                      />
                      <button type="submit" className="rounded-xl bg-sky-600 px-4 font-bold text-white active:scale-95">
                        Kirim
                      </button>
                    </form>
                  </div>
                )}
                {panel === "kode" && <SourcePanel assets={SOURCE_ASSETS} />}
                {panel === "bantuan" && <HelpPanel />}
                {panel === "npc" && (
                  <NpcPanel
                    g={g} npcId={npcId} bump={bump} showError={showError}
                    close={() => setPanel(null)}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </OneScreen.Fill>
    </OneScreen>
  );
}

function Bar({ frac, color, label, thin }: { frac: number; color: string; label: string; thin?: boolean }) {
  return (
    <div className={`relative mt-1 overflow-hidden rounded-full bg-black/60 ${thin ? "h-3" : "h-4"}`}>
      <div
        className="h-full rounded-full transition-all duration-200"
        style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%`, background: color }}
      />
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {label}
      </span>
    </div>
  );
}

function itemStatsText(item: Item): string {
  const parts: string[] = [];
  if (item.atk) parts.push(`ATK +${item.atk}`);
  if (item.def) parts.push(`DEF +${item.def}`);
  if (item.hp) parts.push(`HP +${item.hp}`);
  return parts.join(" · ");
}


function DestinyPanel({ g }: { g: Game }) {
  const branches = ["combat", "gathering", "refining", "crafting"] as const;
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Progresi ala Albion: setiap aktivitas memberi <strong className="text-[var(--text)]">Fame</strong> ke node-nya.
        Node terbuka memberi bonus nyata — bukan sekadar angka.
      </p>
      {branches.map((branch) => (
        <div key={branch} className="mt-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">{BRANCH_LABEL[branch]}</h3>
          <div className="mt-1.5 space-y-1.5">
            {DESTINY_NODES.filter((n) => n.branch === branch).map((n) => {
              const fame = g.destiny[n.id] ?? 0;
              const unlocked = destinyUnlocked(g, n.id);
              return (
                <div key={n.id} className={`rounded-xl px-3 py-2.5 ${unlocked ? "border border-emerald-500/50 bg-emerald-500/10" : "bg-black/30"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold">{n.icon} {n.name} {unlocked && <span className="text-emerald-300">✅ Terbuka</span>}</p>
                    <p className="shrink-0 text-xs font-bold text-purple-300">{Math.min(fame, n.fameNeed)}/{n.fameNeed} Fame</p>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--dim)]">{n.desc}</p>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/60">
                    <div className={`h-full ${unlocked ? "bg-emerald-400" : "bg-purple-400"}`} style={{ width: `${Math.min(100, (fame / n.fameNeed) * 100)}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-amber-200">Bonus: {n.bonus}</p>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function CraftPanel({ g, bump, showError }: { g: Game; bump: () => void; showError: (m: string | null) => void }) {
  const matCount = (name: string) =>
    g.inventory.filter((i) => i.slot === "material" && i.name === name).reduce((a, i) => a + i.qty, 0);
  const section = (kind: "refine" | "craft", title: string, desc: string) => (
    <div className="mt-4">
      <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">{title}</h3>
      <p className="mt-0.5 text-xs text-[var(--dim)]">{desc}</p>
      <div className="mt-1.5 space-y-1.5">
        {RECIPES.filter((r) => r.kind === kind).map((r) => {
          const locked = r.requireNode ? !destinyUnlocked(g, r.requireNode) : false;
          const ready = canCraft(g, r.id);
          return (
            <div key={r.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
              <span className="text-2xl" aria-hidden>{locked ? "🔒" : r.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{r.name}</span>
                <span className="block text-[11px] text-[var(--dim)]">
                  {r.inputs.map((i) => `${i.name} ${matCount(i.name)}/${i.qty}`).join(" + ")} → {r.outputDesc}
                  {locked && ` · buka node Destiny dulu`}
                </span>
              </span>
              <button
                type="button"
                aria-label={`${kind === "refine" ? "Refine" : "Craft"} ${r.name}`}
                onClick={() => { showError(doRecipe(g, r.id)); bump(); }}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-black active:scale-95 ${ready ? "bg-amber-500 text-amber-950" : "bg-white/10 text-[var(--dim)]"}`}
              >
                {kind === "refine" ? "Refine" : "Craft"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Ekonomi pemain: <strong className="text-[var(--text)]">gathering → refining → crafting</strong>.
        Material dari node ⛏️🪓💠 di dunia (hasil terbesar di Zona Merah), atau beli di Market.
        Gear hasil craft bisa dipakai untuk mengganti skill &amp; peranmu.
      </p>
      {section("refine", "🔥 Refining", "Ubah material mentah jadi bahan crafting. Fame ke cabang Refining.")}
      {section("craft", "🔨 Crafting", "Buat senjata/armor Tier 2-3 dan ramuan. Fame ke cabang Crafting.")}
    </div>
  );
}

function MarketPanel({ g, bump, showError }: { g: Game; bump: () => void; showError: (m: string | null) => void }) {
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Harga bergerak mengikuti supply/demand (simulasi pemain lain): sering dibeli harga naik,
        sering dijual harga turun. Pajak pasar <strong className="text-[var(--text)]">5%</strong> (member guild 3% saat guild aktif).
        Mata uang: <strong className="text-[var(--text)]">Silver 🥈 {Math.floor(g.gold).toLocaleString("id-ID")}</strong>
      </p>
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5">
        <span className="text-3xl" aria-hidden>🐴</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">Kuda Kristal (Mount)</span>
          <span className="block text-[11px] text-[var(--dim)]">Kecepatan +65% saat dinaiki, tidak bisa menyerang/gathering. {g.mountOwned ? "Sudah kamu miliki — tombol 🐴 di layar game." : ""}</span>
        </span>
        <button
          type="button"
          aria-label={`Beli mount Kuda Kristal seharga ${MOUNT_PRICE} Silver`}
          disabled={g.mountOwned}
          onClick={() => { showError(buyMount(g)); bump(); }}
          className="shrink-0 rounded-lg bg-amber-500 px-3 py-2 text-xs font-black text-amber-950 active:scale-95 disabled:opacity-50"
        >
          {g.mountOwned ? "Dimiliki" : `${MOUNT_PRICE}🥈`}
        </button>
      </div>
      <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-amber-300">Beli (harga pemain, bergerak)</h3>
      <div className="mt-1.5 space-y-1.5">
        {MARKET_LISTINGS.map((l) => {
          const price = listingPrice(g, l);
          const trend = (g.market[l.name] ?? 1) >= 1.05 ? "📈 naik" : (g.market[l.name] ?? 1) <= 0.95 ? "📉 turun" : "➡️ stabil";
          return (
            <div key={l.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
              <span className="text-2xl" aria-hidden>{l.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{l.name}</span>
                <span className="block text-[11px] text-[var(--dim)]">{l.desc} · harga {trend}</span>
              </span>
              <button
                type="button"
                aria-label={`Beli ${l.name} seharga ${price} Silver`}
                onClick={() => { showError(buyListing(g, l.id)); bump(); }}
                className="shrink-0 rounded-lg bg-sky-600 px-3 py-2 text-xs font-black text-white active:scale-95"
              >
                {price}🥈
              </button>
            </div>
          );
        })}
      </div>
      <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-amber-300">Jual dari Tas (setelah pajak 5%)</h3>
      {g.inventory.length === 0 && <p className="mt-2 text-sm text-[var(--dim)]">Tas kosong.</p>}
      <div className="mt-1.5 space-y-1.5">
        {g.inventory.map((item) => (
          <div key={item.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold" style={{ color: GRADE_COLOR[item.grade] }}>
                {item.icon ? `${item.icon} ` : ""}{item.name}{item.qty > 1 ? ` ×${item.qty}` : ""}
              </span>
              <span className="block text-[11px] text-[var(--dim)]">{SLOT_LABEL[item.slot]} · {GRADE_LABEL[item.grade]}{item.tier ? ` · Tier ${item.tier}` : ""}</span>
            </span>
            <button
              type="button"
              aria-label={`Jual ${item.name} di market`}
              onClick={() => { sellItem(g, item.id); bump(); }}
              className="shrink-0 rounded-lg bg-amber-500 px-3 py-2 text-xs font-black text-amber-950 active:scale-95"
            >
              Jual {Math.floor(marketPrice(g, item) * item.qty * 0.95)}🥈
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function IslandPanel({ g, bump, showError }: { g: Game; bump: () => void; showError: (m: string | null) => void }) {
  const now = Date.now();
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Pulau pribadi di lepas Kota Valdoria: tanam Herba Kristal untuk ramuan,
        dan simpan loot di storage yang <strong className="text-[var(--text)]">aman dari full-loot Zona Merah</strong>.
      </p>
      <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-amber-300">🌱 Plot Tanam Herba Kristal (panen 60 detik)</h3>
      <div className="mt-1.5 grid grid-cols-3 gap-2">
        {g.islandCrops.map((readyAt, i) => {
          const state = readyAt === 0 ? "kosong" : now >= readyAt ? "siap" : "tumbuh";
          return (
            <button
              key={i}
              type="button"
              aria-label={state === "kosong" ? `Tanam herba di plot ${i + 1}` : state === "siap" ? `Panen herba plot ${i + 1}` : `Plot ${i + 1} masih tumbuh`}
              onClick={() => { showError(state === "kosong" ? plantCrop(g, i) : harvestCrop(g, i)); bump(); }}
              className={`rounded-xl px-2 py-3 text-center active:scale-95 ${state === "siap" ? "bg-emerald-600/80" : state === "tumbuh" ? "bg-emerald-950/70" : "bg-black/30"}`}
            >
              <span className="block text-2xl" aria-hidden>{state === "kosong" ? "🟫" : state === "siap" ? "🌿" : "🌱"}</span>
              <span className="mt-1 block text-[11px] font-bold">
                {state === "kosong" ? "Tanam" : state === "siap" ? "Panen! +3🌿" : `${Math.ceil((readyAt - now) / 1000)} dtk`}
              </span>
            </button>
          );
        })}
      </div>
      <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-amber-300">📦 Storage Pulau (aman dari full-loot)</h3>
      {g.islandStorage.length === 0 && <p className="mt-2 text-sm text-[var(--dim)]">Storage kosong. Simpan material berharga dari tasmu di sini sebelum masuk Zona Merah.</p>}
      <div className="mt-1.5 space-y-1.5">
        {g.islandStorage.map((item) => (
          <div key={item.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-sm font-bold" style={{ color: GRADE_COLOR[item.grade] }}>
              {item.icon ? `${item.icon} ` : ""}{item.name}{item.qty > 1 ? ` ×${item.qty}` : ""}
            </span>
            <button
              type="button"
              aria-label={`Ambil ${item.name} dari storage pulau`}
              onClick={() => { withdrawFromIsland(g, item.id); bump(); }}
              className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white active:scale-95"
            >
              Ambil
            </button>
          </div>
        ))}
      </div>
      <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-amber-300">🎒 Simpan dari Tas</h3>
      {g.inventory.length === 0 && <p className="mt-2 text-sm text-[var(--dim)]">Tas kosong.</p>}
      <div className="mt-1.5 space-y-1.5">
        {g.inventory.map((item) => (
          <div key={item.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-sm font-bold" style={{ color: GRADE_COLOR[item.grade] }}>
              {item.icon ? `${item.icon} ` : ""}{item.name}{item.qty > 1 ? ` ×${item.qty}` : ""}
            </span>
            <button
              type="button"
              aria-label={`Simpan ${item.name} ke storage pulau`}
              onClick={() => { depositToIsland(g, item.id); bump(); }}
              className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold active:scale-95"
            >
              Simpan
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function GuildPanel({ g }: { g: Game }) {
  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      <p>
        Balai Guild Valdoria — papan pengumuman wilayah. Ini <strong>panel info roadmap</strong>:
        guild territory, GvG, raid 10/20, dan perang wilayah butuh server multiplayer asli,
        jadi di prototipe single-player ini belum bisa dimainkan dan tidak dipura-purakan.
      </p>
      {[
        ["🏰 Guild Territory & GvG", "Guild merebut dan mempertahankan wilayah Zona Merah untuk pajak & sumber daya. Tahap server multiplayer."],
        ["⚔️ Raid 10 / World Boss 20", "Sesuai desain terkunci Valdoria: raid chapter 10 orang, world boss 20 orang."],
        ["🥈 Pajak Guild 3%", "Pajak market member guild 3% (umum 5%) — aktif saat sistem guild rilis."],
        ["🔒 Hidden Class", "Penjaga Kristal & Pemburu Bayangan tetap terkunci, syaratnya rahasia."],
      ].map(([t, d]) => (
        <div key={t} className="rounded-xl bg-black/30 px-3 py-2.5">
          <p className="font-black text-amber-200">{t}</p>
          <p className="mt-0.5 text-[var(--dim)]">{d}</p>
        </div>
      ))}
      <p className="text-[var(--dim)]">
        Guild simulasi yang berkeliaran di kota: Nusantara, KristalBintang, Bayangan.
        Dungeon selesai: {g.dungeonClears}× · Mount: {g.mountOwned ? "Kuda Kristal dimiliki" : "belum punya (beli di Market)"}
      </p>
    </div>
  );
}

function BagPanel({ g, bump, showError }: { g: Game; bump: () => void; showError: (m: string | null) => void }) {
  const slots = [
    ["weapon", g.equipment.weapon],
    ["armor", g.equipment.armor],
    ["accessory", g.equipment.accessory],
  ] as const;
  return (
    <div>
      <p className="text-sm font-bold text-amber-200">🥈 {Math.floor(g.gold).toLocaleString("id-ID")} Silver</p>
      <h3 className="mt-3 text-xs font-black uppercase tracking-wider text-[var(--dim)]">Terpasang</h3>
      <div className="mt-1.5 space-y-1.5">
        {slots.map(([slot, item]) => (
          <div key={slot} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
            <span className="w-20 shrink-0 text-xs font-bold text-[var(--dim)]">{SLOT_LABEL[slot]}</span>
            {item ? (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold" style={{ color: GRADE_COLOR[item.grade] }}>{item.name}</span>
                  <span className="block text-[11px] text-[var(--dim)]">{GRADE_LABEL[item.grade]} · {itemStatsText(item)}</span>
                </span>
                <button
                  type="button"
                  aria-label={`Lepas ${item.name}`}
                  onClick={() => { unequipItem(g, slot); bump(); }}
                  className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold active:scale-95"
                >
                  Lepas
                </button>
              </>
            ) : (
              <span className="text-sm text-[var(--dim)]">— kosong —</span>
            )}
          </div>
        ))}
      </div>
      <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-[var(--dim)]">
        Isi Tas ({g.inventory.length}/40)
      </h3>
      {g.inventory.length === 0 && (
        <p className="mt-2 text-sm text-[var(--dim)]">Tas kosong. Kalahkan monster di Hutan Kristal untuk drop item.</p>
      )}
      <div className="mt-1.5 space-y-1.5">
        {g.inventory.map((item) => (
          <div key={item.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold" style={{ color: GRADE_COLOR[item.grade] }}>
                {item.name}{item.qty > 1 ? ` ×${item.qty}` : ""}
              </span>
              <span className="block text-[11px] text-[var(--dim)]">
                {SLOT_LABEL[item.slot]} · {GRADE_LABEL[item.grade]}{item.tier ? ` · Tier ${item.tier}` : ""}
                {item.weaponType ? ` · ${WEAPONS[item.weaponType].label}` : ""}
                {item.armorType ? ` · ${ARMORS[item.armorType].label}` : ""}
                {itemStatsText(item) ? ` · ${itemStatsText(item)}` : ""}
                {` · jual ${Math.floor(marketPrice(g, item) * item.qty * 0.95)}🥈`}
              </span>
            </span>
            {(item.slot === "weapon" || item.slot === "armor" || item.slot === "accessory") && (
              <button
                type="button"
                aria-label={`Pakai ${item.name}`}
                onClick={() => { equipItem(g, item.id); bump(); }}
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white active:scale-95"
              >
                Pakai
              </button>
            )}
            {(item.slot === "potion_hp" || item.slot === "potion_mp") && (
              <button
                type="button"
                aria-label={`Minum ${item.name}`}
                onClick={() => { showError(usePotion(g, item.slot as "potion_hp" | "potion_mp")); bump(); }}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white active:scale-95"
              >
                Minum
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-[var(--dim)]">
        Ganti senjata = ganti skill (you are what you wear). Jual di Market (harga bergerak, pajak 5%)
        atau simpan loot berharga di storage Pulau sebelum masuk Zona Merah full-loot.
      </p>
    </div>
  );
}

function CharacterPanel({
  g, saveNote, confirmReset, setConfirmReset, onReset, onSave, onExit,
}: {
  g: Game; saveNote: string; confirmReset: boolean;
  setConfirmReset: (v: boolean) => void;
  onReset: () => void; onSave: () => void; onExit: () => void;
}) {
  const st = stats(g);
  const c = classDef(g.classId);
  const rows: [string, string][] = [
    ["Gear awal (class)", `${c.name} — ${c.role}`],
    ["Level", `${g.level} / ${LEVEL_CAP}`],
    ["HP / MP", `${Math.ceil(g.hp)}/${st.maxHp} · ${Math.floor(g.mp)}/${st.maxMp}`],
    ["ATK / DEF", `${st.atk} / ${st.def}`],
    ["Kritikal", `${Math.round(st.crit * 100)}%`],
    ["Silver", Math.floor(g.gold).toLocaleString("id-ID")],
    ["Monster dikalahkan", `${g.kills}`],
    ["Mini boss dikalahkan", `${g.bossKills}`],
    ["Dungeon selesai", `${g.dungeonClears}×`],
    ["Mount", g.mountOwned ? "🐴 Kuda Kristal" : "Belum punya"],
    ["Senjata / Armor", `${WEAPONS[currentWeaponType(g)].label} · ${ARMORS[currentArmorType(g)].label}`],
    ["Destiny Board terbuka", `${DESTINY_NODES.filter((n) => destinyUnlocked(g, n.id)).length}/${DESTINY_NODES.length} node`],
    ["Waktu bermain", `${Math.floor(g.playSeconds / 60)} menit`],
  ];
  return (
    <div>
      <div className="flex items-center gap-3">
        <img src={CLASS_IMG[g.classId]} alt={`Portrait ${c.name}`} className="h-24 w-[72px] rounded-xl object-cover object-top" />
        <div>
          <p className="text-xl font-black">{g.name}</p>
          {g.title && <p className="text-sm font-bold text-amber-300">〈{g.title}〉</p>}
          <p className="text-sm text-[var(--dim)]">{c.name} · Lv{g.level}</p>
          <p className="mt-1 text-[11px] text-emerald-300">{saveNote}</p>
        </div>
      </div>
      <dl className="mt-4 space-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between rounded-lg bg-black/30 px-3 py-2 text-sm">
            <dt className="text-[var(--dim)]">{k}</dt>
            <dd className="font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-[var(--dim)]">Jalur Class Upgrade</h3>
      <ul className="mt-1.5 space-y-1 text-sm">
        {c.upgrades.map((u, i) => {
          const need = [20, 40, 60][i] as number;
          return (
            <li key={u} className={g.level >= need ? "font-bold text-emerald-300" : "text-[var(--dim)]"}>
              {g.level >= need ? "✅" : "🔒"} {u}
            </li>
          );
        })}
        <li className="text-purple-300">🔒 Hidden class: Penjaga Kristal · Pemburu Bayangan (syarat rahasia)</li>
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={onSave} className="rounded-xl bg-sky-600 px-4 py-2.5 font-bold text-white active:scale-95">
          Simpan Sekarang
        </button>
        <button type="button" onClick={onExit} className="rounded-xl bg-white/10 px-4 py-2.5 font-bold active:scale-95">
          Simpan &amp; ke Menu
        </button>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="rounded-xl bg-red-900/70 px-4 py-2.5 font-bold text-red-200 active:scale-95"
          >
            Hapus Karakter
          </button>
        ) : (
          <>
            <button type="button" onClick={onReset} className="rounded-xl bg-red-600 px-4 py-2.5 font-bold text-white active:scale-95">
              Yakin, hapus permanen
            </button>
            <button type="button" onClick={() => setConfirmReset(false)} className="rounded-xl bg-white/10 px-4 py-2.5 font-bold active:scale-95">
              Batal
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function QuestPanel({ g }: { g: Game }) {
  const quest = currentQuest(g);
  return (
    <div>
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
        <p className="font-display font-bold text-amber-100">{quest.title}</p>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{quest.story}</p>
        <p className="mt-2 text-sm font-bold">
          {g.questState === "available" && `📌 Bicara dengan ${quest.giver} di Kota Valdoria (tanda !)`}
          {g.questState === "active" && `🎯 ${quest.objective}: ${g.questProgress}/${quest.count}`}
          {g.questState === "ready" && `✅ Selesai! Kembali ke ${quest.giver} (tanda ?)`}
        </p>
        <p className="mt-1 text-xs text-[var(--dim)]">Hadiah: {quest.rewardText}</p>
        {g.questState === "active" && (
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/60">
            <div className="h-full bg-amber-400" style={{ width: `${(g.questProgress / quest.count) * 100}%` }} />
          </div>
        )}
      </div>
      <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-[var(--dim)]">Rantai Quest Chapter 1</h3>
      <ol className="mt-1.5 space-y-1.5">
        {QUESTS.map((q, i) => {
          const done = i < g.questIndex || (q.repeatable && g.bossKills > 0 && i === g.questIndex && g.questState === "available" && g.kills > 20);
          const current = i === g.questIndex;
          return (
            <li
              key={q.id}
              className={`rounded-lg px-3 py-2 text-sm ${current ? "bg-sky-500/15 font-bold" : "bg-black/30 text-[var(--dim)]"}`}
            >
              {done && !current ? "✅" : current ? "▶️" : "🔒"} {q.title}
              <span className="block text-[11px] font-normal text-[var(--dim)]">
                {q.objective} ×{q.count} · Hadiah: {q.rewardText}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function HelpPanel() {
  const rows: [string, string][] = [
    ["Gerak & Mount", "Joystick kiri bawah, ketuk tanah, atau WASD. Beli Kuda Kristal di Market (500 Silver), tombol 🐴 untuk naik: +65% kecepatan, tidak bisa menyerang."],
    ["You Are What You Wear", "Classless: skill ditentukan senjata yang dipakai (pedang=Knight, tongkat=Mage, busur=Archer, belati=Assassin). Armor pelat=tank, kain=caster, kulit=lincah. Ganti gear di Tas/Market/Craft."],
    ["Destiny Board", "Menu 🌳 Destiny: fame dari combat/gathering/refining/crafting membuka node berbonus nyata (ATK, hasil gathering, resep Tier 3, dll)."],
    ["Gathering → Crafting", "Dekati node ⛏️ bijih / 🪓 kayu / 💠 kristal, tekan tombol gathering. Refining & crafting di menu 🔨. Hasil terbesar di Zona Merah."],
    ["Market & Silver", "Menu 🏪 Market: harga bergerak supply/demand, pajak pasar 5% (guild 3% nanti). Jual material/gear hasil craft untuk Silver."],
    ["Zona Berwarna", "🔵 Biru (Kota+Hutan) aman. 🟡 Kuning (Reruntuhan) PvP simulasi knockdown, loot aman. 🔴 Merah (Tanah Merah, timur jauh) FULL-LOOT: mati kehilangan sebagian material/ramuan tas, equipment aman; reward tertinggi."],
    ["Dungeon & Pulau", "Portal ungu di Reruntuhan: dungeon 3 wave + boss, loot Rare. Menu 🏝️ Pulau: tanam herba + storage aman dari full-loot."],
    ["Quest & Progres", "Kepala Desa Aldric (tanda !) rantai quest Kristal Bintang. Progres tersimpan otomatis. Cap Lv90, tanpa Healer, no pay-to-win."],
  ];
  return (
    <div className="space-y-2">
      {rows.map(([k, v]) => (
        <div key={k} className="rounded-xl bg-black/30 px-3 py-2.5">
          <p className="text-sm font-black text-amber-200">{k}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{v}</p>
        </div>
      ))}
      <p className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2.5 text-sm leading-relaxed">
        Ini <strong>prototipe single-player</strong>: pemain lain, rival PvP zona kuning/merah, harga market,
        dan chat dunia adalah simulasi sistem sandbox ala Albion. Server multiplayer asli
        (guild territory/GvG, raid 10/20, pasar antar pemain sungguhan) adalah tahap berikutnya.
      </p>
    </div>
  );
}

function NpcPanel({
  g, npcId, bump, showError, close,
}: {
  g: Game; npcId: string | null; bump: () => void;
  showError: (m: string | null) => void; close: () => void;
}) {
  const quest = currentQuest(g);
  if (npcId === "aldric") {
    return (
      <div>
        <p className="text-sm leading-relaxed">
          “Selamat datang di Valdoria, <strong>{g.name}</strong>. Kristal Bintang yang menjaga kota ini retak,
          dan monster di luar gerbang makin berani. Valdoria butuh pahlawan — dan sepertinya itu kamu.”
        </p>
        <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
          <p className="font-display font-bold text-amber-100">{quest.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{quest.story}</p>
          <p className="mt-2 text-sm font-bold">
            🎯 {quest.objective} ×{quest.count}
            {g.questState === "active" && ` — progres ${g.questProgress}/${quest.count}`}
          </p>
          <p className="text-xs text-[var(--dim)]">Hadiah: {quest.rewardText}</p>
        </div>
        {g.questState === "available" && (
          <button
            type="button"
            onClick={() => { acceptQuest(g); bump(); close(); }}
            className="mt-4 w-full rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 py-3 font-black text-amber-950 active:scale-[0.98]"
          >
            Terima Quest
          </button>
        )}
        {g.questState === "active" && (
          <p className="mt-4 text-center text-sm font-bold text-sky-300">
            Quest berjalan: {quest.objective} {g.questProgress}/{quest.count}. Semangat!
          </p>
        )}
        {g.questState === "ready" && (
          <button
            type="button"
            onClick={() => { turnInQuest(g); bump(); }}
            className="mt-4 w-full rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 py-3 font-black text-emerald-950 active:scale-[0.98]"
          >
            Selesaikan Quest &amp; Ambil Hadiah
          </button>
        )}
      </div>
    );
  }
  if (npcId === "mira") {
    return (
      <div>
        <p className="text-sm leading-relaxed">
          “Halo, petualang! Pasar Valdoria buka setiap hari. Pajak pasar 5% ya — member guild nanti cuma 3%.
          Ramuan dulu sebelum ke hutan?”
        </p>
        <p className="mt-2 text-sm font-bold text-amber-200">🥈 Silver kamu: {Math.floor(g.gold).toLocaleString("id-ID")}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-label="Beli Ramuan HP seharga 30 Silver"
            onClick={() => { showError(buyPotion(g, "potion_hp")); bump(); }}
            className="rounded-xl bg-rose-600/85 px-3 py-3 font-bold text-white active:scale-95"
          >
            🧪 Ramuan HP<br /><span className="text-xs">30 Silver</span>
          </button>
          <button
            type="button"
            aria-label="Beli Ramuan MP seharga 25 Silver"
            onClick={() => { showError(buyPotion(g, "potion_mp")); bump(); }}
            className="rounded-xl bg-violet-600/85 px-3 py-3 font-bold text-white active:scale-95"
          >
            🔮 Ramuan MP<br /><span className="text-xs">25 Silver</span>
          </button>
        </div>
        <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-[var(--dim)]">
          Jual dari Tas (setelah pajak 5%)
        </h3>
        {g.inventory.length === 0 && <p className="mt-2 text-sm text-[var(--dim)]">Tas kosong, belum ada yang bisa dijual.</p>}
        <div className="mt-1.5 space-y-1.5">
          {g.inventory.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold" style={{ color: GRADE_COLOR[item.grade] }}>
                  {item.name}{item.qty > 1 ? ` ×${item.qty}` : ""}
                </span>
                <span className="block text-[11px] text-[var(--dim)]">
                  {SLOT_LABEL[item.slot]} · {GRADE_LABEL[item.grade]}
                  {itemStatsText(item) ? ` · ${itemStatsText(item)}` : ""}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Jual ${item.name} seharga ${Math.floor(marketPrice(g, item) * item.qty * 0.95)} Silver`}
                onClick={() => { sellItem(g, item.id); bump(); }}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-black text-amber-950 active:scale-95"
              >
                Jual {Math.floor(marketPrice(g, item) * item.qty * 0.95)}🥈
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      <p>
        “Berhenti— oh, kamu petualang baru. Di dalam tembok kota kamu aman; di luar gerbang timur
        Hutan Kristal menunggu, lalu Reruntuhan Bintang tempat Golem Kristal bersarang.”
      </p>
      <p className="text-[var(--dim)]">
        “Ingat aturan Valdoria: tidak ada Healer, jadi bawa ramuan. Raid chapter nanti 10 orang,
        world boss 20 orang. Dan jangan percaya siapa pun yang menjual jalan pintas ke hidden class
        Penjaga Kristal atau Pemburu Bayangan — syaratnya rahasia.”
      </p>
      <p className="text-[var(--dim)]">“Kalau tumbang, Kristal Bintang memulangkanmu ke kota. Selamat berjuang, {g.name}.”</p>
    </div>
  );
}
