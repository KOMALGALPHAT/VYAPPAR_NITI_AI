import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

interface AdvisorProductInput {
  name: string;
  category: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  minMarginPct: number;
  currentMarginPct: number;
  competitorPrice: number;
  isCompetitorDemo: boolean;
  stock: number;
  lowStockThreshold: number;
  soldCount: number;
  viewsCount: number;
}

interface AdvisorRequestBody {
  shopName?: string;
  products?: AdvisorProductInput[];
  topSearches?: { query: string; count: number }[];
  totalRevenue?: number;
  totalProfit?: number;
}

const app = express();
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'vyapaarniti-ai' });
});

app.post('/api/ai/pricing-advice', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY configured nahi hai. Settings > Secrets panel mein API key check karein.',
    });
    return;
  }

  const body = (req.body || {}) as AdvisorRequestBody;
  const products = Array.isArray(body.products) ? body.products.slice(0, 25) : [];
  const topSearches = Array.isArray(body.topSearches) ? body.topSearches.slice(0, 10) : [];

  if (products.length === 0) {
    res.status(400).json({ error: 'Kam se kam 1 product ka data bhejein.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const summaryPayload = {
      shopName: String(body.shopName || 'Apna Bazaar').slice(0, 80),
      totalRevenue: Number(body.totalRevenue || 0),
      totalProfit: Number(body.totalProfit || 0),
      products: products.map((p) => ({
        name: String(p.name || '').slice(0, 80),
        category: String(p.category || '').slice(0, 40),
        purchasePrice: Number(p.purchasePrice || 0),
        sellingPrice: Number(p.sellingPrice || 0),
        mrp: Number(p.mrp || 0),
        minMarginPct: Number(p.minMarginPct || 15),
        currentMarginPct: Number(p.currentMarginPct || 0),
        competitorPrice: Number(p.competitorPrice || 0),
        isCompetitorDemo: Boolean(p.isCompetitorDemo),
        stock: Number(p.stock || 0),
        lowStockThreshold: Number(p.lowStockThreshold || 5),
        soldCount: Number(p.soldCount || 0),
        viewsCount: Number(p.viewsCount || 0),
      })),
      topSearches,
    };

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Shop data analyze karo aur 4 practical, actionable Hinglish business & pricing suggestions do:\n${JSON.stringify(summaryPayload)}`,
      config: {
        systemInstruction:
          'You are VyapaarNiti AI, a friendly, practical retail pricing advisor for an Indian local kirana/retail shopkeeper. Write in natural, simple Hinglish (like "Aaj ka Munafa", "Stock Kam Hai", "Margin bachayein"). Never recommend a selling price below the shopkeeper minimum margin without explaining the issue. Always clearly mention "(Demo Competitor Data)" when referring to demo competitor prices. Never treat views as confirmed purchases. Return strictly valid JSON.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: 'Short 1-sentence Hinglish summary of today pricing health.',
            },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  action: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  priority: { type: Type.STRING },
                },
                required: ['title', 'action', 'reason', 'priority'],
              },
            },
          },
          required: ['headline', 'suggestions'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI sujhav load nahi ho paya.';
    console.error('Gemini pricing advice error:', message);
    res.status(500).json({
      error: `AI sujhav abhi uplabdh nahi hai: ${message}`,
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VyapaarNiti AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
