import { Router, type IRouter } from "express";
import { eq, ilike, sql, desc } from "drizzle-orm";
import { db, conversationMemoryTable } from "@workspace/db";
import {
  ListConversationsQueryParams,
  GetConversationParams,
  DeleteConversationParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/conversations", async (req, res): Promise<void> => {
  const parsed = ListConversationsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { page, limit, search } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const pageSize = limit ?? 20;

  let query = db.select().from(conversationMemoryTable);
  let countQuery = db.select({ count: sql<number>`count(*)` }).from(conversationMemoryTable);

  if (search) {
    const searchFilter = ilike(conversationMemoryTable.userPhone, `%${search}%`);
    query = query.where(searchFilter) as typeof query;
    countQuery = countQuery.where(searchFilter) as typeof countQuery;
  }

  const [rows, countRows] = await Promise.all([
    query.orderBy(desc(conversationMemoryTable.lastUpdated)).limit(pageSize).offset(offset),
    countQuery,
  ]);

  const total = Number(countRows[0]?.count ?? 0);
  const conversations = rows.map((row) => {
    const history = Array.isArray(row.conversationHistory) ? row.conversationHistory as Array<{role: string; content: string; timestamp?: string}> : [];
    return {
      sessionId: row.sessionId,
      userPhone: row.userPhone,
      conversationHistory: history,
      lastUpdated: row.lastUpdated.toISOString(),
      contextWindowCount: row.contextWindowCount,
      messageCount: history.length,
    };
  });

  res.json({ conversations, total, page: page ?? 1, limit: pageSize });
});

router.get("/conversations/:sessionId", async (req, res): Promise<void> => {
  const params = GetConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select()
    .from(conversationMemoryTable)
    .where(eq(conversationMemoryTable.sessionId, params.data.sessionId));

  if (!row) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const history = Array.isArray(row.conversationHistory) ? row.conversationHistory as Array<{role: string; content: string; timestamp?: string}> : [];

  res.json({
    sessionId: row.sessionId,
    userPhone: row.userPhone,
    conversationHistory: history,
    lastUpdated: row.lastUpdated.toISOString(),
    contextWindowCount: row.contextWindowCount,
    messageCount: history.length,
  });
});

router.delete("/conversations/:sessionId", async (req, res): Promise<void> => {
  const params = DeleteConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(conversationMemoryTable)
    .where(eq(conversationMemoryTable.sessionId, params.data.sessionId))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  res.json({ success: true, message: "Conversation deleted" });
});

export default router;
