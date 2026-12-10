import { extractCitedIndices } from '../rag/citationBuilder.js';

const PROHIBITED_ADVICE_PATTERNS = [
  /guaranteed\s+(profit|return|gain)/i,
  /100%\s+(certain|sure|guaranteed)/i,
  /risk[\s-]free\s+return/i,
  /you\s+must\s+(buy|sell)\s+now/i,
  /target\s+price\s+of\s+[$₹€£¥]/i,
];

/**
 * Verifies citations, detects fabricated citation indices, and checks for prohibited advice claims.
 */
export function verifyAgentClaims({ citedPassages = [], texts = [] }) {
  const validIndices = new Set(citedPassages.map((c) => c.citationIndex));
  const referencedIndices = extractCitedIndices(texts);

  const invalidCitationIndices = referencedIndices.filter((idx) => !validIndices.has(idx));
  const validCitationIndices = referencedIndices.filter((idx) => validIndices.has(idx));

  const prohibitedMatches = [];
  for (const text of texts) {
    if (typeof text !== 'string') continue;
    for (const pattern of PROHIBITED_ADVICE_PATTERNS) {
      if (pattern.test(text)) {
        prohibitedMatches.push(pattern.source);
      }
    }
  }

  return {
    totalEvidenceCount: citedPassages.length,
    referencedIndices,
    validCitationIndices,
    invalidCitationIndices,
    hasFabricatedCitations: invalidCitationIndices.length > 0,
    prohibitedPhrasingDetected: prohibitedMatches,
    evidenceCoverageRatio:
      citedPassages.length > 0
        ? Number((validCitationIndices.length / citedPassages.length).toFixed(2))
        : 0,
  };
}
