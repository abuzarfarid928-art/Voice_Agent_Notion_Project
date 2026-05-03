import { Router, type IRouter } from "express";

const router: IRouter = Router();

interface EnvVarDef {
  key: string;
  description: string;
}

interface ServiceDef {
  name: string;
  required: boolean;
  description: string;
  envVars: EnvVarDef[];
}

const SERVICES: ServiceDef[] = [
  {
    name: "Twilio",
    required: true,
    description: "WhatsApp Business API and voice infrastructure. Required for receiving messages and calls.",
    envVars: [
      { key: "TWILIO_ACCOUNT_SID", description: "Your Twilio Account SID (starts with AC)" },
      { key: "TWILIO_AUTH_TOKEN", description: "Your Twilio Auth Token" },
      { key: "TWILIO_WHATSAPP_NUMBER", description: "Your WhatsApp-enabled Twilio number (e.g. whatsapp:+14155238886)" },
    ],
  },
  {
    name: "OpenAI",
    required: true,
    description: "GPT-4o for text responses and Whisper for voice note transcription.",
    envVars: [
      { key: "OPENAI_API_KEY", description: "Your OpenAI API key (starts with sk-)" },
    ],
  },
  {
    name: "Retell AI",
    required: true,
    description: "Real-time voice AI processing for WhatsApp voice calls via SIP.",
    envVars: [
      { key: "RETELL_AI_API_KEY", description: "Your Retell AI API key" },
      { key: "RETELL_AI_AGENT_ID", description: "Your configured Retell AI agent ID" },
    ],
  },
  {
    name: "n8n",
    required: true,
    description: "Workflow automation platform for orchestrating all AI agents and sub-workflows.",
    envVars: [
      { key: "N8N_WEBHOOK_URL", description: "Base URL of your n8n instance (e.g. https://your-n8n.app.n8n.cloud)" },
    ],
  },
  {
    name: "Supabase",
    required: false,
    description: "External PostgreSQL with pgvector for knowledge base semantic search. Optional if using built-in DB.",
    envVars: [
      { key: "SUPABASE_URL", description: "Your Supabase project URL" },
      { key: "SUPABASE_KEY", description: "Your Supabase anon/service key" },
      { key: "SUPABASE_DB_URL", description: "Full PostgreSQL connection string from Supabase" },
    ],
  },
  {
    name: "Google Calendar",
    required: false,
    description: "Calendar integration for appointment booking sub-agent.",
    envVars: [
      { key: "GOOGLE_CALENDAR_ID", description: "The calendar ID to use for bookings" },
      { key: "BUSINESS_NAME", description: "Your business name (shown in AI greetings)" },
      { key: "BUSINESS_TIMEZONE", description: "Timezone for appointments (e.g. Asia/Karachi)" },
    ],
  },
];

router.get("/setup/status", async (_req, res): Promise<void> => {
  const services = SERVICES.map((svc) => {
    const envVars = svc.envVars.map((v) => ({
      key: v.key,
      set: !!process.env[v.key],
      description: v.description,
    }));
    const configured = envVars.every((v) => v.set);
    return {
      name: svc.name,
      configured,
      required: svc.required,
      description: svc.description,
      envVars,
    };
  });

  const configuredCount = services.filter((s) => s.configured).length;
  const totalCount = services.length;
  const overall =
    configuredCount === 0
      ? "not_started"
      : configuredCount === totalCount
      ? "complete"
      : "in_progress";

  res.json({ overall, services, configuredCount, totalCount });
});

export default router;
