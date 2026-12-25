const { EventEmitter } = require("events");
const { Collection } = require("discord.js");

const connection = require("../../database/db");

class StateManager extends EventEmitter {
  constructor(options) {
    super(options);
    this.connection = connection;
    this.commands = new Collection();
    this.guildPrefixCache = new Map();
    this.userFavRomanCache = new Map();
  }

  // Resolves to the user's saved romanization, null if they haven't picked one yet, or undefined
  // if the database can't be reached, so that searching still works without it.
  async getFavRomanType(userId) {
    if (!this.userFavRomanCache.has(userId)) {
      try {
        const [rows] = await this.connection.query(
          "SELECT favRomanType FROM Users WHERE userId = ?",
          [userId]
        );
        if (!rows.length) {
          await this.connection.query("INSERT IGNORE INTO Users VALUES(?, NULL)", [userId]);
        }
        this.userFavRomanCache.set(userId, rows[0]?.favRomanType ?? null);
      } catch (err) {
        console.error(err);
        return undefined;
      }
    }
    return this.userFavRomanCache.get(userId);
  }
}

module.exports = new StateManager();
