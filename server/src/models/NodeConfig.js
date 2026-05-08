// =========================================================================
// SEQUELIZE MODEL: NODE CONFIGURATION
// Corresponds to the 'node_configs' table in our SQL schema.
// =========================================================================

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const NodeConfig = sequelize.define('NodeConfig', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    model_name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    host: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    port: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    max_load_capacity: {
        type: DataTypes.INTEGER,
        defaultValue: 10
    },
    is_online: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    supports_json_mode: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    tableName: 'node_configs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

module.exports = NodeConfig;
