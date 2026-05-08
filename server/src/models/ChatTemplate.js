const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ChatTemplate = sequelize.define('chat_template', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    system_instruction: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    created_by: {
        type: DataTypes.INTEGER,
        allowNull: true
    }
}, {
    tableName: 'chat_templates',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

module.exports = ChatTemplate;
