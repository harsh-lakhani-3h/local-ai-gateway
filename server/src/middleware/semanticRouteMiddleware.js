const ChatTemplate = require('../models/ChatTemplate');
const { classifyQueryRoute } = require('../semanticRouteClassifier');
const { loadRouteConfig } = require('../routeConfig');

// Middleware for POST /api/chat/stream:
// - classify `req.body.message` using the semantic router
// - map the chosen handler.type to a ChatTemplate (by name) OR fall back to a default system prompt
// - attach `req.semanticSystemPrompt` so chatStreamController can inject it into the LLM messagesPayload
exports.semanticRouteMiddleware = async (req, res, next) => {
  try {
    const message = req.body?.message;
    if (!message || typeof message !== 'string') return next();

    const routeChoice = await classifyQueryRoute(message, {
      metadata: {
        userId: req.user?.id,
        role: req.user?.role,
      },
    });
    const routeConfig = loadRouteConfig();

    const action = routeChoice?.action || null;
    if (!action?.type) return next();

    req.semanticRoute = routeChoice;
    req.semanticAction = action;
    req.semanticPromptPosition = action.prompt_position || 'top';

    if (action.type === 'prompt_injection') {
      let systemPrompt = action.system_prompt;

      // Optional SQL template override by route name or action type.
      const tpl = await ChatTemplate.findOne({
        where: {
          name: routeChoice.route || action.type,
          is_active: true,
        },
      });
      if (tpl?.system_instruction) {
        systemPrompt = tpl.system_instruction;
      }

      req.semanticSystemPrompt = systemPrompt;
    }

    const isFallback = routeChoice.route === routeConfig.fallback_route;
    console.info(
      '[semanticRoute]',
      JSON.stringify({
        userId: req.user?.id || null,
        route: routeChoice.route,
        confidence: routeChoice.confidence,
        actionType: action.type,
        isFallback,
      })
    );
  } catch (err) {
    // Fail open: if routing fails, still allow the request to reach the LLM.
    console.error('[semanticRouteMiddleware] routing failed:', err?.message || err);
  }

  return next();
};

