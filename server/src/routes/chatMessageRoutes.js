const express = require('express');
const router = express.Router();
const chatSessionController = require('../controllers/chatSessionController');
const { protect } = require('../middleware/authMiddleware');

router.get('/:sessionId', protect, chatSessionController.getMessages);
router.put('/:messageId', protect, chatSessionController.updateMessage);
router.delete('/:messageId', protect, chatSessionController.deleteMessage);

module.exports = router;
