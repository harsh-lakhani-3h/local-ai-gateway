const { Sequelize } = require('sequelize');
require('dotenv').config();

// We create a new Sequelize instance to connect to our MySQL database.
// You will need to replace 'your_username' and 'your_password' with your actual MySQL credentials.
const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  dialect: 'mysql', // Explicitly stating we are using MySQL
  logging: false    // Set to true if you want to see the raw SQL queries in the console
});

module.exports = sequelize;
