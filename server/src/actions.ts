// Actions Valdoria Online: simpan/muat/hapus progres karakter.
// Gameplay berjalan di client (prototipe single-player + simulasi);
// server hanya menyimpan progres agar tidak hilang saat halaman ditutup.
import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

const itemSchema = z.object({
  id: z.string().max(64),
  name: z.string().max(80),
  slot: z.enum(["weapon", "armor", "accessory", "potion_hp", "potion_mp", "material"]),
  grade: z.enum(["common", "rare", "epic"]),
  atk: z.number().int().min(0).max(9999),
  def: z.number().int().min(0).max(9999),
  hp: z.number().int().min(0).max(99999),
  price: z.number().int().min(0).max(999999),
  qty: z.number().int().min(1).max(999),
  weaponType: z.enum(["sword", "staff", "bow", "dagger"]).optional(),
  armorType: z.enum(["plate", "cloth", "leather"]).optional(),
  tier: z.number().int().min(1).max(8).optional(),
  icon: z.string().max(8).optional(),
});

const progressSchema = z.object({
  name: z.string().trim().min(1).max(16),
  classId: z.enum(["knight", "mage", "archer", "assassin"]),
  level: z.number().int().min(1).max(90),
  xp: z.number().int().min(0).max(10000000),
  gold: z.number().int().min(0).max(100000000),
  hp: z.number().int().min(1).max(1000000),
  mp: z.number().int().min(0).max(1000000),
  x: z.number().min(0).max(10000),
  y: z.number().min(0).max(10000),
  kills: z.number().int().min(0).max(1000000),
  bossKills: z.number().int().min(0).max(100000),
  questIndex: z.number().int().min(0).max(99),
  questProgress: z.number().int().min(0).max(9999),
  questState: z.enum(["available", "active", "ready"]),
  inventory: z.array(itemSchema).max(60),
  equipment: z.object({
    weapon: itemSchema.nullable(),
    armor: itemSchema.nullable(),
    accessory: itemSchema.nullable(),
  }),
  title: z.string().max(60),
  playSeconds: z.number().int().min(0).max(100000000),
  // Sistem Albion-style; default agar save lama tetap terbaca (migrasi aman).
  destiny: z.record(z.string().max(32), z.number().int().min(0).max(1000000)).default({}),
  mountOwned: z.boolean().default(false),
  dungeonClears: z.number().int().min(0).max(100000).default(0),
  islandCrops: z.array(z.number().min(0).max(9999999999999)).max(12).default([]),
  islandStorage: z.array(itemSchema).max(60).default([]),
});

export type Progress = z.infer<typeof progressSchema>;

function viewerKey(ctx: Ctx): string {
  const v = ctx.viewer;
  if (!v) return "owner";
  if (v.source === "local") return `local:${v.userId}`;
  if (v.source === "peer") return `peer:${v.museId}`;
  return `share:${v.shareId}`;
}

export const Actions = {
  loadProgress: defineAction({
    description: "Memuat progres karakter Valdoria Online yang tersimpan, atau null bila belum ada karakter.",
    request: z.object({}),
    response: z.object({
      progress: progressSchema.nullable(),
      updatedAt: z.string().nullable(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.saves)
        .where(eq(schema.saves.viewerKey, viewerKey(ctx)))
        .limit(1);
      const row = rows[0];
      if (!row) return { progress: null, updatedAt: null };
      const parsed = progressSchema.safeParse(JSON.parse(row.data));
      if (!parsed.success) return { progress: null, updatedAt: null };
      return { progress: parsed.data, updatedAt: row.updatedAt.toISOString() };
    },
  }),

  saveProgress: defineAction({
    description: "Menyimpan progres karakter Valdoria Online (level, XP, gold, inventory, equipment, quest, posisi).",
    request: z.object({ progress: progressSchema }),
    response: z.object({ ok: z.boolean(), updatedAt: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const key = viewerKey(ctx);
      const now = new Date();
      await db
        .insert(schema.saves)
        .values({ viewerKey: key, data: JSON.stringify(args.progress), updatedAt: now })
        .onConflictDoUpdate({
          target: schema.saves.viewerKey,
          set: { data: JSON.stringify(args.progress), updatedAt: now },
        });
      return { ok: true, updatedAt: now.toISOString() };
    },
  }),

  resetProgress: defineAction({
    description: "Menghapus karakter Valdoria Online yang tersimpan agar bisa membuat karakter baru.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.saves).where(eq(schema.saves.viewerKey, viewerKey(ctx)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
