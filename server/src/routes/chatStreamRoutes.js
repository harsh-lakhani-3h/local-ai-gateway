// =========================================================================
// CHAT ENGINE ROUTES
// Hooks into our massive Server-Sent Events controller!
// =========================================================================

const express = require('express');
const router = express.Router();
const chatStreamController = require('../controllers/chatStreamController');
const { protect } = require('../middleware/authMiddleware');
const { semanticRouteMiddleware } = require('../middleware/semanticRouteMiddleware');

// Using 'POST' because the user must send a secure chunk of data (their chat message)
// Everyone (Users & Admins) needs to be able to hit this, so we ONLY use 'protect'.
// No 'authorizeRoles' needed here.
// Semantic routing middleware must run after auth and before the controller,
// so it can inject a system prompt into the prompt messagesPayload.
// (Express processes middleware left-to-right.)
router.post('/stream', protect, semanticRouteMiddleware, chatStreamController.streamChat);

module.exports = router;
