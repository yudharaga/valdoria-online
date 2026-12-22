// Skema Valdoria Online: satu slot simpanan karakter per viewer.
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const saves = sqliteTable("saves", {
  viewerKey: text("viewer_key").primaryKey(),
  // Seluruh progres karakter sebagai JSON tervalidasi zod di action.
  data: text("data").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
