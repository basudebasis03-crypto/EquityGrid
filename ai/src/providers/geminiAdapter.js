import { GoogleGenAI } from '@google/genai';

export class GeminiAdapter {
  constructor({ apiKey, model = 'gemini-2.5-flash', timeoutMs = 45000 } = {}) {
    this.apiKey = apiKey;
    this.model = model;
    this.timeoutMs = timeoutMs;
    this.client = apiKey
      ? new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'EquityGrid-Research-Platform/1.0',
            },
          },
        })
      : null;
  }

  isConfigured() {
    return Boolean(
      this.client &&
        this.apiKey &&
        this.apiKey !== 'MY_GEMINI_API_KEY' &&
        this.apiKey !== 'MY_LLM_API_KEY'
    );
  }

  async generateJson({ systemInstruction, prompt, imageBase64, imageMimeType, maxOutputTokens = 2048, temperature = 0.2 }) {
    if (!this.isConfigured()) {
      const err = new Error('GEMINI_API_KEY / LLM_API_KEY is not configured.');
      err.code = 'LLM_NOT_CONFIGURED';
      throw err;
    }

    const contents = imageBase64
      ? {
          parts: [
            {
              inlineData: {
                mimeType: imageMimeType && imageMimeType.startsWith('image/') ? imageMimeType : 'image/png',
                data: imageBase64,
              },
            },
            { text: prompt },
          ],
        }
      : prompt;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('LLM request timed out')), this.timeoutMs);

    try {
      const responsePromise = this.client.models.generateContent({
        model: this.model,
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          maxOutputTokens,
          temperature,
        },
      });

      const timeoutPromise = new Promise((_, reject) => {
        controller.signal.addEventListener(
          'abort',
          () => reject(new Error(`Gemini request timed out after ${this.timeoutMs}ms`)),
          { once: true }
        );
      });

      const response = await Promise.race([responsePromise, timeoutPromise]);
      const rawText = (response?.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty JSON response returned from Gemini model.');
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const data = JSON.parse(cleaned);
      const usage = response?.usageMetadata
        ? {
            promptTokens: response.usageMetadata.promptTokenCount ?? 0,
            completionTokens: response.usageMetadata.candidatesTokenCount ?? 0,
            totalTokens: response.usageMetadata.totalTokenCount ?? 0,
          }
        : null;

      return {
        data,
        usage,
        provider: 'gemini',
        model: this.model,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
