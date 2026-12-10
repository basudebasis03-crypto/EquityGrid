import { GeminiAdapter } from './geminiAdapter.js';
import { OpenAICompatibleAdapter } from './openaiCompatibleAdapter.js';

export class LLMConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LLMConfigurationError';
    this.code = 'LLM_NOT_CONFIGURED';
    this.statusCode = 503;
  }
}

export function createLLMProvider(options = {}) {
  const configuredProvider = (options.provider || process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const explicitKey = options.apiKey || process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || '';
  const groqKey = options.groqApiKey || process.env.GROQ_API_KEY || '';
  const apiKey = explicitKey || groqKey || '';
  const usingGroqFallback = !explicitKey && Boolean(groqKey);
  const providerName =
    usingGroqFallback && (!options.provider || configuredProvider === 'gemini')
      ? 'openai-compatible'
      : configuredProvider;
  const timeoutMs = Number(options.timeoutMs || process.env.LLM_TIMEOUT_MS || 45000);
  const maxRetries = Number(options.maxRetries ?? 3);

  let adapter;
  if (providerName === 'openai' || providerName === 'openai-compatible') {
    const baseUrl = usingGroqFallback
      ? options.baseUrl && options.baseUrl !== 'https://api.openai.com/v1'
        ? options.baseUrl
        : 'https://api.groq.com/openai/v1'
      : options.baseUrl || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
    const model = usingGroqFallback
      ? options.model && options.model !== 'gemini-2.5-flash'
        ? options.model
        : 'openai/gpt-oss-120b'
      : options.model || process.env.LLM_MODEL || 'gpt-4o-mini';

    adapter = new OpenAICompatibleAdapter({
      apiKey,
      baseUrl,
      model,
      timeoutMs,
    });
  } else {
    adapter = new GeminiAdapter({
      apiKey,
      model: options.model || process.env.LLM_MODEL || 'gemini-2.5-flash',
      timeoutMs,
    });
  }

  const isGroqAdapter =
    providerName === 'openai-compatible' &&
    Boolean(adapter.baseUrl?.includes('groq.com'));

  return {
    providerName,
    model: adapter.model,
    isGroq: isGroqAdapter,
    isConfigured: () => adapter.isConfigured(),
    async generateStructured({
      systemInstruction,
      prompt,
      schema,
      imageBase64,
      imageMimeType,
      maxOutputTokens = 2048,
      temperature = 0.2,
      groqModelHint = null,
    }) {
      if (!adapter.isConfigured()) {
        throw new LLMConfigurationError(
          `AI provider "${providerName}" is not configured. Set LLM_API_KEY (or GEMINI_API_KEY) in your .env file to execute multi-agent research.`
        );
      }

      let lastErr;
      const isGroq = Boolean(adapter.baseUrl?.includes('groq.com'));
      const primaryModel = isGroq && groqModelHint && !imageBase64 ? groqModelHint : adapter.model;
      const groqFallbacks =
        isGroq && primaryModel !== 'openai/gpt-oss-120b' ? ['openai/gpt-oss-120b'] : [];

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const modelOverride =
            attempt === 0
              ? primaryModel !== adapter.model
                ? primaryModel
                : null
              : isGroq && groqFallbacks.length > 0
                ? groqFallbacks[(attempt - 1) % groqFallbacks.length]
                : null;

          const result = await adapter.generateJson({
            systemInstruction,
            prompt,
            imageBase64,
            imageMimeType,
            maxOutputTokens,
            temperature,
            modelOverride,
          });
          if (schema) {
            const parsed = schema.safeParse(result.data);
            if (!parsed.success) {
              const issueText = parsed.error.issues
                .map((iss) => `${iss.path.join('.')}: ${iss.message}`)
                .join('; ');
              throw new Error(`Structured JSON schema mismatch: ${issueText}`);
            }
            return { ...result, data: parsed.data };
          }
          return result;
        } catch (err) {
          lastErr = err;
          if (err.code === 'LLM_NOT_CONFIGURED' || attempt === maxRetries) {
            break;
          }
          const retryMs = Number(err.retryAfterMs);
          const backoffMs =
            Number.isFinite(retryMs) && retryMs > 0
              ? Math.min(retryMs, 8000)
              : (err.statusCode === 429 ? 1100 : 450) * Math.pow(2, attempt);
          await new Promise((r) => setTimeout(r, backoffMs));
        }
      }

      throw lastErr;
    },
  };
}
