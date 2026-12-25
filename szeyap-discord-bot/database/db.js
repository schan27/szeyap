const mysql = require("mysql2/promise");
require("dotenv").config({ path: __dirname + "/../src/.env" });

// A pool connects when first used and replaces connections that MySQL has closed
module.exports = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});
