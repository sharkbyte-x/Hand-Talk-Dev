import { pgTable, text, boolean, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const signsTable = pgTable("signs", {
  id: uuid("id").primaryKey().defaultRandom(),
  word: text("word").notNull(),
  language: text("language", { enum: ["ASL", "NASL"] }).notNull(),
  imageUrl: text("image_url"),
  hasSign: boolean("has_sign").notNull().default(true),
  isFingerspelled: boolean("is_fingerspelled").notNull().default(false),
  isNaslEarlyAccess: boolean("is_nasl_early_access").notNull().default(false),
  contributor: text("contributor"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertSignSchema = createInsertSchema(signsTable).omit({ id: true, createdAt: true });
export type InsertSign = z.infer<typeof insertSignSchema>;
export type Sign = typeof signsTable.$inferSelect;
