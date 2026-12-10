import { z } from 'zod';
import { AGENT_PROMPTS } from '../prompts/agentPrompts.js';
import { flexString, runAgentStep } from './runAgentStep.js';

export const RiskOutputSchema = z.object({
  overallRiskLevel: z.enum(['LOW', 'MODERATE', 'ELEVATED', 'HIGH']).default('MODERATE'),
  summaryBullets: flexString,
  detailedRiskAssessment: flexString,
  marketRisks: z.array(flexString).default([]),
  companyRisks: z.array(flexString).default([]),
  concentrationRisks: z.array(flexString).default([]),
  liquidityNotes: flexString,
  dataUncertaintyNotes: flexString,
});

export async function runRiskAnalysisAgent({
  llmProvider,
  query,
  ticker,
  experienceLevel,
  companySnapshot,
  macroSummary,
  evidenceBlock,
}) {
  const prompt = `User Query: "${query}"
Focus Ticker: ${ticker}
Reader Level: ${experienceLevel}

Company Volatility / Leverage Snapshot:
${companySnapshot ? JSON.stringify({ beta: companySnapshot.beta, debtToEquity: companySnapshot.debtToEquity, exchange: companySnapshot.exchange, sector: companySnapshot.sector }, null, 2) : 'Unavailable'}

Macroeconomic Backdrop:
${macroSummary || 'No live macro series provided.'}

Retrieved Evidence:
${evidenceBlock}

Return JSON matching:
{
  "overallRiskLevel": "LOW | MODERATE | ELEVATED | HIGH",
  "summaryBullets": "• Risk point 1 [1]\\n• Unverified/macro risk note [UNSOURCED]",
  "detailedRiskAssessment": "Plain-English explanation of business, macro, concentration, liquidity, and data uncertainty risks.",
  "marketRisks": ["string"],
  "companyRisks": ["string"],
  "concentrationRisks": ["string"],
  "liquidityNotes": "string",
  "dataUncertaintyNotes": "string"
}`;

  return runAgentStep({
    agentName: 'RiskAnalysisAgent',
    llmProvider,
    systemInstruction: AGENT_PROMPTS.RISK_ANALYSIS,
    prompt,
    schema: RiskOutputSchema,
    maxOutputTokens: 380,
    temperature: 0.2,
  });
}
