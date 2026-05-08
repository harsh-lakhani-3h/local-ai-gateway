// =========================================================================
// CHAT TEMPLATES ROUTES
// Connects the endpoints to the template logic.
// Notice how we use 'authMiddleware' to lock down security!
// =========================================================================

const express = require('express');
const router = express.Router();

const chatTemplateController = require('../controllers/chatTemplateController');

// Import our custom security guards!
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// 1. GET /api/chat-templates -> ANY logged in user can view available templates
router.get('/', protect, chatTemplateController.getAllTemplates);

// 2. POST /api/chat-templates -> ONLY Admins can create a new template
// The request must pass `protect` AND `authorizeRoles('ADMIN', 'SUPER_ADMIN')`
router.post(
    '/', 
    protect, 
    authorizeRoles('ADMIN', 'SUPER_ADMIN'), 
    chatTemplateController.createTemplate
);

// 3. PUT /api/chat-templates/:id/deactivate -> ONLY Admins can disable a template
router.put(
    '/:id/deactivate', 
    protect, 
    authorizeRoles('ADMIN', 'SUPER_ADMIN'), 
    chatTemplateController.deactivateTemplate
);

module.exports = router;
