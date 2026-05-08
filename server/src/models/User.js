// =========================================================================
// SEQUELIZE MODEL: USER
// This maps directly to the 'users' table in our MySQL database.
// =========================================================================

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database'); // Import our new Sequelize connection!

const User = sequelize.define('User', {
    // Model attributes are defined here
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true, // No duplicate emails allowed
        validate: {
            isEmail: true // Sequelize automatically checks if it looks like an email!
        }
    },
    password_hash: {
        type: DataTypes.STRING(255),
        allowNull: false,
    },
    role: {
        type: DataTypes.ENUM('USER', 'ADMIN', 'SUPER_ADMIN'),
        defaultValue: 'USER'
    }
}, {
    tableName: 'users',
    // No Sequelize timestamps: some deployments have no `created_at` on `users`; ordering uses `id`.
    // If your table has `created_at`, add: created_at: { type: DataTypes.DATE, allowNull: true },
    timestamps: false,
});

module.exports = User;
