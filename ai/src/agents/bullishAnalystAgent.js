import { z } from 'zod';
import { AGENT_PROMPTS } from '../prompts/agentPrompts.js';
import { flexString, runAgentStep } from './runAgentStep.js';

export const BullishOutputSchema = z.object({
  summaryBullets: flexString,
  detailedAnalysis: flexString,
  growthCatalysts: z.array(z.string()).default([]),
  findings: z.array(
    z.object({
      claimText: z.string(),
      confidenceNote: z.string().default('Grounded in retrieved evidence'),
    })
  ).default([]),
});

export async function runBullishAnalystAgent({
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
  "summaryBullets": "• Bullet 1 with citation [1]\\n• Bullet 2 with citation [2]",
  "detailedAnalysis": "Concise paragraph explaining positive business drivers, growth trends, and upside catalysts citing [1], [2].",
  "growthCatalysts": ["catalyst 1", "catalyst 2"],
  "findings": [
    { "claimText": "Factual bullish point [1]", "confidenceNote": "Primary filing support" }
  ]
}`;

  return runAgentStep({
    agentName: 'BullishAnalystAgent',
    llmProvider,
    systemInstruction: AGENT_PROMPTS.BULLISH_ANALYST,
    prompt,
    schema: BullishOutputSchema,
    imageBase64,
    imageMimeType,
    maxOutputTokens: 380,
    temperature: 0.2,
  });
}
