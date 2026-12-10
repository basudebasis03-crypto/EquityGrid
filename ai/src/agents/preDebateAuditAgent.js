import { z } from 'zod';
import { compactCompanySnapshot } from '../orchestrator/topicGuardrail.js';
import { flexString, runAgentStep } from './runAgentStep.js';

export const PreDebateAuditSchema = z.object({
  dataResearch: z.object({
    primaryTicker: flexString,
    comparedTickers: z.array(flexString).default([]),
    market: flexString.default('GLOBAL'),
    timeHorizon: flexString.default('1-3 months'),
    needsClarification: z.boolean().default(false),
    clarificationQuestion: z.string().nullable().default(null),
    companyOverview: flexString,
    dataFreshnessNotes: flexString,
    missingInformation: z.array(flexString).default([]),
    verifiedFactsCount: z.coerce.number().int().min(0).default(0),
  }),
  fundamental: z
    .object({
      financialPerformance: flexString.default('Grounded in SEC filings and company snapshot.'),
      fundamentalAnalysis: flexString.default('Fundamental indicators audited against available statements.'),
      importantIndicators: z
        .array(
          z.object({
            name: flexString,
            value: flexString,
            interpretation: flexString,
            sourceTag: flexString.default('[1]'),
          })
        )
        .default([]),
      periodComparison: flexString.default('Refer to SEC filings for multi-period trends.'),
    })
    .optional()
    .default({
      financialPerformance: 'Grounded in SEC filings and company snapshot.',
      fundamentalAnalysis: 'Fundamental indicators audited against available statements.',
      importantIndicators: [],
      periodComparison: 'Refer to SEC filings for multi-period trends.',
    }),
  newsSentiment: z
    .object({
      newsAnalysis: flexString.default('Available news reviewed alongside official regulatory filings.'),
      verifiedHighlights: z
        .array(
          z.object({
            headline: flexString,
            publisher: flexString,
            originalUrl: z.string().nullable().default(null),
            classification: z
              .enum([
                'VERIFIED_FILING',
                'EXCHANGE_DATA',
                'CORROBORATED_NEWS',
                'UNVERIFIED',
                'FLAGGED_RUMOUR',
              ])
              .catch('CORROBORATED_NEWS'),
            matchesFiling: z.boolean().default(false),
          })
        )
        .default([]),
      misleadingOrDuplicateFlags: z.array(flexString).default([]),
    })
    .optional()
    .default({
      newsAnalysis: 'Available news reviewed alongside official regulatory filings.',
      verifiedHighlights: [],
      misleadingOrDuplicateFlags: [],
    }),
});

/**
 * Consolidated Data + Fundamental + News audit step tuned for single-call Groq Qwen OTPM budget.
 */
export async function runPreDebateAuditAgent({
  llmProvider,
  query,
  ticker,
  queryIntent = 'GENERAL_MARKET',
  entityResolution = null,
  experienceLevel,
  companySnapshot,
  financialStatements,
  newsItems = [],
  evidenceBlock,
  macroSummary,
  hasImage,
  imageBase64,
  imageMimeType,
}) {
  const compactSnapshot = compactCompanySnapshot(companySnapshot);
  const compactNews = newsItems.slice(0, 3).map((n) => ({
    headline: String(n.headline || '').slice(0, 120),
    publisher: n.source || n.newsSource?.name,
    status: n.verificationStatus || n.status,
    publishedAt: n.publishedAt || n.timestamp,
  }));

  const compactStatements = Array.isArray(financialStatements)
    ? financialStatements.slice(0, 2)
    : [];

  const resolutionLine = entityResolution?.resolutionNote
    ? `\nBrand->Parent Resolution: ${entityResolution.resolutionNote}`
    : '';

  const prompt = `User Query: "${query}"
Intent: ${queryIntent} | Ticker: ${ticker || 'MARKET'} | Level: ${experienceLevel} | Image: ${hasImage ? 'YES' : 'NO'}${resolutionLine}
Snapshot: ${compactSnapshot ? JSON.stringify(compactSnapshot) : 'Unavailable'}
Statements: ${compactStatements.length ? JSON.stringify(compactStatements) : 'See evidence'}
Macro: ${macroSummary ? String(macroSummary).slice(0, 220) : 'Unavailable'}
News: ${compactNews.length ? JSON.stringify(compactNews) : 'None'}
Evidence:
${evidenceBlock}

Rules:
- Broad stock market/index/prediction queries MUST set needsClarification=false (use "MARKET", "S&P 500", or "NIFTY 50").
- Distinguish Share Price, Market Capitalization, Enterprise Value, Revenue, and Net Profit precisely.
- Keep fields concise (1-2 sentences each). Never invent numbers. Audit missing info & rumours honestly.

Return strict JSON:
{
  "dataResearch": {
    "primaryTicker": "string",
    "comparedTickers": [],
    "market": "US | IN | EU | GLOBAL",
    "timeHorizon": "1-3 months",
    "needsClarification": false,
    "clarificationQuestion": null,
    "companyOverview": "1-2 sentence overview",
    "dataFreshnessNotes": "exact dates & providers",
    "missingInformation": ["missing item"],
    "verifiedFactsCount": 1
  },
  "fundamental": {
    "financialPerformance": "concise revenue/margin/cashflow citing [1]",
    "fundamentalAnalysis": "concise valuation/debt/ROE summary",
    "importantIndicators": [{"name": "Revenue", "value": "figure or Unavailable", "interpretation": "short note", "sourceTag": "[1]"}],
    "periodComparison": "YoY/QoQ note or unavailable"
  },
  "newsSentiment": {
    "newsAnalysis": "concise summary distinguishing filings vs news/rumours",
    "verifiedHighlights": [],
    "misleadingOrDuplicateFlags": []
  }
}`;

  return runAgentStep({
    agentName: 'PreDebateAuditAgent',
    llmProvider,
    systemInstruction:
      'You are Agent 1 (Data Research, Fundamentals & News Verification Auditor) for EquityGrid. Output concise strict JSON grounded only in provided records.',
    prompt,
    schema: PreDebateAuditSchema,
    imageBase64,
    imageMimeType,
    maxOutputTokens: 580,
    temperature: 0.1,
  });
}
