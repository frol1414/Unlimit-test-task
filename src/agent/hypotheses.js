import { z } from 'zod';
import { callLLMWithRetry } from './llm.js';
import { SYSTEM_DESCRIPTION } from '../data/system.js';

const hypothesesSchema = z.object({
  hypotheses: z
    .array(
      z.object({
        title: z.string().min(1),
        reasoning: z.string().min(1),
        next_steps: z.array(z.string().min(1)).min(2).max(3),
      })
    )
    .min(1)
    .max(3),
});

const SYSTEM_PROMPT = `
You are a senior on-call engineer for a payment platform.
You will receive an incident description, its classification, extracted signals, and relevant past incidents.

Your task is to generate up to 3 hypotheses about the root cause, each with concrete diagnostic next steps.

Return a JSON object with EXACTLY this structure:
{
  "hypotheses": [
    {
      "title": string,        // short hypothesis name
      "reasoning": string,    // why this hypothesis fits the observed symptoms
      "next_steps": string[]  // 2-3 concrete actions: what to check, which logs/metrics to look at
    }
  ]
}

Rules:
- 1 to 3 hypotheses, ordered from most to least likely
- next_steps must be concrete and actionable (mention specific logs, metrics, dashboards, commands)
- Always respond in English. Return ONLY the JSON object, no extra text.
`.trim();

/**
 * Stage 4 — Hypothesis Generator: produces root-cause hypotheses with diagnostic steps.
 * @param {string} incidentText
 * @param {object} signals - Output from Stage 1.
 * @param {object} analysis - Output from Stage 3.
 * @param {object[]} relevantIncidents - Output from Stage 2.
 * @returns {Promise<z.infer<typeof hypothesesSchema>>}
 */
export async function generateHypotheses(incidentText, signals, analysis, relevantIncidents) {
  const buildMessages = (errorContext) => {
    const contextBlock =
      relevantIncidents.length > 0
        ? `Similar past incidents:\n${relevantIncidents.map(formatIncident).join('\n\n')}`
        : 'No closely matching past incidents found.';

    const userContent =
      `Incident description:\n${incidentText}\n\n` +
      `Classification: ${analysis.category} | Severity: ${analysis.severity}\n` +
      `Summary: ${analysis.summary}\n\n` +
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

  return callLLMWithRetry(buildMessages, hypothesesSchema);
}

function formatIncident(inc) {
  return `[${inc.id}] ${inc.title}\n${inc.description}\nCategory: ${inc.category}`;
}
