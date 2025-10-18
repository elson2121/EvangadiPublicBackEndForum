// In db/dbconfig.js
const { Pool } = require("pg");
require("dotenv").config();

// Use the single URL from the environment variable
const db = new Pool({
  connectionString: process.env.DATABASE_URL, 
  // We don't need the SSL block because we're using the Internal URL!
});

module.exports = db;