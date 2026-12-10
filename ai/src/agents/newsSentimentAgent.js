import { z } from 'zod';
import { AGENT_PROMPTS } from '../prompts/agentPrompts.js';
import { flexString, runAgentStep } from './runAgentStep.js';

export const NewsSentimentOutputSchema = z.object({
  newsAnalysis: flexString,
  verifiedHighlights: z.array(
    z.object({
      headline: z.string(),
      publisher: z.string(),
      originalUrl: z.string().nullable().default(null),
      classification: z.enum([
        'VERIFIED_FILING',
        'EXCHANGE_DATA',
        'CORROBORATED_NEWS',
        'UNVERIFIED',
        'FLAGGED_RUMOUR',
      ]),
      matchesFiling: z.boolean().default(false),
    })
  ).default([]),
  misleadingOrDuplicateFlags: z.array(z.string()).default([]),
});

export async function runNewsSentimentAgent({
  llmProvider,
  query,
  ticker,
  newsItems = [],
  evidenceBlock,
}) {
  const newsPayload = newsItems.slice(0, 10).map((n) => ({
    headline: n.headline,
    summary: n.summary,
    publisher: n.source || n.newsSource?.name,
    status: n.verificationStatus || n.status,
    publishedAt: n.publishedAt || n.timestamp,
    originalUrl: n.originalUrl || null,
    manipulationReason: n.manipulationReason || null,
  }));

  const prompt = `User Query: "${query}"
Focus Ticker: ${ticker}

Available News Records:
${newsPayload.length > 0 ? JSON.stringify(newsPayload, null, 2) : 'No recent news records matched.'}

Official Filing Evidence:
${evidenceBlock}

Return JSON matching:
{
  "newsAnalysis": "Balanced synthesis distinguishing official filings from unverified rumours or duplicates, referencing publisher links.",
  "verifiedHighlights": [
    {
      "headline": "string",
      "publisher": "string",
      "originalUrl": "string or null",
      "classification": "VERIFIED_FILING | EXCHANGE_DATA | CORROBORATED_NEWS | UNVERIFIED | FLAGGED_RUMOUR",
      "matchesFiling": true
    }
  ],
  "misleadingOrDuplicateFlags": ["Any flagged rumour or duplicate story explanation"]
}`;

  return runAgentStep({
    agentName: 'NewsSentimentAgent',
    llmProvider,
    systemInstruction: AGENT_PROMPTS.NEWS_SENTIMENT,
    prompt,
    schema: NewsSentimentOutputSchema,
    maxOutputTokens: 420,
    temperature: 0.15,
  });
}
