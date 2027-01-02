const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

// The whole database is one file, which is created the first time the bot runs
const db = new Database(process.env.DB_PATH || path.join(__dirname, "bot.db"));
db.pragma("journal_mode = WAL"); // keeps the file safe if the bot stops in the middle of a write
db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

// Adds the columns that are missing from databases made by an older version of the bot
const userColumns = db.pragma("table_info(Users)").map(({ name }) => name);
if (!userColumns.includes("hideBrackets")) {
  db.exec("ALTER TABLE Users ADD COLUMN hideBrackets INTEGER NOT NULL DEFAULT 0");
}

module.exports = db;
