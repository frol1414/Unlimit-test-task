import { z } from 'zod';
import { parseIncident } from './parser.js';
import { retrieveContext } from './retriever.js';
import { analyzeIncident } from './analyzer.js';
import { generateHypotheses } from './hypotheses.js';

const outputSchema = z.object({
  category: z.string(),
  summary: z.string(),
  severity: z.enum(['low', 'medium', 'high']),
  hypotheses: z.array(
    z.object({
      title: z.string(),
      reasoning: z.string(),
      next_steps: z.array(z.string()),
    })
  ),
});

/**
 * Main agent pipeline. Runs all stages sequentially, passing context forward.
 *
 * Stage 1 — Parse: extract structured signals from raw incident text (LLM)
 * Stage 2 — Retrieve: find relevant past incidents by keyword matching (deterministic)
 * Stage 3 — Analyze: classify incident and assess severity (LLM)
 * Stage 4 — Hypothesize: generate root-cause hypotheses with next steps (LLM)
 * Stage 5 — Validate: assemble and validate the final output against JSON schema (Zod)
 *
 * @param {string} incidentText
 * @returns {Promise<z.infer<typeof outputSchema>>}
 */
export async function runPipeline(incidentText) {
  if (!incidentText || incidentText.trim().length === 0) {
    throw new Error('Incident description cannot be empty.');
  }

  const signals = await parseIncident(incidentText);
  const relevantIncidents = retrieveContext(signals);
  const analysis = await analyzeIncident(incidentText, signals, relevantIncidents);
  const { hypotheses } = await generateHypotheses(incidentText, signals, analysis, relevantIncidents);

  const output = outputSchema.parse({
    category: analysis.category,
    summary: analysis.summary,
    severity: analysis.severity,
    hypotheses,
  });

  return output;
}
