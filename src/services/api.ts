import { ApiResult } from '../types';

const API_ENDPOINT = '/api/gas';

interface CallOptions {
  accessToken?: string | null;
  presensiToken?: string | null;
  adminToken?: string | null;
  onAccessRequired?: () => void;
  onUnauthorized?: () => void;
}

export async function callGasApi(
  payload: Record<string, unknown>,
  options: CallOptions = {}
): Promise<ApiResult> {
  const body: Record<string, unknown> = { ...payload };
  if (options.accessToken) body.accessToken = options.accessToken;
  if (options.presensiToken) body.presensiToken = options.presensiToken;
  if (options.adminToken) body.adminToken = options.adminToken;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }

  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = (await response.json()) as ApiResult;

    if (data.code === 'ACCESS_REQUIRED' && options.onAccessRequired) {
      options.onAccessRequired();
    } else if (data.code === 'UNAUTHORIZED' && options.onUnauthorized) {
      options.onUnauthorized();
    }

    return data;
  } catch {
    return {
      success: false,
      code: 'NETWORK_ERROR',
      message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
    };
  }
}
