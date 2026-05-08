const assert = require('assert');
const { loadRouteConfig, validateConfigShape } = require('../routeConfig');

function run() {
  const config = loadRouteConfig();
  validateConfigShape(config);

  assert.ok(Array.isArray(config.routes), 'routes must be array');
  assert.ok(config.routes.length > 0, 'routes must not be empty');
  assert.ok(config.fallback_route, 'fallback_route is required');
  assert.ok(
    config.routes.some((r) => r.name === config.fallback_route),
    'fallback route must exist'
  );

  for (const route of config.routes) {
    assert.ok(route.name, 'route.name required');
    assert.ok(route.action?.type, `route ${route.name} action.type required`);
    if (route.action.type === 'prompt_injection') {
      assert.ok(route.action.system_prompt, `route ${route.name} system_prompt required`);
      assert.ok(
        ['top', 'last', 'all'].includes(route.action.prompt_position),
        `route ${route.name} prompt_position must be top|last|all`
      );
    }
    if (route.name !== config.fallback_route) {
      assert.ok(route.examples.length > 0, `route ${route.name} requires examples`);
    }
  }

  console.log('routeConfigValidation.test: OK');
}

run();

