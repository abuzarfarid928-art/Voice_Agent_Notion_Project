# WhatsApp AI Voice Agent

## Overview

A full-stack platform for managing and monitoring a production WhatsApp AI Voice Agent. Built as a pnpm monorepo with a React dashboard frontend, an Express API backend with Twilio webhook handlers, and a PostgreSQL database.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui + Recharts

## Artifacts

### `artifacts/whatsapp-agent` — Dashboard Frontend (preview: `/`)
React + Vite app with four main sections:
- **Overview** (`/`) — Live stats dashboard with 30s auto-refresh and activity charts
- **Conversations** (`/conversations`, `/conversations/:sessionId`) — Searchable conversation history from WhatsApp sessions
- **Call Monitor** (`/calls`) — Rate limit records, block/unblock phone numbers
- **System Setup** (`/setup`) — Interactive checklist showing which services are configured

### `artifacts/api-server` — Backend API + Webhook Server (preview: `/api`)
Express 5 server handling:
- REST API for the dashboard (conversations, calls, stats, setup status)
- `POST /api/webhooks/whatsapp` — Receives Twilio WhatsApp messages, stores in DB, calls OpenAI GPT-4o, replies via TwiML
- `POST /api/webhooks/voice` — Receives Twilio voice calls, checks rate limits, registers with Retell AI, returns SIP TwiML

## Database Schema

- **`conversation_memory`** — WhatsApp conversation sessions with JSONB message history
- **`call_limits`** — Per-phone call counts, last call time, blocked status

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## External Service Configuration (env vars)

Set these as environment secrets to activate each service:

| Service | Env Vars |
|---------|----------|
| Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_NUMBER` |
| OpenAI | `OPENAI_API_KEY` |
| Retell AI | `RETELL_AI_API_KEY`, `RETELL_AI_AGENT_ID` |
| n8n | `N8N_WEBHOOK_URL` |
| Supabase (optional) | `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_DB_URL` |
| Google Calendar (optional) | `GOOGLE_CALENDAR_ID`, `BUSINESS_NAME`, `BUSINESS_TIMEZONE` |

## Webhook URLs (configure in Twilio)

- WhatsApp messages: `https://your-domain.replit.app/api/webhooks/whatsapp`
- Voice calls: `https://your-domain.replit.app/api/webhooks/voice`

## Rate Limiting

Voice calls: max 3 calls per phone number per 24 hours (configurable via `MAX_CALLS_PER_DAY`).
Call duration limit: 600 seconds / 10 minutes (configurable via `MAX_CALL_DURATION_SECONDS`).
