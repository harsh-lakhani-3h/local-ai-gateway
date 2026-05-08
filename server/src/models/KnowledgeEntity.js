const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const KnowledgeEntity = sequelize.define('knowledge_entities', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('PERSON', 'ORGANIZATION'),
    allowNull: false,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  created_by: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
}, {
  timestamps: true,          // creates `createdAt` & `updatedAt` automatically
  tableName: 'knowledge_entities',
});
module.exports = KnowledgeEntity;
