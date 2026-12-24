// Vercel Serverless Proxy untuk Google Apps Script
// Tanpa verifikasi PIN di Vercel — seluruh autentikasi ditangani di Google Apps Script.

interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

const DEFAULT_GAS_WEBAPP_URL =
  'https://script.google.com/macros/s/AKfycbyZ93dV86sJ0nUmNnmCoPfGIRcXafzpTJP-30IUiPawLiNuYVJvjH1vAeWqbKfUitSp/exec';

function validateGasUrl(rawUrl: string | undefined): { valid: true; url: string } | { valid: false; message: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      message: 'Variabel GAS_WEBAPP_URL belum diatur di Vercel Project Settings.',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, message: 'GAS_WEBAPP_URL wajib menggunakan protokol HTTPS.' };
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

function hasSensitiveQueryParam(query: Record<string, unknown> | undefined): boolean {
  if (!query) return false;
  const blocked = ['pin', 'token', 'accesstoken', 'presensitoken', 'admintoken', 'password', 'secret'];
  return Object.keys(query).some((key) => blocked.includes(key.toLowerCase()));
}

function parseBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (typeof body === 'object') {
    return body as Record<string, unknown>;
  }
  return {};
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (hasSensitiveQueryParam(req.query)) {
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

  const forwardBody = { ...parseBody(req.body) };
  const authRaw = req.headers?.authorization;
  const authHeader = Array.isArray(authRaw) ? authRaw[0] : authRaw;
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
        message: 'Respons dari Google Apps Script tidak valid.',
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
}
