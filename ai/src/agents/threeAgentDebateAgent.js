import { z } from 'zod';
import { compactCompanySnapshot } from '../orchestrator/topicGuardrail.js';
import { flexString, runAgentStep } from './runAgentStep.js';

export const ThreeAgentDebateSchema = z.object({
  bullish: z.object({
    summaryBullets: flexString,
    detailedAnalysis: flexString.optional().default(''),
    growthCatalysts: z.array(flexString).default([]),
  }),
  bearish: z.object({
    summaryBullets: flexString,
    detailedAnalysis: flexString.optional().default(''),
    downsideFactors: z.array(flexString).default([]),
  }),
  risk: z.object({
    overallRiskLevel: z
      .preprocess(
        (v) => {
          const up = String(v || 'MODERATE').trim().toUpperCase();
          return ['LOW', 'MODERATE', 'ELEVATED', 'HIGH'].includes(up) ? up : 'MODERATE';
        },
        z.enum(['LOW', 'MODERATE', 'ELEVATED', 'HIGH'])
      )
      .default('MODERATE'),
    summaryBullets: flexString,
    detailedRiskAssessment: flexString.optional().default(''),
    marketRisks: z.array(flexString).default([]),
    companyRisks: z.array(flexString).default([]),
    concentrationRisks: z.array(flexString).default([]),
    liquidityNotes: flexString.optional().default('Standard secondary market liquidity.'),
    dataUncertaintyNotes: flexString.optional().default('Refer to data dates and missing disclosures.'),
  }),
});

/**
 * Executes a structured 3-agent debate round (Bull vs Bear vs Risk & Macro Strategist)
 * tuned cleanly for single-turn Groq token budgets while preserving distinct perspectives.
 */
export async function runThreeAgentDebate({
  llmProvider,
  query,
  ticker,
  experienceLevel,
  companySnapshot,
  macroSummary,
  evidenceBlock,
  preDebateAudit,
  imageBase64,
  imageMimeType,
}) {
  const compactSnapshot = compactCompanySnapshot(companySnapshot);
  const prompt = `User Query: "${query}"
Focus Ticker: ${ticker} | Level: ${experienceLevel}
Snapshot: ${compactSnapshot ? JSON.stringify(compactSnapshot) : 'Unavailable'}
Macro: ${macroSummary ? String(macroSummary).slice(0, 180) : 'Unavailable'}
Audited Fundamentals: ${preDebateAudit?.fundamental?.financialPerformance || 'See evidence'}
Evidence:
${evidenceBlock}

Stage a sharp 3-agent debate:
1. Bullish Analyst: Argue upside drivers, earnings resilience, and future rally catalysts citing [1].
2. Bearish Analyst: Directly rebut the Bull case with margin/valuation pressures and future pullback risks citing [1].
3. Risk & Macro Strategist: Stress-test BOTH Bull and Bear on beta/volatility, debt, macro rates, and [UNSOURCED] uncertainties.

Return strict JSON:
{
  "bullish": {
    "summaryBullets": "• Bull point 1 [1]\\n• Bull point 2 [1]",
    "detailedAnalysis": "2 concise sentences on upside catalysts",
    "growthCatalysts": ["catalyst 1", "catalyst 2"]
  },
  "bearish": {
    "summaryBullets": "• Bear rebuttal 1 [1]\\n• Bear downside risk 2 [1]",
    "detailedAnalysis": "2 concise sentences countering Bull thesis",
    "downsideFactors": ["risk 1", "risk 2"]
  },
  "risk": {
    "overallRiskLevel": "LOW | MODERATE | ELEVATED | HIGH",
    "summaryBullets": "• Macro/beta check debating both views [1]\\n• Data uncertainty / unverified factor [UNSOURCED]",
    "detailedRiskAssessment": "2 sentences balancing volatility, leverage, and macro sensitivity",
    "marketRisks": ["market risk"],
    "companyRisks": ["company risk"],
    "concentrationRisks": [],
    "liquidityNotes": "short note",
    "dataUncertaintyNotes": "short note"
  }
}`;

  return runAgentStep({
    agentName: 'ThreeAgentDebate',
    llmProvider,
    systemInstruction:
      'You orchestrate EquityGrid’s 3-agent stock market debate (Bullish Analyst vs Bearish Analyst vs Risk & Macro Strategist). Ground facts strictly in evidence; never promise returns. Output strict JSON.',
    prompt,
    schema: ThreeAgentDebateSchema,
    imageBase64,
    imageMimeType,
    maxOutputTokens: 920,
    temperature: 0.2,
  });
}
