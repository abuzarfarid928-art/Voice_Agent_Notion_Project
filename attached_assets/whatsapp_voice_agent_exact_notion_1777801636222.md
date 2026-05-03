# 🎙️ WhatsApp AI Voice Agent — Complete Build Prompt
### Faithfully based on: "Complete WhatsApp AI Voice Agent Implementation Guide"

---

## ⚠️ CRITICAL — FOLLOW THIS TECH STACK EXACTLY

> This project must be built **exactly** as described below.
> Do NOT substitute any technology. Do NOT simplify the architecture.
> Every service listed is required. Follow the implementation guide precisely.

---

## 🎯 Project Overview

Build a **production-ready WhatsApp AI Voice Agent** capable of:

- Handling **WhatsApp text messages** via Twilio → n8n → OpenAI GPT-4
- Handling **WhatsApp voice notes** via Twilio → n8n → OpenAI Whisper
- Handling **real-time WhatsApp voice calls** via Twilio TwiML → n8n → Retell AI (SIP)
- Storing all **conversation memory** in PostgreSQL (Supabase)
- Performing **semantic knowledge base search** via Supabase vector store
- Managing **Google Calendar bookings** as a sub-agent
- Sending **automated emails** as a sub-agent
- Running **rate limiting** on voice calls
- Supporting **multi-region scalability**

**Implementation Timeline:** 15–20 business days  
**Technical Complexity:** Advanced  
**Required Expertise:** Telecommunications, API integration, workflow automation, database management

---

## 🧱 Required Technology Stack

### Essential Accounts to Set Up

| Service | Purpose | Cost Estimate |
|---------|---------|--------------|
| **Twilio** | WhatsApp Business API + Voice infrastructure | $150–600/month |
| **Meta Business Portfolio** | WhatsApp Business verification | Free (verification required) |
| **n8n Cloud** | Workflow automation platform | €24–100/month |
| **Retell AI** | Real-time voice AI processing | $80–300/month |
| **OpenAI API** | GPT-4o text agent + Whisper transcription | $50–200/month |
| **Supabase** | PostgreSQL database + pgvector store | $0–25/month |
| **Google Cloud** | Calendar API + Drive integration | Variable |

### Total Monthly Cost Estimate: $304–1,225

---

## 🏗️ High-Level Architecture

```
User WhatsApp → Twilio Gateway → n8n Workflows → AI Processing → Response
     ↓               ↓                ↓               ↓
Text Messages → Twilio API  → n8n Text Agent  → OpenAI + Tools
Voice Notes  → Twilio API  → n8n Voice Agent → Whisper → OpenAI
Voice Calls  → TwiML Apps  → n8n Orchestrator → Retell AI + MCP Servers
```

### Core Components

**Telecommunications Layer:**
- Twilio: Manages WhatsApp Business API integration and voice calling
- TwiML Applications: XML-based call routing instructions
- SIP Trunking: Protocol for voice call forwarding to Retell AI

**Automation Layer:**
- n8n: No-code workflow automation platform
- Webhook Triggers: Real-time message and call processing
- Sub-agent Architecture: Modular tool delegation system

**AI Processing Layer:**
- OpenAI GPT-4o: Text conversation handling and reasoning
- OpenAI Whisper: Voice note transcription
- Retell AI: Voice conversation processing and real-time audio
- MCP Servers: Model Context Protocol for tool integration

**Data Layer:**
- PostgreSQL (via Supabase): Conversation history and user session management
- Supabase Vector Store: Knowledge base and document retrieval
- Google Calendar: Appointment booking and scheduling

---

## 📱 Part 1 — WhatsApp Text Agent (n8n)

### Step 1: Twilio Account Configuration

```
Twilio Account Requirements:
- Government ID verification
- Business address verification
- Phone number verification
- Credit card billing setup

Number Purchase:
1. Navigate to Manage → Buy a Number
2. Select country and preferences
3. Choose number with desired digit patterns
4. Purchase and verify ownership
```

### Step 2: WhatsApp Sender Configuration (Meta Business Portfolio)

```
Facebook Business Portfolio Setup:
1. Create Facebook personal account
2. Set up Business Portfolio
3. Verify business with official documents
4. Link to Twilio WhatsApp sender

Critical Requirements:
- Business name must match official documents exactly
- Meta verification takes 24-48 hours
- Voice calling requires 1,000+ message limit (Tier 2 approval)
- Failed verification blocks entire implementation

WhatsApp Message Tiers:
- Tier 1 (Default):    250 business-initiated conversations/24h
- Tier 2 (Verified):   1,000 business-initiated conversations/24h  ← REQUIRED FOR VOICE
- Tier 3 (Approved):   10,000 business-initiated conversations/24h
- Tier 4 (Enterprise): 100,000+ business-initiated conversations/24h
```

### Step 3: n8n Text Agent Workflow Architecture

Build the following n8n workflow for text message handling:

```
[Twilio SMS Trigger Webhook]
         ↓
[Set Variables Node]
  Variables to set:
  - user_message = {{ $json.Body }}
  - user_number  = {{ $json.From }}
  - agent_number = {{ $json.To }}
         ↓
[AI Agent Node] (GPT-4o)
  System Prompt: (see prompt engineering section below)
  Memory: PostgreSQL
  Tools: Sub-agent workflow calls
         ↓
[PostgreSQL Memory Node]
  Operation: Store conversation
  Session ID: {{ user_number.replace('whatsapp:', '') }}
  Context Window: 50 messages
         ↓
[Tool Delegation] → Sub-agent workflow calls
         ↓
[Response Processing Node]
         ↓
[Twilio SMS Send Node]
  To:   {{ user_number }}
  From: {{ agent_number }}
  Body: {{ agent_response }}
```

---

## 💾 Conversation Memory — PostgreSQL (Supabase)

### Database Schema

```sql
-- Run this in Supabase SQL Editor

-- Conversation storage table
CREATE TABLE conversation_memory (
    session_id           VARCHAR PRIMARY KEY,
    user_phone           VARCHAR NOT NULL,
    conversation_history JSONB,
    last_updated         TIMESTAMP DEFAULT NOW(),
    context_window_count INTEGER DEFAULT 0
);

-- Index for fast phone number lookups
CREATE INDEX idx_user_phone ON conversation_memory(user_phone);

-- Call rate limiting table
CREATE TABLE call_limits (
    phone_number   VARCHAR PRIMARY KEY,
    call_count     INTEGER DEFAULT 0,
    last_call_time TIMESTAMP,
    blocked        BOOLEAN DEFAULT FALSE
);

-- Vector store for knowledge base
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE documents (
    id        BIGSERIAL PRIMARY KEY,
    content   TEXT,
    metadata  JSONB,
    embedding VECTOR(1536)   -- OpenAI text-embedding-ada-002 dimension
);

-- Vector similarity index
CREATE INDEX ON documents
    USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);
```

### n8n Memory Configuration

```javascript
// Session ID generation in n8n Code node
sessionId = items[0].json.From.replace('whatsapp:', '');

// Context window management
contextWindowLength = 50; // Last 50 messages remembered

// Memory persistence settings
memoryType       = 'postgres';
connectionString = process.env.SUPABASE_DB_URL;
```

---

## 🤖 Sub-Agent Architecture (n8n)

The main agent delegates to specialized sub-agents via n8n sub-workflow calls.

### Booking Sub-Agent — Google Calendar

```
Booking Agent n8n Workflow:

[Sub-workflow Trigger]
         ↓
[Google Calendar: Get Events]
  Calendar: Business calendar ID
  Date Range: AI-defined range
  Purpose: Check availability
         ↓
[Availability Logic Node]
  Business Hours: Mon–Sat 08:00–18:00
  Min Duration:   30 minutes
  Buffer Time:    15 minutes between appointments
  Max Advance:    30 days
  Min Lead Time:  2 hours
         ↓
[Google Calendar: Create Event]  ← if booking requested
  Summary:     "{service_type} - {customer_name}"
  Description: "Phone: {phone}\nNotes: {notes}"
  Start:       AI-defined datetime (ISO8601, Asia/Karachi)
  End:         Start + duration
         ↓
[Return booking confirmation to main agent]
```

**Booking Agent System Prompt:**
```
You are an appointment booking specialist for [Business Name].

CAPABILITIES:
- Check calendar availability
- Book new appointments
- Modify existing bookings
- Cancel appointments

BUSINESS RULES:
- Operating hours: Monday-Saturday 08:00-18:00
- Minimum appointment duration: 30 minutes
- Buffer time between appointments: 15 minutes
- Maximum advance booking: 30 days
- Minimum lead time: 2 hours

INFORMATION TO COLLECT:
- Full name (first and last)
- Contact phone number
- Service type required
- Preferred date and time
- Location/address

RESPONSE FORMAT:
Always confirm booking details including:
- Date and time
- Service type
- Customer contact information
- Location details
```

### Knowledge Base Sub-Agent — Supabase Vector Store

```
Knowledge Base Agent n8n Workflow:

[Sub-workflow Trigger]
  Input: user question text
         ↓
[OpenAI Embeddings Node]
  Model: text-embedding-ada-002
  Input: user question
  Output: 1536-dimension vector
         ↓
[Supabase Vector Search Node]
  Table:        documents
  Method:       Semantic similarity (cosine)
  Results:      Top 5 most relevant
  Threshold:    0.7 similarity minimum
         ↓
[AI Synthesis Node]
  Input: retrieved document chunks + original question
  Output: synthesized answer
         ↓
[Return answer to main agent]
```

**Document Processing Workflow (Google Drive → Vector Store):**
```
[Google Drive Trigger: folder monitoring]
         ↓
[Detect new/updated files]
         ↓
[Extract text content]
  Supported: PDF, TXT, DOCX
         ↓
[Chunk text into segments]
  Chunk size: ~500 tokens
  Overlap:    50 tokens
         ↓
[Generate OpenAI Embeddings]
  Model: text-embedding-ada-002
         ↓
[Store in Supabase vector table]
  Check: if file ID matches existing → UPDATE
  Else:  INSERT new record
```

### Email Sub-Agent — Gmail

```
Email Agent n8n Workflow:

[Sub-workflow Trigger]
  Input: { to, subject, body, format }
         ↓
[Gmail Node]
  Operation:  Send Email OR Create Draft
  To:         AI-extracted recipient
  Subject:    AI-generated subject
  Body:       AI-composed content
  Format:     HTML or plain text
         ↓
[Return send confirmation to main agent]
```

---

## 🔊 Part 2 — WhatsApp Voice Agent (Retell AI)

### Retell AI Agent Configuration

**Basic Agent Setup:**
```javascript
// Retell AI Agent Settings
agentName:        "WhatsApp Voice Agent"
model:            "gpt-4o"               // use "gpt-4o-mini" for cost optimization
voice:            "eleven_labs_amy_uk"   // Natural UK accent
language:         "en-GB"
voiceSpeed:       1.0
voiceTemperature: 0.7
voiceVolume:      1.0
functions:        ["end_call"]           // Allow agent to terminate calls
```

**Retell AI Voice Agent System Prompt:**
```
You are Amy, a professional receptionist for [Business Name].

PERSONALITY:
- Friendly but professional tone
- Patient with customer questions
- Efficient with time management

CONVERSATION FLOW:
1. Warm greeting with business name
2. Ask how you can help today
3. Gather required information systematically
4. Confirm details before booking
5. Professional closing

INFORMATION TO COLLECT:
- Full name (first and last)
- Contact phone number (verify format)
- Location (postcode or landmark)
- Vehicle/product details as relevant
- Service type required
- Preferred appointment time

BUSINESS CONSTRAINTS:
- Operating hours: Monday-Saturday 08:00-18:00
- Lead time: Minimum 2 hours notice
- Service area: [Define coverage area]

TOOLS AVAILABLE:
- Calendar management (check/book/modify appointments)
- Email sending (confirmations and updates)
- Knowledge base (pricing and service information)

ERROR HANDLING:
- Request clarification for unclear responses
- Validate phone numbers digit by digit
- Confirm appointment details before booking
- Escalate complex issues appropriately
```

### MCP Server Architecture (n8n → Retell AI)

MCP (Model Context Protocol) servers expose n8n workflows as tools to Retell AI.

**MCP Server Types:**
```
Booking MCP Server:
  URL:   https://your-n8n-instance.com/webhook/booking-mcp
  Tools:
    - calendar_get_availability
    - calendar_create_event
    - calendar_update_event
    - calendar_delete_event

Email MCP Server:
  URL:   https://your-n8n-instance.com/webhook/email-mcp
  Tools:
    - send_email
    - create_draft

Knowledge Base MCP Server:
  URL:   https://your-n8n-instance.com/webhook/kb-mcp
  Tools:
    - search_documents
    - get_pricing
```

**Booking MCP n8n Workflow:**
```
[MCP Server Trigger]
         ↓
[Route by tool name]
  ├── calendar_get_availability
  │       ↓ [Google Calendar: Get Events]
  │       ↓ [Calculate free slots]
  │       ↓ [Return available times]
  │
  ├── calendar_create_event
  │       ↓ [Validate business hours]
  │       ↓ [Check conflicts]
  │       ↓ [Google Calendar: Create Event]
  │       ↓ [Return confirmation]
  │
  ├── calendar_update_event
  │       ↓ [Match event ID]
  │       ↓ [Google Calendar: Update Event]
  │       ↓ [Return updated details]
  │
  └── calendar_delete_event
          ↓ [Validate event ID]
          ↓ [Google Calendar: Delete Event]
          ↓ [Return cancellation confirmation]
```

**Email MCP n8n Workflow:**
```
[MCP Server Trigger]
         ↓
[Route by tool name]
  ├── send_email
  │       ↓ [Gmail: Send Email]
  │           To:      AI-extracted recipient
  │           Subject: AI-generated
  │           Body:    AI-composed (HTML or plain)
  │
  └── create_draft
          ↓ [Gmail: Create Draft]
              (saves for human review before sending)
```

---

## 📞 Part 3 — Complete Voice Call Flow Architecture

### Step-by-Step Call Process

**Step 1 — Incoming WhatsApp Voice Call:**
```
User dials WhatsApp number
→ Twilio receives call
→ Checks TwiML Application voice URL configuration
→ Makes HTTP POST to n8n webhook
```

**Step 2 — n8n Receives Call Data:**
```javascript
// Twilio sends these fields to n8n webhook:
{
  From:      "whatsapp:+923001234567",  // caller
  To:        "whatsapp:+14155238886",  // business number
  CallSid:   "CAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  Direction: "inbound"
}
```

**Step 3 — Rate Limit Check (n8n PostgreSQL node):**
```sql
-- Check caller's call count in last 24 hours
SELECT call_count, last_call_time, blocked
FROM call_limits
WHERE phone_number = '{{ $json.From }}';

-- If call_count >= 3 AND last_call_time > NOW() - INTERVAL '24 hours':
--   Return error TwiML (busy signal)
-- Else:
--   Proceed to Retell AI registration
```

**Step 4 — Register Call with Retell AI (n8n HTTP Request node):**
```javascript
// n8n HTTP Request configuration:
Method:  POST
URL:     https://api.retellai.com/register-phone-call
Headers: {
  "Authorization": "Bearer {{ $env.RETELL_AI_API_KEY }}",
  "Content-Type":  "application/json"
}
Body: {
  "agent_id":  "{{ $env.RETELL_AI_AGENT_ID }}",
  "direction": "inbound"
}

// Response:
{
  "call_id": "unique-call-identifier-from-retell"
}
```

**Step 5 — Generate SIP TwiML Response (n8n Respond to Webhook node):**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Dial timeout="600">
        <Sip>sip:{{ $json.call_id }}@retellai.com</Sip>
    </Dial>
</Response>
```

**Response node settings:**
```
Response Type:    Text (for XML)
Status Code:      200
Response Headers: Content-Type: application/xml
```

**Step 6 — SIP Protocol Handoff:**
```
Twilio processes TwiML
→ Initiates SIP call to sip:{call_id}@retellai.com
→ Retell AI accepts connection using call_id
→ Real-time voice conversation begins

SIP URI Structure:
  sip:[call_id]@retellai.com
   │    │          │
   │    │          └── Retell AI SIP domain
   │    └── Unique ID from registration step
   └── SIP protocol identifier

Audio Streaming (RTP):
  Twilio ←── RTP Audio Stream ──→ Retell AI
     ↑                               ↑
     │                               │
  WhatsApp                     AI Voice Processing
    User                       (GPT-4o + TTS/STT)
```

**Error Handling TwiML (when Retell AI registration fails):**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="alice">
        Sorry, our voice agent is currently unavailable.
        Please try again later or send us a text message.
    </Say>
    <Hangup/>
</Response>
```

### n8n Voice Call Workflow — Complete Structure

```
[Webhook Trigger: POST /webhook/voice-call]
  HTTP Method:    POST
  Response Mode:  Respond to Webhook (not immediately)
  Authentication: None (Twilio doesn't send auth headers)
         ↓
[Set Variables]
  caller_phone = {{ $json.From }}
  call_sid     = {{ $json.CallSid }}
         ↓
[PostgreSQL: Check Rate Limit]
  Query: SELECT * FROM call_limits WHERE phone_number = '{{ caller_phone }}'
         ↓
[IF Node: Is caller blocked or over limit?]
  TRUE  → [Respond to Webhook: Error TwiML + Hangup]
  FALSE ↓
[HTTP Request: Register with Retell AI]
  POST https://api.retellai.com/register-phone-call
  Body: { agent_id, direction: "inbound" }
         ↓
[PostgreSQL: Increment Call Counter]
  UPSERT call_limits SET call_count = call_count + 1,
         last_call_time = NOW()
  WHERE phone_number = '{{ caller_phone }}'
         ↓
[Code Node: Build TwiML]
  Inject call_id from Retell AI response into SIP TwiML
         ↓
[Respond to Webhook]
  Content-Type: application/xml
  Body: SIP TwiML XML string
```

---

## 🔌 Twilio Configuration

### TwiML Application Setup

```
In Twilio Console:
1. Go to: Voice → TwiML Apps → Create New App
2. App Name: "WhatsApp Voice Agent"
3. Voice Request URL: https://your-n8n-instance.com/webhook/voice-call
4. Voice Request Method: HTTP POST
5. Save TwiML App → copy App SID

Link to phone number:
1. Go to: Phone Numbers → Manage → Active Numbers
2. Click your WhatsApp voice-capable number
3. Under Voice Configuration:
   - "A call comes in" → TwiML App → select your app
4. Save configuration
```

### WhatsApp Webhook Setup

```
In Twilio Console:
1. Go to: Messaging → Services → or direct number config
2. WhatsApp Sender → Configure
3. Webhook URL: https://your-n8n-instance.com/webhook/whatsapp
4. Method: HTTP POST
5. Status Callback URL: https://your-n8n-instance.com/webhook/whatsapp-status
```

---

## 📊 n8n Workflow Summary — All Workflows to Build

| # | Workflow Name | Trigger | Purpose |
|---|--------------|---------|---------|
| 1 | WhatsApp Text Agent | Twilio SMS Webhook | Handle text messages |
| 2 | Voice Call Orchestrator | Twilio Voice Webhook | Route calls to Retell AI |
| 3 | Booking MCP Server | MCP Trigger | Google Calendar sub-agent |
| 4 | Email MCP Server | MCP Trigger | Gmail sub-agent |
| 5 | Knowledge Base MCP Server | MCP Trigger | Supabase vector search |
| 6 | Document Ingestion | Google Drive Trigger | Embed docs into vector store |
| 7 | Follow-up Automation | Schedule Trigger (every 30min) | Post-order follow-ups |
| 8 | Abandoned Session | Schedule Trigger (every 15min) | Re-engagement messages |
| 9 | Daily Broadcast | Schedule Trigger (10 AM daily) | Promotional messages |

---

## 🛡️ Production Considerations

### Security & Rate Limiting

```
Voice Call Rate Limiting:
- Max 3 calls per user per 24 hours
- Tracked in PostgreSQL call_limits table
- Blocked users receive error TwiML immediately
- Reset counter automatically after 24 hours

Call Duration Limit:
<Dial timeout="600">   <!-- 10 minute maximum -->
  <Sip>sip:{call_id}@retellai.com</Sip>
</Dial>
```

### Monitoring KPIs

```
Technical Metrics (targets):
- Call Success Rate:       > 95%
- Call Setup Time:         < 3 seconds
- Audio Quality Score:     > 4.0 / 5.0
- API Response Times:      < 500ms
- Database Query Time:     < 100ms

Business Metrics:
- Booking Conversion Rate
- Customer Satisfaction (post-call survey)
- Cost Per Acquisition
- Agent Accuracy Rate
```

### Multi-Region Deployment

```
Primary Region (EU/UK):
  - Twilio UK numbers
  - n8n EU cloud instance
  - PostgreSQL EU database (Supabase EU)

Secondary Region (US):
  - Twilio US numbers
  - n8n US instance
  - PostgreSQL US database (replicated)

Shared Global Services:
  - Retell AI (global)
  - OpenAI API (global)
  - Supabase (multi-region)
```

### High Availability

```
Twilio:
  - Multiple phone numbers
  - Backup TwiML applications
  - Failover webhook URLs

n8n:
  - Load-balanced instances
  - Database connection pooling
  - Error handling sub-workflows

Database:
  - PostgreSQL read replicas
  - Automated daily backups
  - Connection retry logic
```

---

## 🔧 Troubleshooting Reference

### "Application Error Has Occurred" on Voice Calls

```
Root Causes:
1. TwiML Configuration:
   - Incorrect webhook URL in TwiML app
   - n8n workflow not activated
   - Webhook timeout > 15 seconds

2. Authentication Issues:
   - Invalid Retell AI API key
   - Incorrect agent ID
   - Missing Authorization header in HTTP Request node

3. XML Formatting:
   - Malformed TwiML response
   - Missing Content-Type: application/xml header
   - Invalid SIP URI format

Debugging Steps:
1. Check n8n Execution Log:
   - Verify webhook receives call data
   - Confirm HTTP request to Retell AI returns 200
   - Check call_id is in response
   - Validate TwiML XML string output

2. Test API manually:
   POST https://api.retellai.com/register-phone-call
   Authorization: Bearer YOUR_KEY
   Body: { "agent_id": "YOUR_ID", "direction": "inbound" }

3. Validate TwiML:
   - Use Twilio TwiML Validator tool
   - Check XML syntax
   - Test with hardcoded call_id first
```

### Poor Voice Quality

```
Common Causes:
- High latency between regions (use nearest Twilio region)
- Packet loss in RTP streams
- Wrong language/accent configuration in Retell AI
- Retell AI server overload (check status page)

Optimizations:
- Use gpt-4o model for best understanding
- Set voice temperature to 0.7 for consistency
- Enable noise suppression in Retell AI settings
- Configure echo cancellation
```

### Calendar Booking Errors

```
Google Calendar API Issues:
1. OAuth token expiration:
   - Implement token refresh in n8n credentials
   - Use service account for self-hosted n8n

2. Rate limiting:
   - Add exponential backoff retry in n8n
   - Cache availability results for 5 minutes

3. Timezone errors:
   - Always specify timeZone: "Asia/Karachi" in events
   - Validate date format: ISO8601 with timezone offset
```

---

## 🔑 Environment Variables

### n8n Environment Variables

```env
# Set these in n8n instance settings or .env for self-hosted

# OpenAI
OPENAI_API_KEY=sk-...

# Twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886

# Retell AI
RETELL_AI_API_KEY=your_retell_api_key
RETELL_AI_AGENT_ID=your_agent_id

# Supabase
SUPABASE_URL=https://yourproject.supabase.co
SUPABASE_KEY=your_supabase_anon_key
SUPABASE_DB_URL=postgresql://postgres:password@db.yourproject.supabase.co:5432/postgres

# Google
GOOGLE_CALENDAR_ID=your_calendar_id@group.calendar.google.com

# Business Config
BUSINESS_NAME=Your Business Name
BUSINESS_HOURS=Monday to Saturday 08:00-18:00
BUSINESS_TIMEZONE=Asia/Karachi
MAX_CALLS_PER_DAY=3
MAX_CALL_DURATION_SECONDS=600
CONTEXT_WINDOW_LENGTH=50
```

---

## 🚀 Deployment Steps

### 1. Account Setup Order

```
Week 1:
  Day 1-2: Create Twilio account (ID verification required)
  Day 2-3: Set up Meta Business Portfolio
  Day 3-5: Submit WhatsApp Business verification (wait 24-48h)
  Day 5:   Set up n8n Cloud instance (14-day free trial)
  Day 5:   Create Retell AI account + configure voice agent
  Day 5:   Create Supabase project + run SQL schema
  Day 5:   Set up Google Cloud project + enable Calendar API

Week 2:
  Day 6-8: Build n8n Text Agent workflow (Twilio → GPT-4 → PostgreSQL)
  Day 8-10: Build voice call workflow (TwiML → n8n → Retell AI SIP)
  Day 10-12: Build all MCP server workflows (booking, email, knowledge)
  Day 12-14: Build document ingestion pipeline (Drive → pgvector)

Week 3:
  Day 15-17: Test all workflows end-to-end
  Day 17-18: Set up monitoring + rate limiting
  Day 18-20: Production hardening + deployment
```

### 2. n8n Workflow Activation Order

```
1. Activate: Document Ingestion workflow (ingest knowledge base first)
2. Activate: Booking MCP Server workflow
3. Activate: Email MCP Server workflow
4. Activate: Knowledge Base MCP Server workflow
5. Configure Retell AI agent with MCP server URLs
6. Activate: Voice Call Orchestrator workflow
7. Configure Twilio TwiML App with n8n voice webhook URL
8. Activate: WhatsApp Text Agent workflow
9. Configure Twilio WhatsApp webhook URL
10. Activate: All automation/scheduling workflows
```

### 3. Testing Checklist

```
Text Agent Tests:
  □ "Do you have shirts under 2000?"
  □ "I want to book an appointment for Saturday"
  □ "What are your opening hours?"
  □ "I want to order the blue shirt in size M"
  □ "Where is my order?" (tracking test)
  □ Urdu message: "کیا آپ کے پاس شرٹ ہے؟"

Voice Call Tests:
  □ Call WhatsApp number — check call connects to Retell AI
  □ Ask for appointment booking — verify Google Calendar event created
  □ Ask for pricing — verify knowledge base search works
  □ Request email confirmation — verify Gmail sends
  □ Call 4th time from same number — verify rate limit blocks

MCP Server Tests (call manually via curl):
  □ POST /webhook/booking-mcp → calendar_get_availability
  □ POST /webhook/booking-mcp → calendar_create_event
  □ POST /webhook/email-mcp → send_email
  □ POST /webhook/kb-mcp → search_documents

Automation Tests:
  □ Set an order status to "shipped" → wait for follow-up message
  □ Start conversation, don't complete → wait 2h for abandoned re-engagement
  □ Manually trigger broadcast workflow → verify messages sent
```

---

## ✅ Definition of Done

- [ ] Meta Business Portfolio verified + Twilio WhatsApp configured
- [ ] n8n Text Agent workflow: receives Twilio webhook, processes with GPT-4o, replies
- [ ] Conversation memory stored in PostgreSQL with 50-message context window
- [ ] Session ID = phone number (whatsapp: prefix stripped)
- [ ] Booking sub-agent: reads/creates Google Calendar events correctly
- [ ] Knowledge base sub-agent: semantic search returns relevant results
- [ ] Email sub-agent: sends Gmail confirmations
- [ ] Document ingestion pipeline: Google Drive → embeddings → Supabase vector store
- [ ] Voice call flow: Twilio → n8n → Retell AI registration → SIP TwiML → voice conversation
- [ ] Retell AI agent configured with MCP server URLs for all 3 tool types
- [ ] Call rate limiting: max 3 calls per user per 24 hours (call_limits table)
- [ ] 10-minute call duration limit enforced in TwiML `<Dial timeout="600">`
- [ ] Error TwiML returned when Retell AI registration fails
- [ ] All 9 n8n workflows built and activated
- [ ] All Supabase SQL tables created (conversation_memory, call_limits, documents)
- [ ] All environment variables set in n8n
- [ ] Twilio TwiML Application pointing to n8n voice webhook
- [ ] Twilio WhatsApp webhook pointing to n8n text webhook
- [ ] Monitoring KPIs tracked (call success rate > 95%, setup time < 3s)

---

## 🚫 What NOT to Do

- ❌ Do NOT replace n8n with custom code — n8n is the specified automation platform
- ❌ Do NOT replace Retell AI with Whisper alone — Retell AI handles real-time voice calls
- ❌ Do NOT skip MCP server setup — Retell AI needs MCP to use tools during voice calls
- ❌ Do NOT use a simple chatbot/if-else logic — GPT-4o with sub-agent delegation is required
- ❌ Do NOT skip the SIP protocol flow — this is how Twilio connects to Retell AI
- ❌ Do NOT skip rate limiting — required for production voice call management
- ❌ Do NOT use local storage for conversations — PostgreSQL via Supabase only
- ❌ Do NOT skip Meta Business verification — required for WhatsApp voice calling
