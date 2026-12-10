import { z } from 'zod';
import { AGENT_PROMPTS } from '../prompts/agentPrompts.js';
import { compactCompanySnapshot } from '../orchestrator/topicGuardrail.js';
import { flexString, runAgentStep } from './runAgentStep.js';

export const FundamentalOutputSchema = z.object({
  financialPerformance: flexString,
  fundamentalAnalysis: flexString,
  importantIndicators: z.array(
    z.object({
      name: flexString,
      value: flexString,
      interpretation: flexString,
      sourceTag: flexString.default('[1]'),
    })
  ).default([]),
  periodComparison: flexString,
});

export async function runFundamentalAnalysisAgent({
  llmProvider,
  query,
  ticker,
  experienceLevel,
  financialStatements,
  companySnapshot,
  evidenceBlock,
}) {
  const compactSnapshot = compactCompanySnapshot(companySnapshot);
  const prompt = `User Query: "${query}"
Focus Ticker: ${ticker}
Reader Level: ${experienceLevel}

Company Fundamentals Snapshot:
${compactSnapshot ? JSON.stringify(compactSnapshot, null, 2) : 'Unavailable'}

Structured Financial Statements:
${financialStatements && financialStatements.length > 0 ? JSON.stringify(financialStatements, null, 2) : 'No multi-period structured statements loaded; rely only on verified filing excerpts.'}

Retrieved Evidence:
${evidenceBlock}

Return JSON matching:
{
  "financialPerformance": "Clear narrative covering revenue, profitability, margins, and cash flows with [N] citations.",
  "fundamentalAnalysis": "Analysis of balance sheet debt, ROE, capital efficiency, and valuation multiples where sufficient data exists.",
  "importantIndicators": [
    { "name": "Revenue / Margin / ROE / Debt-to-Equity", "value": "Reported figure or Unavailable", "interpretation": "Plain-English explanation", "sourceTag": "[1]" }
  ],
  "periodComparison": "Cross-period comparison or explicit statement if historical periods are unavailable."
}`;

  return runAgentStep({
    agentName: 'FundamentalAnalysisAgent',
    llmProvider,
    systemInstruction: AGENT_PROMPTS.FUNDAMENTAL_ANALYSIS,
    prompt,
    schema: FundamentalOutputSchema,
    maxOutputTokens: 550,
    temperature: 0.15,
  });
}
