const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const KnowledgeEntity = require('./KnowledgeEntity');

const Document = sequelize.define('documents', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  entity_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: KnowledgeEntity,
      key: 'id'
    }
  },
  file_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  file_type: {
    type: DataTypes.STRING(50),
    allowNull: true,
  }
}, {
  timestamps: true,
  tableName: 'documents',
  createdAt: 'created_at',
  updatedAt: false
});

// Relationships
KnowledgeEntity.hasMany(Document, { foreignKey: 'entity_id', onDelete: 'CASCADE' });
Document.belongsTo(KnowledgeEntity, { foreignKey: 'entity_id' });

module.exports = Document;
