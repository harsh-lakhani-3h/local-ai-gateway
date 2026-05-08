const ChatSession = require('../models/ChatSession');
const ChatMessage = require('../models/ChatMessage');

// Fetch all chat sessions for a specific user
exports.getSessions = async (req, res, next) => {
  try {
    const userId = req.user.id; 
    const sessions = await ChatSession.findAll({
      where: { user_id: userId },
      order: [['created_at', 'DESC']]
    });
    res.json(sessions);
  } catch (err) {
    next(err);
  }
};

// Create a new chat session
exports.createSession = async (req, res, next) => {
  try {
    const { title } = req.body;
    const userId = req.user.id;

    const session = await ChatSession.create({
      user_id: userId,
      title: title || 'New Chat'
    });
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
};

// Delete a session and all its messages (must belong to current user)
exports.deleteSession = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    const session = await ChatSession.findByPk(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (session.user_id !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await ChatMessage.destroy({ where: { session_id: sessionId } });
    await session.destroy();
    res.json({ message: 'Session deleted' });
  } catch (err) {
    next(err);
  }
};

// Fetch all messages for a specific session
exports.getMessages = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const session = await ChatSession.findByPk(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const messages = await ChatMessage.findAll({
      where: { session_id: sessionId },
      order: [['created_at', 'ASC']]
    });
    
    // Map to the simple {id, role, content} format
    const formattedMessages = messages.map(m => ({
      id: m.id,
      role: m.role,
      content: m.content
    }));

    res.json(formattedMessages);
  } catch (err) {
    next(err);
  }
};

// Update an existing message
exports.updateMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    const message = await ChatMessage.findByPk(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    message.content = content;
    await message.save();

    res.json({ id: message.id, role: message.role, content: message.content });
  } catch (err) {
    next(err);
  }
};

// Delete a message
exports.deleteMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    
    const message = await ChatMessage.findByPk(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    await message.destroy();
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
};
