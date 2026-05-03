import { pgTable, varchar, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const callLimitsTable = pgTable("call_limits", {
  phoneNumber: varchar("phone_number").primaryKey(),
  callCount: integer("call_count").notNull().default(0),
  lastCallTime: timestamp("last_call_time", { withTimezone: true }),
  blocked: boolean("blocked").notNull().default(false),
});

export const insertCallLimitSchema = createInsertSchema(callLimitsTable);
export type InsertCallLimit = z.infer<typeof insertCallLimitSchema>;
export type CallLimit = typeof callLimitsTable.$inferSelect;
