import { z } from 'zod';
import { callLLMWithRetry } from './llm.js';
import { SYSTEM_DESCRIPTION } from '../data/system.js';

const analysisSchema = z.object({
  category: z.string().min(1),
  summary: z.string().min(1),
  severity: z.enum(['low', 'medium', 'high']),
});

const SYSTEM_PROMPT = `
You are an incident analyst for a payment platform.
You will receive: an incident description, extracted signals, relevant past incidents, and the platform architecture.

Your task is to classify the incident and assess its impact.

Return a JSON object with EXACTLY these fields:
{
  "category": string,              // short incident category label (e.g. "External payment provider issue")
  "summary": string,               // 2-3 sentences: what is happening, who is affected
  "severity": "low" | "medium" | "high"  // based on user impact and blast radius
}

Severity guidelines:
- high: payments failing, login broken, widespread user impact
- medium: degraded performance, partial failures, limited user impact
- low: background job failures, non-critical service issues, cosmetic problems

Always respond in English. Return ONLY the JSON object, no extra text.
`.trim();

/**
 * Stage 3 — Analyzer: classifies incident and determines severity + summary.
 * @param {string} incidentText
 * @param {object} signals - Output from Stage 1.
 * @param {object[]} relevantIncidents - Output from Stage 2.
 * @returns {Promise<z.infer<typeof analysisSchema>>}
 */
export async function analyzeIncident(incidentText, signals, relevantIncidents) {
  const buildMessages = (errorContext) => {
    const contextBlock =
      relevantIncidents.length > 0
        ? `Similar past incidents:\n${relevantIncidents.map(formatIncident).join('\n\n')}`
        : 'No closely matching past incidents found.';

    const userContent =
      `Incident description:\n${incidentText}\n\n` +
      `Extracted signals:\n${JSON.stringify(signals, null, 2)}\n\n` +
      `${contextBlock}\n\n` +
      `Platform architecture:\n${SYSTEM_DESCRIPTION}` +
      (errorContext
        ? `\n\nNote: your previous response was invalid (${errorContext}). Fix and return ONLY the JSON object.`
        : '');

    return [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ];
  };

  return callLLMWithRetry(buildMessages, analysisSchema);
}

function formatIncident(inc) {
  return `[${inc.id}] ${inc.title}\n${inc.description}\nCategory: ${inc.category}`;
}
