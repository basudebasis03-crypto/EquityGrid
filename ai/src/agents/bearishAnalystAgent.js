import { z } from 'zod';
import { AGENT_PROMPTS } from '../prompts/agentPrompts.js';
import { flexString, runAgentStep } from './runAgentStep.js';

export const BearishOutputSchema = z.object({
  summaryBullets: flexString,
  detailedAnalysis: flexString,
  downsideFactors: z.array(z.string()).default([]),
  findings: z.array(
    z.object({
      claimText: z.string(),
      confidenceNote: z.string().default('Grounded in retrieved evidence'),
    })
  ).default([]),
});

export async function runBearishAnalystAgent({
  llmProvider,
  query,
  ticker,
  experienceLevel,
  evidenceBlock,
  imageBase64,
  imageMimeType,
}) {
  const prompt = `User Query: "${query}"
Focus Ticker: ${ticker}
Reader Level: ${experienceLevel}

Retrieved Evidence:
${evidenceBlock}

Return JSON matching:
{
  "summaryBullets": "• Bearish point 1 with citation [1]\\n• Bearish point 2 with citation [2]",
  "detailedAnalysis": "Concise paragraph explaining margin pressures, competitive headwinds, valuation stretch, or declining trends citing [1], [2].",
  "downsideFactors": ["downside factor 1", "downside factor 2"],
  "findings": [
    { "claimText": "Factual bearish risk [2]", "confidenceNote": "Primary disclosure support" }
  ]
}`;

  return runAgentStep({
    agentName: 'BearishAnalystAgent',
    llmProvider,
    systemInstruction: AGENT_PROMPTS.BEARISH_ANALYST,
    prompt,
    schema: BearishOutputSchema,
    imageBase64,
    imageMimeType,
    maxOutputTokens: 380,
    temperature: 0.2,
  });
}
