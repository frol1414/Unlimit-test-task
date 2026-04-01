import { PAST_INCIDENTS } from '../data/incidents.js';

/**
 * Stage 2 — Retriever: deterministic keyword-based context retrieval.
 * No LLM call — matches parsed signals against known past incidents.
 *
 * @param {object} signals - Output from Stage 1 (parseIncident).
 * @returns {object[]} Up to 2 most relevant past incidents.
 */
export function retrieveContext(signals) {
  const searchTerms = buildSearchTerms(signals);

  const scored = PAST_INCIDENTS.map((incident) => {
    const score = incident.keywords.reduce((acc, keyword) => {
      const matches = searchTerms.some(
        (term) => term.includes(keyword) || keyword.includes(term)
      );
      return acc + (matches ? 1 : 0);
    }, 0);

    const serviceBonus = incident.services.reduce((acc, svc) => {
      return acc + (signals.services.some((s) => s.toLowerCase().includes(svc.toLowerCase()) || svc.toLowerCase().includes(s.toLowerCase())) ? 2 : 0);
    }, 0);

    return { ...incident, score: score + serviceBonus };
  });

  const relevant = scored
    .filter((i) => i.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  return relevant;
}

function buildSearchTerms(signals) {
  const rawTerms = [
    ...signals.services,
    ...signals.error_types,
    ...signals.external_providers,
    ...signals.symptoms.flatMap((s) => s.toLowerCase().split(/\s+/)),
  ];

  return rawTerms
    .map((t) => t.toLowerCase().trim())
    .filter((t) => t.length > 2);
}
