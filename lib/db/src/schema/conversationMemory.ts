import { pgTable, varchar, jsonb, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const conversationMemoryTable = pgTable("conversation_memory", {
  sessionId: varchar("session_id").primaryKey(),
  userPhone: varchar("user_phone").notNull(),
  conversationHistory: jsonb("conversation_history").notNull().default([]),
  lastUpdated: timestamp("last_updated", { withTimezone: true }).notNull().defaultNow(),
  contextWindowCount: integer("context_window_count").notNull().default(0),
});

export const insertConversationMemorySchema = createInsertSchema(conversationMemoryTable);
export type InsertConversationMemory = z.infer<typeof insertConversationMemorySchema>;
export type ConversationMemory = typeof conversationMemoryTable.$inferSelect;
