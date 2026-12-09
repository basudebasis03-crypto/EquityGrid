import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface FilingContext {
  id: string;
  citationIndex: number;
  docName: string;
  sourceType: string;
  date: string;
  ticker: string;
  passage: string;
}

interface ResearchRequestBody {
  query?: string;
  ticker?: string;
  contextFilings?: FilingContext[];
  imageBase64?: string;
  imageMimeType?: string;
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/research', async (req, res) => {
    const body = (req.body || {}) as ResearchRequestBody;
    const rawQuery = typeof body.query === 'string' ? body.query.trim() : '';
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const imageMimeType =
      typeof body.imageMimeType === 'string' && body.imageMimeType.startsWith('image/')
        ? body.imageMimeType
        : 'image/png';
    const query = rawQuery || (imageBase64 ? 'Analyze this uploaded stock chart or screenshot.' : '');
    const ticker = typeof body.ticker === 'string' ? body.ticker.trim().toUpperCase() : 'MARKET';
    const contextFilings = Array.isArray(body.contextFilings) ? body.contextFilings : [];

    if (!query) {
      res.status(400).json({ error: 'Please enter a question or upload a chart image.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Secrets. Add GEMINI_API_KEY in Settings > Secrets to run live AI research queries.',
      });
      return;
    }

    const filingsText =
      contextFilings.length > 0
        ? contextFilings
            .map(
              (f) =>
                `[${f.citationIndex}] (ID: ${f.id}) ${f.docName} | ${f.sourceType} | ${f.date} | Ticker: ${f.ticker}\nPassage: "${f.passage}"`
            )
            .join('\n\n')
        : 'No official filings matched this exact query. Any factual claim lacking filing support MUST be tagged [UNSOURCED].';

    const systemInstruction = `You are EquityGrid's Verified Multi-Agent Stock Research Assistant.
Strict rules:
1. Language & Tone: Write ALL output in clear, simple, jargon-free English that anyone can understand. Keep numeric citations like [1], [2] and the exact token [UNSOURCED] intact.
2. Multi-Agent Debate (Keep each agent crisp and scannable as 2 short bullet lines separated by "\\n", starting each bullet with "• "):
   - Bull Analyst: 2 short bullets on strengths grounded ONLY in the verified passages (or visible details in an uploaded chart image).
   - Bear Analyst: 2 short bullets on price or margin risks grounded ONLY in the verified passages (or visible chart levels).
   - Risk Analyst: 2 short bullets on debt, broader market risks, or unverified rumours.
   - Judge Thesis: 1–2 clear sentences summarizing all three views.
3. Strict Citations:
   - Every factual figure from the provided passages MUST include inline citation tags like [1], [2].
   - If the user asks about a rumour or claim NOT supported by the verified filings, mark it [UNSOURCED] and list it in rejectedClaims.
   - NEVER invent numbers not present in the provided passages or clearly visible in the attached image.
4. Directional Forecast:
   - Provide a calibrated probability (integer between 35 and 78) and direction (OUTPERFORM, NEUTRAL, or UNDERPERFORM) vs benchmark over a clear horizon (e.g., "4 weeks").
5. Educational research only: Never give investment advice or promise returns.`;

    const prompt = `User Question: "${query}"
Stock Focus: ${ticker}

Verified Company Filings:
${filingsText}

Generate the structured multi-agent research response now.`;

    const requestContents = imageBase64
      ? {
          parts: [
            {
              inlineData: {
                mimeType: imageMimeType,
                data: imageBase64,
              },
            },
            { text: prompt },
          ],
        }
      : prompt;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: requestContents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ticker: { type: Type.STRING },
              headline: { type: Type.STRING },
              forecast: {
                type: Type.OBJECT,
                properties: {
                  probability: { type: Type.INTEGER },
                  direction: { type: Type.STRING },
                  benchmark: { type: Type.STRING },
                  horizon: { type: Type.STRING },
                  summary: { type: Type.STRING },
                },
                required: ['probability', 'direction', 'benchmark', 'horizon', 'summary'],
              },
              debate: {
                type: Type.OBJECT,
                properties: {
                  bullAnalyst: { type: Type.STRING },
                  bearAnalyst: { type: Type.STRING },
                  riskMacroAuditor: { type: Type.STRING },
                  judgeThesis: { type: Type.STRING },
                },
                required: ['bullAnalyst', 'bearAnalyst', 'riskMacroAuditor', 'judgeThesis'],
              },
              finalAnswer: { type: Type.STRING },
              citedIndices: {
                type: Type.ARRAY,
                items: { type: Type.INTEGER },
              },
              rejectedClaims: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'ticker',
              'headline',
              'forecast',
              'debate',
              'finalAnswer',
              'citedIndices',
              'rejectedClaims',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response received from AI model.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate research analysis.';
      console.error('Gemini API error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EquityGrid server listening on http://localhost:${PORT}`);
  });
}

startServer();
