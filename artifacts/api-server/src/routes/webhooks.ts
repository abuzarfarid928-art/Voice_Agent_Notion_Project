import { Router, type IRouter } from "express";
import { db, conversationMemoryTable, callLimitsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const MAX_CALLS_PER_DAY = Number(process.env.MAX_CALLS_PER_DAY ?? 3);
const MAX_CALL_DURATION = Number(process.env.MAX_CALL_DURATION_SECONDS ?? 600);
const CONTEXT_WINDOW_LENGTH = Number(process.env.CONTEXT_WINDOW_LENGTH ?? 50);

function twimlError(message: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Say voice="alice">${message}</Say><Hangup/></Response>`;
}

router.post("/webhooks/whatsapp", async (req, res): Promise<void> => {
  const body = req.body as { Body?: string; From?: string; To?: string; MessageSid?: string };
  const userMessage = body.Body ?? "";
  const userNumber = body.From ?? "";
  const agentNumber = body.To ?? "";

  req.log.info({ from: userNumber, to: agentNumber, messageId: body.MessageSid }, "WhatsApp message received");

  const sessionId = userNumber.replace("whatsapp:", "");

  try {
    const [existing] = await db
      .select()
      .from(conversationMemoryTable)
      .where(eq(conversationMemoryTable.sessionId, sessionId));

    const history: Array<{ role: string; content: string; timestamp: string }> = Array.isArray(existing?.conversationHistory)
      ? (existing.conversationHistory as Array<{ role: string; content: string; timestamp: string }>)
      : [];

    history.push({ role: "user", content: userMessage, timestamp: new Date().toISOString() });

    const trimmed = history.slice(-CONTEXT_WINDOW_LENGTH);

    await db
      .insert(conversationMemoryTable)
      .values({
        sessionId,
        userPhone: userNumber,
        conversationHistory: trimmed,
        contextWindowCount: trimmed.length,
      })
      .onConflictDoUpdate({
        target: conversationMemoryTable.sessionId,
        set: {
          conversationHistory: trimmed,
          lastUpdated: new Date(),
          contextWindowCount: trimmed.length,
          userPhone: userNumber,
        },
      });

    const agentResponse = await callOpenAI(trimmed, agentNumber);

    history.push({ role: "assistant", content: agentResponse, timestamp: new Date().toISOString() });
    const trimmedFinal = history.slice(-CONTEXT_WINDOW_LENGTH);

    await db
      .update(conversationMemoryTable)
      .set({
        conversationHistory: trimmedFinal,
        lastUpdated: new Date(),
        contextWindowCount: trimmedFinal.length,
      })
      .where(eq(conversationMemoryTable.sessionId, sessionId));

    const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message to="${userNumber}" from="${agentNumber}">${escapeXml(agentResponse)}</Message></Response>`;
    res.set("Content-Type", "application/xml").send(twiml);
  } catch (err) {
    req.log.error({ err }, "Error handling WhatsApp message");
    const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message to="${userNumber}" from="${agentNumber}">Sorry, I am experiencing technical difficulties. Please try again later.</Message></Response>`;
    res.set("Content-Type", "application/xml").send(twiml);
  }
});

router.post("/webhooks/voice", async (req, res): Promise<void> => {
  const body = req.body as { From?: string; To?: string; CallSid?: string; Direction?: string };
  const callerPhone = body.From ?? "";
  const callSid = body.CallSid ?? "";

  req.log.info({ from: callerPhone, callSid }, "Voice call received");

  try {
    const [existing] = await db
      .select()
      .from(callLimitsTable)
      .where(eq(callLimitsTable.phoneNumber, callerPhone));

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const isBlocked = existing?.blocked ?? false;
    const callsLast24h =
      existing?.lastCallTime && existing.lastCallTime > yesterday
        ? (existing.callCount ?? 0)
        : 0;

    if (isBlocked || callsLast24h >= MAX_CALLS_PER_DAY) {
      req.log.warn({ callerPhone, isBlocked, callsLast24h }, "Call rate limited or blocked");
      res.set("Content-Type", "application/xml").send(
        twimlError("Sorry, you have reached the maximum number of calls for today. Please try again tomorrow or send us a text message.")
      );
      return;
    }

    const retellApiKey = process.env.RETELL_AI_API_KEY;
    const retellAgentId = process.env.RETELL_AI_AGENT_ID;

    if (!retellApiKey || !retellAgentId) {
      req.log.error("Retell AI credentials not configured");
      res.set("Content-Type", "application/xml").send(
        twimlError("Sorry, our voice agent is currently unavailable. Please try again later or send us a text message.")
      );
      return;
    }

    const retellResponse = await fetch("https://api.retellai.com/register-phone-call", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${retellApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ agent_id: retellAgentId, direction: "inbound" }),
    });

    if (!retellResponse.ok) {
      const text = await retellResponse.text();
      req.log.error({ status: retellResponse.status, body: text }, "Retell AI registration failed");
      res.set("Content-Type", "application/xml").send(
        twimlError("Sorry, our voice agent is currently unavailable. Please try again later or send us a text message.")
      );
      return;
    }

    const retellData = (await retellResponse.json()) as { call_id: string };
    const callId = retellData.call_id;

    const newCount = callsLast24h >= (existing?.callCount ?? 0) ? 1 : (existing?.callCount ?? 0) + 1;
    await db
      .insert(callLimitsTable)
      .values({ phoneNumber: callerPhone, callCount: newCount, lastCallTime: new Date(), blocked: false })
      .onConflictDoUpdate({
        target: callLimitsTable.phoneNumber,
        set: { callCount: sql`call_limits.call_count + 1`, lastCallTime: new Date() },
      });

    const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Dial timeout="${MAX_CALL_DURATION}"><Sip>sip:${callId}@retellai.com</Sip></Dial></Response>`;
    res.set("Content-Type", "application/xml").send(twiml);
  } catch (err) {
    req.log.error({ err }, "Error handling voice call");
    res.set("Content-Type", "application/xml").send(
      twimlError("Sorry, our voice agent is currently unavailable. Please try again later or send us a text message.")
    );
  }
});

async function callOpenAI(
  history: Array<{ role: string; content: string; timestamp?: string }>,
  agentNumber: string
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return "I'm sorry, the AI service is not configured yet. Please contact support.";
  }

  const businessName = process.env.BUSINESS_NAME ?? "our business";
  const businessHours = process.env.BUSINESS_HOURS ?? "Monday to Saturday 08:00-18:00";

  const systemPrompt = `You are a professional AI assistant for ${businessName}. 
You handle customer inquiries via WhatsApp. Be helpful, concise, and professional.
Business hours: ${businessHours}.
Keep responses under 160 characters when possible for SMS compatibility.`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
        ],
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      logger.error({ status: response.status }, "OpenAI API error");
      return "I'm sorry, I'm having trouble processing your request right now. Please try again.";
    }

    const data = (await response.json()) as { choices: Array<{ message: { content: string } }> };
    return data.choices[0]?.message?.content ?? "I'm sorry, I couldn't generate a response.";
  } catch (err) {
    logger.error({ err }, "OpenAI call failed");
    return "I'm sorry, I'm having trouble processing your request right now. Please try again.";
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export default router;
