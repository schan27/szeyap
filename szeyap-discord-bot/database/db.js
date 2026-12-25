const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

// The whole database is one file, which is created the first time the bot runs
const db = new Database(process.env.DB_PATH || path.join(__dirname, "bot.db"));
db.pragma("journal_mode = WAL"); // keeps the file safe if the bot stops in the middle of a write
db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

module.exports = db;
