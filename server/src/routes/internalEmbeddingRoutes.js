const express = require('express');
const router = express.Router();
const { loadRouteConfig } = require('../routeConfig');
const embeddingServiceAuth = require('../middleware/embeddingServiceAuth');

/** GET /api/internal/embedding-routes — read-only config for Python embedding service */
router.get('/', embeddingServiceAuth, (req, res, next) => {
  try {
    const config = loadRouteConfig();
    res.json(config);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
