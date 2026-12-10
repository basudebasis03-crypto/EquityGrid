import { z } from 'zod';
import { AGENT_PROMPTS } from '../prompts/agentPrompts.js';
import { compactCompanySnapshot } from '../orchestrator/topicGuardrail.js';
import { runAgentStep } from './runAgentStep.js';

export const DataResearchOutputSchema = z.object({
  primaryTicker: z.string(),
  comparedTickers: z.array(z.string()).default([]),
  market: z.string().default('GLOBAL'),
  timeHorizon: z.string().default('4 weeks'),
  needsClarification: z.boolean().default(false),
  clarificationQuestion: z.string().nullable().default(null),
  companyOverview: z.string(),
  dataFreshnessNotes: z.string(),
  missingInformation: z.array(z.string()).default([]),
  verifiedFactsCount: z.number().int().min(0).default(0),
});

export async function runDataResearchAgent({
  llmProvider,
  query,
  ticker,
  companySnapshot,
  evidenceBlock,
  macroSummary,
  hasImage,
  imageBase64,
  imageMimeType,
}) {
  const compactSnapshot = compactCompanySnapshot(companySnapshot);
  const prompt = `User Query: "${query}"
Requested/Context Ticker: ${ticker || 'UNSPECIFIED'}
Uploaded Chart Image Attached: ${hasImage ? 'YES' : 'NO'}

Company Snapshot:
${compactSnapshot ? JSON.stringify(compactSnapshot, null, 2) : 'No company snapshot found in local registry.'}

Macro Context:
${macroSummary || 'No macro indicator summary attached.'}

Retrieved Evidence Passages:
${evidenceBlock}

Return JSON matching:
{
  "primaryTicker": "string",
  "comparedTickers": ["string"],
  "market": "US | IN | EU | GLOBAL",
  "timeHorizon": "string",
  "needsClarification": false,
  "clarificationQuestion": null,
  "companyOverview": "2-3 sentence objective company overview grounded in snapshot/filings",
  "dataFreshnessNotes": "Describe exact dates, data providers, and whether quotes are delayed/historical/seed",
  "missingInformation": ["list specific missing statements, metrics, or periods"],
  "verifiedFactsCount": 0
}`;

  return runAgentStep({
    agentName: 'DataResearchAgent',
    llmProvider,
    systemInstruction: AGENT_PROMPTS.DATA_RESEARCH,
    prompt,
    schema: DataResearchOutputSchema,
    imageBase64,
    imageMimeType,
    maxOutputTokens: 380,
    temperature: 0.1,
  });
}
