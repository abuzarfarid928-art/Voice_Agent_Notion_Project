import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db, conversationMemoryTable, callLimitsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [
    convRows,
    callRows,
    blockedRows,
    activeConvRows,
    recentCallRows,
  ] = await Promise.all([
    db.select({
      total: sql<number>`count(*)`,
      totalMessages: sql<number>`sum(context_window_count)`,
    }).from(conversationMemoryTable),
    db.select({ total: sql<number>`sum(call_count)` }).from(callLimitsTable),
    db.select({ count: sql<number>`count(*)` }).from(callLimitsTable).where(sql`blocked = true`),
    db.select({ count: sql<number>`count(*)` }).from(conversationMemoryTable)
      .where(sql`last_updated > ${yesterday.toISOString()}`),
    db.select({ total: sql<number>`sum(call_count)` }).from(callLimitsTable)
      .where(sql`last_call_time > ${yesterday.toISOString()}`),
  ]);

  const totalConversations = Number(convRows[0]?.total ?? 0);
  const totalMessages = Number(convRows[0]?.totalMessages ?? 0);
  const totalCalls = Number(callRows[0]?.total ?? 0);
  const blockedNumbers = Number(blockedRows[0]?.count ?? 0);
  const activeConversations = Number(activeConvRows[0]?.count ?? 0);
  const callsLast24h = Number(recentCallRows[0]?.total ?? 0);
  const messagesLast24h = 0;

  res.json({
    totalConversations,
    totalMessages,
    totalCalls,
    blockedNumbers,
    activeConversations,
    callsLast24h,
    messagesLast24h,
  });
});

export default router;
