import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DEFAULT_GAS_WEBAPP_URL =
  'https://script.google.com/macros/s/AKfycbyZ93dV86sJ0nUmNnmCoPfGIRcXafzpTJP-30IUiPawLiNuYVJvjH1vAeWqbKfUitSp/exec';

function validateGasUrl(rawUrl: string | undefined): { valid: true; url: string } | { valid: false; message: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      message: 'Endpoint server (GAS_WEBAPP_URL) belum dikonfigurasi pada environment variable.',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, message: 'GAS_WEBAPP_URL wajib menggunakan HTTPS.' };
    }
    if (parsed.hostname !== 'script.google.com') {
      return { valid: false, message: 'Domain GAS_WEBAPP_URL wajib script.google.com.' };
    }
    if (!parsed.pathname.endsWith('/exec')) {
      return { valid: false, message: 'Path GAS_WEBAPP_URL wajib berakhiran /exec.' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, message: 'Format GAS_WEBAPP_URL tidak valid.' };
  }
}

function hasSensitiveQueryParam(query: Record<string, unknown>): boolean {
  const blocked = ['pin', 'token', 'accesstoken', 'presensitoken', 'admintoken', 'password', 'secret'];
  return Object.keys(query).some((key) => blocked.includes(key.toLowerCase()));
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Transparent forwarding proxy to Google Apps Script (no PIN verification on server/Vercel)
  app.all('/api/gas', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    if (hasSensitiveQueryParam(req.query as Record<string, unknown>)) {
      res.status(400).json({
        success: false,
        code: 'INVALID_REQUEST',
        message: 'Token atau PIN tidak boleh dikirim melalui URL query string.',
      });
      return;
    }

    if (req.method === 'GET') {
      res.status(401).json({
        success: false,
        code: 'ACCESS_REQUIRED',
        message: 'Akses memerlukan verifikasi melalui permintaan POST.',
      });
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({
        success: false,
        code: 'METHOD_NOT_ALLOWED',
        message: 'Metode tidak diizinkan.',
      });
      return;
    }

    const validation = validateGasUrl(process.env.GAS_WEBAPP_URL || DEFAULT_GAS_WEBAPP_URL);
    if (!validation.valid) {
      res.status(503).json({
        success: false,
        code: 'GAS_NOT_CONFIGURED',
        message: validation.message,
      });
      return;
    }

    const payload = req.body && typeof req.body === 'object' ? req.body : {};
    const authHeader = req.headers.authorization;
    const forwardBody: Record<string, unknown> = { ...payload };
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ') && !forwardBody.accessToken) {
      forwardBody.accessToken = authHeader.slice(7).trim();
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const upstream = await fetch(validation.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(forwardBody),
        redirect: 'follow',
        signal: controller.signal,
      });

      const rawText = await upstream.text();
      let data: unknown;
      try {
        data = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          success: false,
          code: 'UPSTREAM_INVALID_JSON',
          message: 'Respons dari Google Apps Script tidak valid. Pastikan Web App telah di-deploy ulang dengan akses "Anyone".',
        });
        return;
      }

      res.status(200).json(data);
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      res.status(isAbort ? 504 : 502).json({
        success: false,
        code: isAbort ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_ERROR',
        message: isAbort
          ? 'Permintaan ke Google Apps Script melewati batas waktu.'
          : 'Tidak dapat terhubung ke Google Apps Script.',
      });
    } finally {
      clearTimeout(timeoutId);
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
