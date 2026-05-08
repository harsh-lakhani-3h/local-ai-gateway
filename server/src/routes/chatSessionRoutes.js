const express = require('express');
const router = express.Router();
const chatSessionController = require('../controllers/chatSessionController');
const { protect } = require('../middleware/authMiddleware');

// Base URL: /api/chat-sessions
router.get('/', protect, chatSessionController.getSessions);
router.post('/', protect, chatSessionController.createSession);
router.delete('/:sessionId', protect, chatSessionController.deleteSession);

// Since frontend makes calls to /api/chat-messages/:sessionId,
// we will export a separate route for it, OR we can handle it here as well.
// Let's create an endpoint in this file but mount it to /api/chat-messages in server.js
router.get('/messages/:sessionId', protect, chatSessionController.getMessages);

module.exports = router;
