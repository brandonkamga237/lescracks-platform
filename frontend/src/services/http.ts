import { ENV } from '@/config/env';
import { currentAccessToken } from '@/services/auth';

/** The error shape every failed request answers with. Mirrors ApiError on the backend. */
export interface ApiErrorBody {
  code: string;
  message: string;
  path?: string;
  fields?: Record<string, string>;
  reference?: string;
}

/**
 * A failure the caller can display.
 *
 * `message` is already written for a person to read — the backend composes it in French —
 * so a screen shows it as is rather than inventing its own wording, which would drift.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string>;
  readonly reference?: string;

  constructor(status: number, body: Partial<ApiErrorBody>) {
    super(body.message || (status >= 500
      ? 'Le service est temporairement indisponible. Réessaie dans un instant.'
      : status === 401 ? 'Ta session a expiré. Reconnecte-toi pour continuer.'
        : status === 403 ? 'Tu n’as pas accès à cette action.' : 'Une erreur est survenue.'));
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code || 'UNKNOWN';
    this.fields = body.fields;
    this.reference = body.reference;
  }

  get isUnauthenticated(): boolean {
    return this.status === 401;
  }
}

export type AuthTransport = 'cookie' | 'oidc';

const transportKey = 'lescracks.auth.transport';
// Shared across tabs, like the session it describes.
let transport: AuthTransport = localStorage.getItem(transportKey) === 'oidc' ? 'oidc' : 'cookie';

export function getAuthTransport(): AuthTransport {
  return transport;
}

export function setAuthTransport(value: AuthTransport) {
  transport = value;
  localStorage.setItem(transportKey, value);
}

export type Query = Record<string, string | number | boolean | (string | number)[] | undefined | null>;

/** Skips empty values, so an untouched filter never becomes `?search=`. */
function queryString(query?: Query): string {
  if (!query) return '';

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length === 0) continue;
      value.forEach((item) => params.append(key, String(item)));
    } else {
      params.append(key, String(value));
    }
  }

  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}

interface RequestOptions {
  query?: Query;
  body?: unknown;
  /** Multipart, for the two endpoints that take a file. */
  form?: FormData;
  signal?: AbortSignal;
  transport?: AuthTransport;
}

/** Who is asking: the bearer token for OIDC members, the session cookie otherwise. */
function credentialsFor(path: string, transport?: AuthTransport) {
  const headers: Record<string, string> = {};
  // Sign-in, sign-up and reset always set or clear the session cookie, whatever transport the
  // tab used last; an OIDC member never also sends that cookie.
  const cookieEndpoint = /^\/(?:admin\/)?auth\/(?:login|register|logout|forgot-password|reset-password)$/.test(path);
  const mode = cookieEndpoint ? 'cookie' : transport ?? getAuthTransport();
  const token = mode === 'oidc' ? currentAccessToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  return { headers, mode };
}

async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const { headers, mode } = credentialsFor(path, options.transport);

  let body: BodyInit | undefined;
  if (options.form) {
    // Content-Type is left unset on purpose: the browser adds the multipart boundary.
    body = options.form;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const controller = new AbortController();
  const readOnly = method === 'GET';
  let timedOut = false;
  const cancel = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', cancel, { once: true });
  if (options.signal?.aborted) cancel();
  const timer = window.setTimeout(() => {
    if (controller.signal.aborted) return;
    timedOut = true;
    controller.abort();
  }, readOnly ? 15_000 : 120_000);

  try {
    const response = await fetch(
      `${ENV.API_BASE_URL}${path}${queryString(options.query)}`,
      { method, headers, body, signal: controller.signal, credentials: mode === 'cookie' ? 'include' : 'omit' },
    );

    if (response.status === 204) return undefined as T;

    if (response.status === 401 && !/^\/(?:me|(?:admin\/)?auth(?:\/|$))/.test(path)) {
      window.dispatchEvent(new Event('lescracks:session-expired'));
    }

    const text = await response.text();
    let payload: unknown;
    try {
      payload = text ? safeParse(text) : null;
    } catch {
      throw new ApiError(response.ok ? 502 : response.status, { message: 'Le serveur a renvoyé une réponse illisible. Réessaie dans un instant.' });
    }

    if (!response.ok) {
      throw new ApiError(response.status, (payload ?? {}) as Partial<ApiErrorBody>);
    }
    if (payload === null) throw new ApiError(502, { message: 'Le serveur a renvoyé une réponse vide.' });
    return payload as T;
  } catch (cause) {
    if (timedOut) {
      throw new ApiError(408, {
        code: 'REQUEST_TIMEOUT',
        message: readOnly
          ? 'Le serveur met trop de temps à répondre. Réessaie dans un instant.'
          : 'Le délai de réponse est dépassé. Le résultat de ton action est incertain : vérifie si elle a été effectuée avant de réessayer.',
      });
    }
    throw cause;
  } finally {
    window.clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }
}

/** A proxy or gateway can answer html where json was expected; that is still an error. */
function safeParse(text: string): unknown {
  return JSON.parse(text);
}

/** A file the server hands out to whoever is signed in. */
async function blob(path: string): Promise<Blob> {
  const { headers, mode } = credentialsFor(path);
  const response = await fetch(`${ENV.API_BASE_URL}${path}`, { headers, credentials: mode === 'cookie' ? 'include' : 'omit' });
  if (!response.ok) {
    const text = await response.text();
    let body: Partial<ApiErrorBody> = {};
    try { body = text ? JSON.parse(text) : {}; } catch { /* the status alone says enough */ }
    throw new ApiError(response.status, body);
  }
  return response.blob();
}

async function download(path: string, filename: string): Promise<void> {
  const url = URL.createObjectURL(await blob(path));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * A file sent with its progress, from 0 to 1. `fetch` cannot report it, and a book on a slow
 * line takes longer than the two minutes given to other writes: here, only silence is an error.
 */
function upload<T>(method: string, path: string, form: FormData, onProgress: (share: number) => void): Promise<T> {
  const { headers, mode } = credentialsFor(path);
  return new Promise((resolve, reject) => {
    const call = new XMLHttpRequest();
    call.open(method, `${ENV.API_BASE_URL}${path}`);
    call.withCredentials = mode === 'cookie';
    Object.entries(headers).forEach(([name, value]) => call.setRequestHeader(name, value));
    call.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(event.loaded / event.total); };
    call.onerror = () => reject(new ApiError(0, { message: 'L’envoi a été interrompu. Vérifie ta connexion et réessaie.' }));
    call.onload = () => {
      if (call.status === 401) window.dispatchEvent(new Event('lescracks:session-expired'));
      let body: unknown = null;
      try { body = safeParse(call.responseText); } catch { /* the status alone says enough */ }
      if (call.status === 413) reject(new ApiError(413, { message: 'Ce fichier est trop lourd pour le serveur.' }));
      else if (call.status < 200 || call.status >= 300 || body === null) reject(new ApiError(call.status, (body ?? {}) as Partial<ApiErrorBody>));
      else resolve(body as T);
    };
    call.send(form);
  });
}

/** The address of something the browser fetches by itself: a picture, a file it saves. */
const address = (path: string) => `${ENV.API_BASE_URL}${path}`;

/** A long answer read piece by piece, for a download that shows where it stands. */
async function stream(path: string, signal: AbortSignal): Promise<{ body: ReadableStream<Uint8Array>; size: number }> {
  const { headers, mode } = credentialsFor(path);
  const response = await fetch(address(path), { headers, signal, credentials: mode === 'cookie' ? 'include' : 'omit' });
  if (!response.ok || !response.body) {
    let body: Partial<ApiErrorBody> = {};
    try { body = await response.json(); } catch { /* the status alone says enough */ }
    throw new ApiError(response.ok ? 502 : response.status, body);
  }
  return { body: response.body, size: Number(response.headers.get('Content-Length') ?? 0) };
}

export const http = {
  blob,
  download,
  upload,
  address,
  stream,
  get: <T>(path: string, query?: Query, signal?: AbortSignal, transport?: AuthTransport) =>
    request<T>('GET', path, { query, signal, transport }),
  post: <T>(path: string, body?: unknown, query?: Query) =>
    request<T>('POST', path, { body, query }),
  postForm: <T>(path: string, form: FormData) => request<T>('POST', path, { form }),
  put: <T>(path: string, body?: unknown, query?: Query) =>
    request<T>('PUT', path, { body, query }),
  putForm: <T>(path: string, form: FormData) => request<T>('PUT', path, { form }),
  patch: <T>(path: string, body?: unknown, query?: Query) =>
    request<T>('PATCH', path, { body, query }),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
