const express = require('express');
const router = express.Router();

const embeddingRoutesController = require('../controllers/embeddingRoutesController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// Admin only
const adminGuard = [protect, authorizeRoles('ADMIN', 'SUPER_ADMIN')];

// GET config
router.get('/', ...adminGuard, embeddingRoutesController.getEmbeddingRoutesConfig);

// Update embedding model
router.put('/model', ...adminGuard, embeddingRoutesController.updateEmbeddingModel);
router.put('/config', ...adminGuard, embeddingRoutesController.updateEmbeddingConfig);

// CRUD routes array
router.post('/routes', ...adminGuard, embeddingRoutesController.addEmbeddingRoute);
router.put('/routes/:name', ...adminGuard, embeddingRoutesController.updateEmbeddingRoute);
router.delete('/routes/:name', ...adminGuard, embeddingRoutesController.deleteEmbeddingRoute);

module.exports = router;

