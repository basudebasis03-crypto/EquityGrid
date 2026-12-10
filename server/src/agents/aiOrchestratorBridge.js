import { createLLMProvider, runResearchPipeline } from '@equitygrid/ai';
import { env } from '../config/env.js';

export function getConfiguredLLMProvider() {
  const explicitKey = process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || '';
  const groqKey = process.env.GROQ_API_KEY || '';
  const apiKey = explicitKey || groqKey || '';

  const configuredProvider = process.env.LLM_PROVIDER || env.LLM_PROVIDER;
  const usingGroqFallback = !explicitKey && Boolean(groqKey);

  const provider =
    usingGroqFallback && (!configuredProvider || configuredProvider === 'gemini')
      ? 'openai-compatible'
      : configuredProvider;

  const baseUrl = usingGroqFallback
    ? process.env.OPENAI_BASE_URL && process.env.OPENAI_BASE_URL !== 'https://api.openai.com/v1'
      ? process.env.OPENAI_BASE_URL
      : 'https://api.groq.com/openai/v1'
    : process.env.OPENAI_BASE_URL || env.OPENAI_BASE_URL;

  const model = usingGroqFallback
    ? process.env.LLM_MODEL && process.env.LLM_MODEL !== 'gemini-2.5-flash'
      ? process.env.LLM_MODEL
      : 'openai/gpt-oss-120b'
    : process.env.LLM_MODEL || env.LLM_MODEL;

  return createLLMProvider({
    provider,
    apiKey,
    baseUrl,
    model,
  });
}

export async function executeMultiAgentResearch(params) {
  const llmProvider = params.llmProvider || getConfiguredLLMProvider();
  return runResearchPipeline({
    ...params,
    llmProvider,
  });
}
