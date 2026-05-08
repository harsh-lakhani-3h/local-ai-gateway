/**
 * API base URL for axios / fetch.
 * - Dev: empty string → same origin as Vite (use /api/...), proxied to backend → works on localhost AND LAN IP.
 * - Prod: same host :5000 unless VITE_API_URL is set.
 */
export function getApiBaseUrl() {
  if (import.meta.env.VITE_API_URL) {
    return String(import.meta.env.VITE_API_URL).replace(/\/$/, '');
  }
  if (import.meta.env.DEV) {
    return '';
  }
  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }
  return '';
}

/** Full URL or path for an API route (e.g. '/api/chat/stream'). */
export function getApiUrl(path) {
  const base = getApiBaseUrl();
  const p = path.startsWith('/') ? path : `/${path}`;
  if (!base) return p;
  return `${base}${p}`;
}
