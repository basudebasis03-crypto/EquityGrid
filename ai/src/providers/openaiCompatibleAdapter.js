export class OpenAICompatibleAdapter {
  constructor({
    apiKey,
    baseUrl = 'https://api.openai.com/v1',
    model = 'gpt-4o-mini',
    timeoutMs = 45000,
  } = {}) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.model = model;
    this.timeoutMs = timeoutMs;
  }

  isConfigured() {
    return Boolean(this.apiKey && this.apiKey !== 'MY_LLM_API_KEY' && this.apiKey !== 'MY_GEMINI_API_KEY');
  }

  async generateJson({ systemInstruction, prompt, imageBase64, imageMimeType, maxOutputTokens = 2048, temperature = 0.2, modelOverride = null }) {
    if (!this.isConfigured()) {
      const err = new Error('LLM_API_KEY is not configured for OpenAI-compatible provider.');
      err.code = 'LLM_NOT_CONFIGURED';
      throw err;
    }

    const baseModel = modelOverride || this.model;
    const useGroqVision =
      Boolean(imageBase64) &&
      this.baseUrl.includes('groq.com') &&
      !/scout|maverick|vision/i.test(baseModel);
    const activeModel = useGroqVision ? 'meta-llama/llama-4-scout-17b-16e-instruct' : baseModel;

    const userContent = imageBase64
      ? [
          {
            type: 'image_url',
            image_url: {
              url: `data:${imageMimeType || 'image/png'};base64,${imageBase64}`,
            },
          },
          { type: 'text', text: prompt },
        ]
      : prompt;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('LLM request timed out')), this.timeoutMs);

    try {
      const sendCompletion = async (useJsonFormat = true) =>
        fetch(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: activeModel,
            temperature,
            max_tokens: maxOutputTokens,
            ...(useJsonFormat ? { response_format: { type: 'json_object' } } : {}),
            ...(this.baseUrl.includes('groq.com') && activeModel.includes('gpt-oss')
              ? { reasoning_effort: 'low' }
              : {}),
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userContent },
            ],
          }),
        });

      let res = await sendCompletion(true);

      if (!res.ok) {
        const body = await res.text().catch(() => '');
        if (res.status === 400 && /Failed to generate JSON|json_validate_failed/i.test(body)) {
          res = await sendCompletion(false);
        } else {
          const err = new Error(`LLM provider returned HTTP ${res.status}: ${body.slice(0, 240)}`);
          err.statusCode = res.status;
          const retryAfterSec = Number(res.headers.get('retry-after'));
          if (Number.isFinite(retryAfterSec) && retryAfterSec > 0) {
            err.retryAfterMs = retryAfterSec * 1000 + 250;
          } else {
            const match = body.match(/try again in (\d+(?:\.\d+)?)s/i);
            if (match) {
              err.retryAfterMs = Math.ceil(Number(match[1]) * 1000) + 300;
            }
          }
          throw err;
        }
      }

      if (!res.ok) {
        const body = await res.text().catch(() => '');
        const err = new Error(`LLM provider returned HTTP ${res.status}: ${body.slice(0, 240)}`);
        err.statusCode = res.status;
        throw err;
      }

      const payload = await res.json();
      const rawText = payload?.choices?.[0]?.message?.content?.trim();
      if (!rawText) {
        throw new Error('Empty JSON response returned from OpenAI-compatible provider.');
      }

      const cleaned = rawText
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      const jsonSlice =
        firstBrace !== -1 && lastBrace > firstBrace
          ? cleaned.slice(firstBrace, lastBrace + 1)
          : cleaned;

      return {
        data: JSON.parse(jsonSlice),
        usage: payload?.usage
          ? {
              promptTokens: payload.usage.prompt_tokens ?? 0,
              completionTokens: payload.usage.completion_tokens ?? 0,
              totalTokens: payload.usage.total_tokens ?? 0,
            }
          : null,
        provider: 'openai-compatible',
        model: activeModel,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
