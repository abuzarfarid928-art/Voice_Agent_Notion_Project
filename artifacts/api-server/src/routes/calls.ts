import { Router, type IRouter } from "express";
import { eq, sql, desc } from "drizzle-orm";
import { db, callLimitsTable } from "@workspace/db";
import { ListCallsQueryParams, UnblockPhoneParams, BlockPhoneParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/calls", async (req, res): Promise<void> => {
  const parsed = ListCallsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { page, limit, blocked } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const pageSize = limit ?? 20;

  let query = db.select().from(callLimitsTable);
  let countQuery = db.select({ count: sql<number>`count(*)` }).from(callLimitsTable);

  if (blocked !== undefined) {
    const filter = eq(callLimitsTable.blocked, blocked);
    query = query.where(filter) as typeof query;
    countQuery = countQuery.where(filter) as typeof countQuery;
  }

  const [rows, countRows] = await Promise.all([
    query.orderBy(desc(callLimitsTable.lastCallTime)).limit(pageSize).offset(offset),
    countQuery,
  ]);

  const total = Number(countRows[0]?.count ?? 0);
  const calls = rows.map((row) => ({
    phoneNumber: row.phoneNumber,
    callCount: row.callCount,
    lastCallTime: row.lastCallTime?.toISOString() ?? null,
    blocked: row.blocked,
  }));

  res.json({ calls, total, page: page ?? 1, limit: pageSize });
});

router.post("/calls/:phoneNumber/unblock", async (req, res): Promise<void> => {
  const params = UnblockPhoneParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .insert(callLimitsTable)
    .values({ phoneNumber: params.data.phoneNumber, callCount: 0, blocked: false })
    .onConflictDoUpdate({
      target: callLimitsTable.phoneNumber,
      set: { blocked: false, callCount: 0 },
    })
    .returning();

  res.json({
    phoneNumber: row.phoneNumber,
    callCount: row.callCount,
    lastCallTime: row.lastCallTime?.toISOString() ?? null,
    blocked: row.blocked,
  });
});

router.post("/calls/:phoneNumber/block", async (req, res): Promise<void> => {
  const params = BlockPhoneParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .insert(callLimitsTable)
    .values({ phoneNumber: params.data.phoneNumber, callCount: 0, blocked: true })
    .onConflictDoUpdate({
      target: callLimitsTable.phoneNumber,
      set: { blocked: true },
    })
    .returning();

  res.json({
    phoneNumber: row.phoneNumber,
    callCount: row.callCount,
    lastCallTime: row.lastCallTime?.toISOString() ?? null,
    blocked: row.blocked,
  });
});

export default router;
