import { z } from 'zod';
import { callLLMWithRetry } from './llm.js';

const signalsSchema = z.object({
  services: z.array(z.string()),
  error_types: z.array(z.string()),
  external_providers: z.array(z.string()),
  symptoms: z.array(z.string()),
  time_range: z.string().nullable(),
});

const SYSTEM_PROMPT = `
You are a signal extractor for a payment platform incident triage system.
Given a raw incident description, extract structured technical signals.

Return a JSON object with EXACTLY these fields:
{
  "services": string[],           // platform services mentioned or implied (e.g. "payment-service", "auth-service")
  "error_types": string[],        // error types observed (e.g. "timeout", "401", "5xx", "SMTP error")
  "external_providers": string[], // external third-party providers mentioned (e.g. "PayGate", "SMTP provider")
  "symptoms": string[],           // user-visible or system-visible symptoms (short phrases)
  "time_range": string | null     // incident start/duration if mentioned, otherwise null
}

Always respond in English. Return ONLY the JSON object, no extra text.
`.trim();

/**
 * Stage 1 — Parser: extracts structured signals from raw incident text.
 * @param {string} incidentText
 * @returns {Promise<z.infer<typeof signalsSchema>>}
 */
export async function parseIncident(incidentText) {
  const buildMessages = (errorContext) => {
    const userContent =
      `Incident description:\n${incidentText}` +
      (errorContext
        ? `\n\nNote: your previous response was invalid (${errorContext}). Fix and return ONLY the JSON object.`
        : '');

    return [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ];
  };

  return callLLMWithRetry(buildMessages, signalsSchema);
}
