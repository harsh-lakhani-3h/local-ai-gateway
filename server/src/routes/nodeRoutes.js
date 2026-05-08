// =========================================================================
// NODE MANAGEMENT ROUTES
// Endpoints for registering and managing LLM Inference Servers.
// =========================================================================

const express = require('express');
const router = express.Router();

const nodeController = require('../controllers/nodeController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// 1. GET /api/nodes -> Get all nodes (Useful for Admins viewing the dashboard)
router.get(
    '/', 
    protect, 
    authorizeRoles('ADMIN', 'SUPER_ADMIN'), 
    nodeController.getAllNodes
);

// 1.1 GET /api/nodes/available -> Enabled models for user dropdown
router.get(
    '/available',
    protect,
    nodeController.getAvailableModels
);

// 2. POST /api/nodes -> Register a new LLM server instance
router.post(
    '/', 
    protect, 
    authorizeRoles('ADMIN', 'SUPER_ADMIN'), 
    nodeController.addNode
);

// 3. PUT /api/nodes/:id/status -> Toggle a node offline/online for maintenance
router.put(
    '/:id/status', 
    protect, 
    authorizeRoles('ADMIN', 'SUPER_ADMIN'), 
    nodeController.toggleNodeStatus
);

// 4. PATCH /api/nodes/:id -> Edit model_name, host, port, capacity, json flag
router.patch(
    '/:id',
    protect,
    authorizeRoles('ADMIN', 'SUPER_ADMIN'),
    nodeController.updateNode
);

// 5. DELETE /api/nodes/:id
router.delete(
    '/:id',
    protect,
    authorizeRoles('ADMIN', 'SUPER_ADMIN'),
    nodeController.deleteNode
);

module.exports = router;
