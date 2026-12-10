import { z } from 'zod';

/**
 * Normalizes LLM array-or-string fields into newline-joined strings so models emitting
 * bullet arrays pass strict Zod validation cleanly without wasted retries.
 */
export const flexString = z.preprocess((val) => {
  if (Array.isArray(val)) return val.map((item) => String(item ?? '')).join('\n');
  if (val === null || val === undefined) return '';
  return String(val);
}, z.string());

const GROQ_AGENT_BUCKET = {
  DataResearchAgent: 'openai/gpt-oss-120b',
  PreDebateAuditAgent: 'openai/gpt-oss-120b',
  ThreeAgentDebate: 'openai/gpt-oss-120b',
  BullishAnalystAgent: 'openai/gpt-oss-120b',
  BearishAnalystAgent: 'openai/gpt-oss-120b',
  FundamentalAnalysisAgent: 'openai/gpt-oss-120b',
  RiskAnalysisAgent: 'openai/gpt-oss-120b',
  NewsSentimentAgent: 'openai/gpt-oss-120b',
  ResearchJudgeAgent: 'openai/gpt-oss-120b',
};

/**
 * Shared agent execution wrapper tracking timing, status, token usage, and structured errors.
 */
export async function runAgentStep({ agentName, llmProvider, systemInstruction, prompt, schema, imageBase64, imageMimeType, maxOutputTokens = 1600, temperature = 0.2 }) {
  const startedAt = Date.now();
  try {
    const res = await llmProvider.generateStructured({
      systemInstruction,
      prompt,
      schema,
      imageBase64,
      imageMimeType,
      maxOutputTokens,
      temperature,
      groqModelHint: GROQ_AGENT_BUCKET[agentName] || null,
    });

    return {
      agentName,
      status: 'COMPLETED',
      data: res.data,
      usage: res.usage,
      provider: res.provider,
      model: res.model,
      durationMs: Date.now() - startedAt,
      errorMessage: null,
    };
  } catch (err) {
    if (err.code === 'LLM_NOT_CONFIGURED') {
      throw err;
    }
    return {
      agentName,
      status: /timed out/i.test(err.message) ? 'TIMEOUT' : 'FAILED',
      data: null,
      usage: null,
      provider: llmProvider.providerName,
      model: llmProvider.model,
      durationMs: Date.now() - startedAt,
      statusCode: err.statusCode || null,
      errorMessage: err.message || 'Agent execution failed',
    };
  }
}
