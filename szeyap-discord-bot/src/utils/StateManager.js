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

  // Adds to today's joins and leaves for a server, and updates its member count
  async recordGrowth(guild, { joins = 0, leaves = 0 } = {}) {
    try {
      await this.connection.query(
        `INSERT INTO ServerGrowth VALUES(?, UTC_DATE(), ?, ?, ?)
        ON DUPLICATE KEY UPDATE joins = joins + ?, leaves = leaves + ?, memberCount = ?`,
        [guild.id, joins, leaves, guild.memberCount, joins, leaves, guild.memberCount]
      );
    } catch (err) {
      console.error(err);
    }
  }

  // Resolves to every day that something changed in a server, oldest first
  async getGrowth(guildId) {
    const [rows] = await this.connection.query(
      `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, joins, leaves, memberCount
      FROM ServerGrowth WHERE guildId = ? ORDER BY day`,
      [guildId]
    );
    return rows;
  }
}

module.exports = new StateManager();
