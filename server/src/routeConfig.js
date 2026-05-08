const fs = require('fs');
const path = require('path');

const ROUTES_JSON_PATH = path.join(__dirname, 'embedding_routes.json');

const VALID_PROMPT_POSITIONS = new Set(['top', 'last', 'all']);

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeLegacyRoute(route = {}) {
  // Legacy: { id, label, prototype, handler }
  const name = route.name || route.id;
  const description = route.description || route.label || name || '';
  const examples = Array.isArray(route.examples)
    ? route.examples
    : route.prototype
      ? [route.prototype]
      : [];

  let action = route.action;
  if (!action && route.handler?.type) {
    const type = route.handler.type;
    if (type === 'chat_default') {
      action = {
        type: 'prompt_injection',
        prompt_position: 'top',
        system_prompt:
          'You are a helpful assistant. Answer clearly and ask a clarifying question when needed.',
      };
    } else if (type === 'workflow_run') {
      action = { type: 'workflow_run' };
    } else if (type === 'admin_action') {
      action = {
        type: 'prompt_injection',
        prompt_position: 'top',
        system_prompt:
          'You are an admin assistant. Provide safe and compliant administrative guidance.',
      };
    } else {
      action = { type };
    }
  }

  return {
    ...route,
    name,
    description,
    examples,
    action,
  };
}

function validateAction(action, idx) {
  if (!action || typeof action !== 'object') {
    throw new Error(`Route[${idx}] missing action`);
  }
  if (!action.type || typeof action.type !== 'string') {
    throw new Error(`Route[${idx}] action.type is required`);
  }

  if (action.type === 'prompt_injection') {
    if (!action.system_prompt || typeof action.system_prompt !== 'string') {
      throw new Error(`Route[${idx}] prompt_injection requires action.system_prompt`);
    }
    const promptPosition = action.prompt_position || 'top';
    if (!VALID_PROMPT_POSITIONS.has(promptPosition)) {
      throw new Error(
        `Route[${idx}] invalid action.prompt_position. Expected one of: top, last, all`
      );
    }
  }
}

function validateConfigShape(config) {
  if (!config || typeof config !== 'object') {
    throw new Error('Invalid route config: expected object');
  }
  if (!Array.isArray(config.routes)) {
    throw new Error('Invalid route config: `routes` must be an array');
  }
  if (!config.fallback_route || typeof config.fallback_route !== 'string') {
    throw new Error('Invalid route config: `fallback_route` is required');
  }
  if (
    config.min_confidence != null &&
    (typeof config.min_confidence !== 'number' || config.min_confidence < 0 || config.min_confidence > 1)
  ) {
    throw new Error('Invalid route config: `min_confidence` must be between 0 and 1');
  }

  const seenNames = new Set();
  config.routes.forEach((r, idx) => {
    if (!r.name || typeof r.name !== 'string') {
      throw new Error(`Route[${idx}] name is required`);
    }
    if (seenNames.has(r.name)) {
      throw new Error(`Duplicate route name: ${r.name}`);
    }
    seenNames.add(r.name);

    if (!Array.isArray(r.examples)) {
      throw new Error(`Route[${idx}] examples must be an array`);
    }
    if (r.name !== config.fallback_route && r.examples.length === 0) {
      throw new Error(`Route[${idx}] requires at least one example`);
    }

    validateAction(r.action, idx);
  });

  if (!seenNames.has(config.fallback_route)) {
    throw new Error(
      `Invalid route config: fallback_route "${config.fallback_route}" does not exist`
    );
  }
}

function normalizeConfig(parsed) {
  const normalizedRoutes = asArray(parsed.routes).map((route) => normalizeLegacyRoute(route));
  const fallbackRoute =
    parsed.fallback_route ||
    (normalizedRoutes.find((r) => r.name === 'fallback')?.name || normalizedRoutes[0]?.name);

  const normalized = {
    embedding_model: parsed.embedding_model || process.env.EMBEDDING_MODEL_NAME || 'BAAI/bge-small-en-v1.5',
    min_confidence: typeof parsed.min_confidence === 'number' ? parsed.min_confidence : 0.45,
    fallback_route: fallbackRoute,
    routes: normalizedRoutes.map((r) => ({
      name: r.name,
      description: r.description || r.name,
      examples: asArray(r.examples).map((s) => String(s)),
      action:
        r.action?.type === 'prompt_injection'
          ? {
              ...r.action,
              prompt_position: r.action.prompt_position || 'top',
            }
          : r.action,
      tags: asArray(r.tags),
      metadata: r.metadata && typeof r.metadata === 'object' ? r.metadata : {},
    })),
  };

  validateConfigShape(normalized);
  return normalized;
}

function loadRouteConfig() {
  const raw = fs.readFileSync(ROUTES_JSON_PATH, 'utf8');
  const parsed = JSON.parse(raw);
  return normalizeConfig(parsed);
}

function writeRouteConfig(config) {
  validateConfigShape(config);
  fs.writeFileSync(ROUTES_JSON_PATH, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}

module.exports = {
  ROUTES_JSON_PATH,
  VALID_PROMPT_POSITIONS,
  normalizeConfig,
  validateConfigShape,
  loadRouteConfig,
  writeRouteConfig,
};

