// src/api/index.js
import axios from 'axios';
import { getApiBaseUrl } from './getApiBaseUrl';

const baseURL = getApiBaseUrl();

if (import.meta.env.DEV) {
  console.log(
    '[API] axios baseURL:',
    baseURL === '' ? '(empty = same origin, /api/* proxied to backend in dev)' : baseURL
  );
}

const API = axios.create({
  baseURL,
  withCredentials: true, // Send cookies automatically with every request
});

API.interceptors.request.use((config) => {
  if (import.meta.env.DEV) {
    const path = config.url?.startsWith('http') ? config.url : `${config.baseURL ?? ''}${config.url ?? ''}`;
    console.log('[API] →', (config.method || 'get').toUpperCase(), path);
  }
  return config;
});

API.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log('[API] ←', response.status, response.config.url);
    }
    return response;
  },
  (error) => {
    const cfg = error.config;
    const fullUrl = cfg ? `${cfg.baseURL ?? ''}${cfg.url ?? ''}` : '';
    console.error('[API] ✖ request failed:', error.message);
    console.error('[API]   url:', fullUrl || cfg?.url);
    console.error('[API]   status:', error.response?.status);
    console.error('[API]   response data:', error.response?.data);
    console.error('[API]   code:', error.code, 'network error?:', !error.response);
    return Promise.reject(error);
  }
);

export default API;
