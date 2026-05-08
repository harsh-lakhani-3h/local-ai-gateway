// =========================================================================
// WORKFLOW ROUTES
// Connects the endpoints to the workflow engine logic.
// =========================================================================

const express = require('express');
const router = express.Router();
const workflowController = require('../controllers/workflowController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// 1. GET /api/workflows -> ANY logged in user can view available workflows
router.get('/', protect, workflowController.getAllWorkflows);

// 2. POST /api/workflows -> ONLY Admins can define new automation pipelines
router.post(
    '/', 
    protect, 
    authorizeRoles('ADMIN', 'SUPER_ADMIN'), 
    workflowController.createWorkflow
);

// 3. POST /api/workflows/:id/run -> Users send their data input here to start the engine!
router.post('/:id/run', protect, workflowController.runWorkflow);

module.exports = router;
