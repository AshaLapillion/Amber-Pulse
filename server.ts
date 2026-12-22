import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// POST /api/ai/translate — detects non-English text and translates into English
app.post('/api/ai/translate', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text) {
    res.status(400).json({ error: 'Text is required for translation check.' });
    return;
  }
  if (text.length > 2500) {
    res.status(400).json({ error: 'Text exceeds maximum length of 2500 characters.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Check Settings > Secrets to enable AI auto-translation.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are a language detector and translator for an English-only roleplay community where swearing and mature themes are permitted. Preserve "/me " prefixes, profanity, slang, and emotional tone faithfully without censoring. If the text is already English (even with slang, typos, profanity, or dino names), return isEnglish: true and translatedText equal to the original text. Otherwise translate naturally into English.',
      input: `Analyze and translate if non-English:\n${text}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            isEnglish: { type: 'boolean' },
            detectedLanguage: { type: 'string' },
            translatedText: { type: 'string' },
          },
          required: ['isEnglish', 'detectedLanguage', 'translatedText'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response from translation service.' });
      return;
    }
    const parsed = JSON.parse(raw);
    res.json({
      isEnglish: Boolean(parsed.isEnglish),
      detectedLanguage: String(parsed.detectedLanguage || 'English'),
      translatedText: String(parsed.translatedText || text),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Translation request failed.';
    console.error('Translation error:', message);
    res.status(502).json({ error: `AI translation failed: ${message}` });
  }
});

// POST /api/ai/grade-trivia — forgiving AI answer grading
app.post('/api/ai/grade-trivia', async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  const expectedAnswer =
    typeof req.body?.expectedAnswer === 'string' ? req.body.expectedAnswer.trim() : '';
  const playerAnswer =
    typeof req.body?.playerAnswer === 'string' ? req.body.playerAnswer.trim() : '';

  if (!question || !expectedAnswer || !playerAnswer) {
    res.status(400).json({ error: 'question, expectedAnswer, and playerAnswer are required.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Check Settings > Secrets to enable AI trivia grading.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are a friendly trivia grader. Forgive minor spelling mistakes, typos, missing articles, extra polite words, capitalization, punctuation, and grammar errors completely as long as the player clearly has the core factual answer right. Be strict only when the core fact or entity is wrong or missing.',
      input: `Question: ${question}\nExpected Answer: ${expectedAnswer}\nPlayer Answer: ${playerAnswer}\nGrade this submission.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            correct: { type: 'boolean' },
            feedback: { type: 'string' },
          },
          required: ['correct', 'feedback'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response from trivia grader.' });
      return;
    }
    const parsed = JSON.parse(raw);
    res.json({
      correct: Boolean(parsed.correct),
      feedback: String(parsed.feedback || (parsed.correct ? 'Correct!' : 'Not quite right.')),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Trivia grading failed.';
    console.error('Trivia grading error:', message);
    res.status(502).json({ error: `AI grading failed: ${message}` });
  }
});

function resolveDistDir(): string | null {
  const candidates = [
    __dirname, // when running bundled dist/server.js
    path.resolve(__dirname, 'dist'), // when running server.ts from project root
    path.resolve(process.cwd(), 'dist'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return null;
}

async function startServer() {
  // Keep unknown API routes as JSON 404 instead of falling through to SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const isRunningBundled =
    path.basename(__filename) === 'server.js' && fs.existsSync(path.join(__dirname, 'index.html'));
  const useStaticProd = process.env.NODE_ENV === 'production' || isRunningBundled;

  if (useStaticProd) {
    const distPath = resolveDistDir();
    if (!distPath) {
      throw new Error('Could not locate built frontend (index.html). Run "npm run build" first.');
    }
    const indexHtmlPath = path.join(distPath, 'index.html');

    // Never expose the bundled server entry file over HTTP
    app.get(['/server.js', '/server.js.map'], (_req, res) => {
      res.status(404).end();
    });

    app.use(express.static(distPath, { index: 'index.html', dotfiles: 'ignore' }));

    // Ensure root ("/") and every client route load the app cleanly
    app.get('/', (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
    app.get('*', (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    // Prevent Vite's client script from attempting a dead HMR WebSocket on port 24678
    app.get('/@vite/client', async (req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled in preview environment */',
        );
        res.status(200).type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Amber Pulse server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
