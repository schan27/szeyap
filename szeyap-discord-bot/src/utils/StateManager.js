const { EventEmitter } = require("events");
const { Collection } = require("discord.js");

const connection = require("../../database/db");
const { defaultRomanType } = require("../config/config.json");

class StateManager extends EventEmitter {
  constructor(options) {
    super(options);
    this.connection = connection;
    this.commands = new Collection();
    this.guildPrefixCache = new Map();
    this.userFavRomanCache = new Map();
  }

  // Resolves to the user's saved romanization, or the default if they haven't picked one or the
  // database can't be reached, so that searching still works without it.
  async getFavRomanType(userId) {
    if (!this.userFavRomanCache.has(userId)) {
      try {
        const [rows] = await this.connection.query(
          "SELECT favRomanType FROM Users WHERE userId = ?",
          [userId]
        );
        this.userFavRomanCache.set(userId, rows[0]?.favRomanType ?? defaultRomanType);
      } catch (err) {
        console.error(err);
        return defaultRomanType;
      }
    }
    return this.userFavRomanCache.get(userId);
  }

  async setFavRomanType(userId, favRomanType) {
    await this.connection.query(
      "INSERT INTO Users VALUES(?, ?) ON DUPLICATE KEY UPDATE favRomanType = ?",
      [userId, favRomanType, favRomanType]
    );
    this.userFavRomanCache.set(userId, favRomanType);
  }
}

module.exports = new StateManager();
