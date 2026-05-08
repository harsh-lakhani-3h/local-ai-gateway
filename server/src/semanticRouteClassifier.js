const axios = require('axios');
const { loadRouteConfig } = require('./routeConfig');

const DEFAULT_EMBEDDINGS_API_URL = 'http://127.0.0.1:8001';

async function routeViaPython({ query, metadata }) {
  const baseUrl = process.env.EMBEDDINGS_API_URL || DEFAULT_EMBEDDINGS_API_URL;
  const url = `${baseUrl.replace(/\/$/, '')}/api/route`;
  const resp = await axios.post(url, { query, metadata }, { timeout: 30_000 });
  return resp.data;
}

/**
 * Classify query via Python semantic router and return route + action.
 *
 * @param {string} query
 * @param {object} [options]
 * @param {object} [options.metadata] - optional metadata for route service
 * @returns {Promise<object>}
 */
async function classifyQueryRoute(query, { metadata } = {}) {
  if (!query || typeof query !== 'string') {
    throw new Error('classifyQueryRoute: `query` must be a non-empty string.');
  }

  const config = loadRouteConfig();
  const routeResponse = await routeViaPython({ query, metadata });
  const routeName = routeResponse?.route || config.fallback_route;
  const route = config.routes.find((r) => r.name === routeName);
  const fallbackRoute = config.routes.find((r) => r.name === config.fallback_route);

  const resolvedRoute = route || fallbackRoute;
  if (!resolvedRoute) {
    throw new Error('No valid route found, and fallback_route is missing.');
  }

  return {
    route: resolvedRoute.name,
    confidence: Number(routeResponse?.confidence ?? 0),
    action: resolvedRoute.action,
  };
}

module.exports = {
  classifyQueryRoute,
};

