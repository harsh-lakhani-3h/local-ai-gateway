// =========================================================================
// SEQUELIZE MODEL: CHAT SESSION
// Maps to the 'chat_sessions' table. Groups messages together structurally.
// =========================================================================

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ChatSession = sequelize.define('ChatSession', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    template_id: {
        type: DataTypes.INTEGER,
        allowNull: true // Can be null if it's a generic chat without an admin preset
    },
    title: {
        type: DataTypes.STRING(255),
        defaultValue: 'New Chat'
    }
}, {
    tableName: 'chat_sessions',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

module.exports = ChatSession;
