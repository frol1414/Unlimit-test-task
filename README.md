# AI Incident Assistant

An AI agent that helps on-call engineers triage production incidents. Given a free-text incident description, it classifies the incident, assesses severity, and suggests root-cause hypotheses with concrete diagnostic steps.

## How to Run

**Prerequisites:** Node.js 18+, a Groq API key (free at https://console.groq.com/keys).

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env and set your GROQ_API_KEY

# 3. Start the server
npm start
# → http://localhost:3000
```

Open `http://localhost:3000` in your browser. Enter an incident description and click **Analyze Incident** (or press `Ctrl+Enter`).

## Agent Architecture

The agent is a **custom multi-stage pipeline** — the LLM is called three times with distinct, focused responsibilities rather than as a single "magic" function.

```
Input text
   │
   ▼
Stage 1 — Parser (LLM #1)
   Extract structured signals: affected services, error types,
   external providers, symptoms, time range.
   │
   ▼
Stage 2 — Retriever (deterministic, no LLM)
   Keyword + service-name scoring against 4 known past incidents.
   Returns up to 2 most relevant cases as context.
   │
   ▼
Stage 3 — Analyzer (LLM #2)
   Using signals + retrieved context + system architecture description,
   produces: category label, plain-English summary, severity (low/medium/high).
   │
   ▼
Stage 4 — Hypothesizer (LLM #3)
   Using all prior context + classification, generates 1–3 root-cause
   hypotheses each with 2–3 concrete diagnostic next steps.
   │
   ▼
Stage 5 — Validator (Zod, no LLM)
   Assembles the final JSON and validates it against a strict schema.
   Each LLM stage also validates its own output individually with Zod.
   │
   ▼
JSON output
```

**Error recovery:** Every LLM call is wrapped in a retry helper (`src/agent/llm.js`). On JSON parse errors or Zod schema violations the same stage is retried up to 3 times; each retry appends the specific validation error to the prompt so the model can self-correct.

## Test Incidents & Expected Outputs

| # | Input summary | Expected category | Expected severity |
|---|---|---|---|
| 1 | PayGate timeouts in payment-service from 12:05 UTC | External payment provider issue | high |
| 2 | /payments/create slow (5-7s), high DB CPU, reporting queries, 504s | DB degradation caused by reporting | high |
| 3 | No top-up emails, balances correct, SMTP errors in notification-service | Notification delivery issue | medium |
| 4 | 401 on login, invalid token signatures in auth-service | User authentication errors | high |
| 5 | billing-service returning 500s, cannot generate invoices | Billing service failure | medium |

**Simplified for the time limit:**
Didn't create a knowledge base for the AI ​​agent, provided little context.

**With more time:**
If this were a full-fledged task requiring significant time, I would suggest automating the analysis process, eliminating the need to press a button. After analysis, I would automatically enter the data into a separate list/table, ranking it by importance, and notify employees of the new incident.

I would also create a knowledge base for the AI ​​agent from a large number of past incidents to provide more context.