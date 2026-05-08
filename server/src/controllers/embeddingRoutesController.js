const { loadRouteConfig, writeRouteConfig, VALID_PROMPT_POSITIONS } = require('../routeConfig');

const sanitizeExamples = (examples) =>
  (Array.isArray(examples) ? examples : [])
    .map((e) => String(e || '').trim())
    .filter(Boolean);

function sanitizeAction(action = {}) {
  const type = action?.type;
  if (!type) throw new Error('action.type is required');

  if (type === 'prompt_injection') {
    const prompt_position = action.prompt_position || 'top';
    if (!VALID_PROMPT_POSITIONS.has(prompt_position)) {
      throw new Error('action.prompt_position must be one of: top, last, all');
    }
    if (!action.system_prompt || typeof action.system_prompt !== 'string') {
      throw new Error('action.system_prompt is required for prompt_injection');
    }
    return {
      type,
      prompt_position,
      system_prompt: action.system_prompt.trim(),
      ...(action.use_rag && { 
        use_rag: true, 
        entity_id: action.entity_id 
      })
    };
  }

  if (type === 'tool_call') {
    if (!action.tool_name || !action.endpoint) {
      throw new Error('tool_call action requires tool_name and endpoint');
    }
    return {
      type,
      tool_name: String(action.tool_name),
      endpoint: String(action.endpoint),
    };
  }

  return { type };
}

// GET /api/embedding-routes
exports.getEmbeddingRoutesConfig = async (req, res, next) => {
  try {
    const config = loadRouteConfig();
    res.json(config);
  } catch (err) {
    next(err);
  }
};

// PUT /api/embedding-routes/model
exports.updateEmbeddingModel = async (req, res, next) => {
  try {
    const { embedding_model } = req.body;
    if (!embedding_model || typeof embedding_model !== 'string') {
      return res.status(400).json({ error: 'embedding_model is required' });
    }

    const config = loadRouteConfig();
    config.embedding_model = embedding_model.trim();
    writeRouteConfig(config);

    res.json({ message: 'Embedding model updated' });
  } catch (err) {
    next(err);
  }
};

// PUT /api/embedding-routes/config
exports.updateEmbeddingConfig = async (req, res, next) => {
  try {
    const config = loadRouteConfig();
    const { min_confidence, fallback_route } = req.body || {};

    if (min_confidence != null) {
      const val = Number(min_confidence);
      if (Number.isNaN(val) || val < 0 || val > 1) {
        return res.status(400).json({ error: 'min_confidence must be between 0 and 1' });
      }
      config.min_confidence = val;
    }

    if (fallback_route != null) {
      if (!config.routes.some((r) => r.name === fallback_route)) {
        return res.status(400).json({ error: 'fallback_route must match an existing route name' });
      }

      // If switching fallback away from a route that has no examples, that route would
      // become a normal route and fail strict validation. Auto-heal by adding one
      // seed example from description (or a generic sentence) so save can succeed.
      const currentFallbackRoute = config.routes.find((r) => r.name === config.fallback_route);
      if (
        fallback_route !== config.fallback_route &&
        currentFallbackRoute &&
        (!Array.isArray(currentFallbackRoute.examples) || currentFallbackRoute.examples.length === 0)
      ) {
        const seed =
          (typeof currentFallbackRoute.description === 'string' &&
            currentFallbackRoute.description.trim()) ||
          'General assistance request';
        currentFallbackRoute.examples = [seed];
      }

      config.fallback_route = fallback_route;
    }

    writeRouteConfig(config);
    res.json({ message: 'Config updated' });
  } catch (err) {
    next(err);
  }
};

// POST /api/embedding-routes/routes
exports.addEmbeddingRoute = async (req, res, next) => {
  try {
    const { name, description, examples, action, tags, metadata } = req.body || {};
    if (!name || !description) {
      return res.status(400).json({ error: 'name and description are required' });
    }

    const sanitizedExamples = sanitizeExamples(examples);
    const sanitizedAction = sanitizeAction(action);

    const config = loadRouteConfig();
    if (config.routes.some((r) => r.name === name)) {
      return res.status(409).json({ error: `Route name '${name}' already exists` });
    }

    const newRoute = {
      name: String(name).trim(),
      description: String(description).trim(),
      examples: sanitizedExamples,
      action: sanitizedAction,
      tags: Array.isArray(tags) ? tags : [],
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
    };

    if (newRoute.name !== config.fallback_route && newRoute.examples.length === 0) {
      return res.status(400).json({ error: 'examples are required for non-fallback routes' });
    }

    config.routes.push(newRoute);
    writeRouteConfig(config);
    res.status(201).json({ message: 'Route added', route: newRoute });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to add route' });
  }
};

// PUT /api/embedding-routes/routes/:name
exports.updateEmbeddingRoute = async (req, res, next) => {
  try {
    const { name } = req.params;
    const config = loadRouteConfig();
    const idx = config.routes.findIndex((r) => r.name === name);
    if (idx === -1) return res.status(404).json({ error: 'Route not found' });

    const current = config.routes[idx];
    const payload = req.body || {};
    const nextAction = payload.action ? sanitizeAction(payload.action) : current.action;
    const nextRoute = {
      ...current,
      description:
        typeof payload.description === 'string' && payload.description.trim()
          ? payload.description.trim()
          : current.description,
      examples: payload.examples ? sanitizeExamples(payload.examples) : current.examples,
      action: nextAction,
      tags: Array.isArray(payload.tags) ? payload.tags : current.tags,
      metadata:
        payload.metadata && typeof payload.metadata === 'object'
          ? payload.metadata
          : current.metadata,
    };

    if (name !== config.fallback_route && (!nextRoute.examples || nextRoute.examples.length === 0)) {
      return res.status(400).json({ error: 'examples are required for non-fallback routes' });
    }

    config.routes[idx] = nextRoute;
    writeRouteConfig(config);
    res.json({ message: 'Route updated', route: config.routes[idx] });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update route' });
  }
};

// DELETE /api/embedding-routes/routes/:name
exports.deleteEmbeddingRoute = async (req, res, next) => {
  try {
    const { name } = req.params;
    const config = loadRouteConfig();
    if (name === config.fallback_route) {
      return res.status(400).json({ error: 'Cannot delete fallback route' });
    }

    const before = config.routes.length;
    config.routes = config.routes.filter((r) => r.name !== name);
    if (config.routes.length === before) return res.status(404).json({ error: 'Route not found' });

    writeRouteConfig(config);
    res.json({ message: 'Route deleted' });
  } catch (err) {
    next(err);
  }
};

