const { EventEmitter } = require("events");
const { Collection } = require("discord.js");

const db = require("../../database/db");
const { defaultRomanType } = require("../config/config.json");

class StateManager extends EventEmitter {
  constructor(options) {
    super(options);
    this.db = db;
    this.commands = new Collection();
    this.guildPrefixCache = new Map();
  }

  // Returns the server's prefix, and saves the server first if it is new
  addGuild(guild) {
    this.db
      .prepare("INSERT INTO Guilds (guildId, guildOwnerId) VALUES (?, ?) ON CONFLICT DO NOTHING")
      .run(guild.id, guild.ownerId);
    return this.db.prepare("SELECT cmdPrefix FROM Guilds WHERE guildId = ?").get(guild.id)
      .cmdPrefix;
  }

  removeGuild(guildId) {
    this.db.prepare("DELETE FROM Guilds WHERE guildId = ?").run(guildId);
  }

  setPrefix(guildId, prefix) {
    this.db.prepare("UPDATE Guilds SET cmdPrefix = ? WHERE guildId = ?").run(prefix, guildId);
  }

  // Returns the user's saved romanization, or the default if they haven't picked one
  getFavRomanType(userId) {
    const row = this.db.prepare("SELECT favRomanType FROM Users WHERE userId = ?").get(userId);
    return row?.favRomanType ?? defaultRomanType;
  }

  setFavRomanType(userId, favRomanType) {
    this.db
      .prepare(
        `INSERT INTO Users (userId, favRomanType) VALUES (?, ?)
        ON CONFLICT DO UPDATE SET favRomanType = excluded.favRomanType`
      )
      .run(userId, favRomanType);
  }

  // Adds to today's joins and leaves for a server, and updates its member count
  recordGrowth(guild, { joins = 0, leaves = 0 } = {}) {
    this.db
      .prepare(
        `INSERT INTO ServerGrowth (guildId, day, joins, leaves, memberCount)
        VALUES (?, date('now'), ?, ?, ?)
        ON CONFLICT DO UPDATE SET
          joins = joins + excluded.joins,
          leaves = leaves + excluded.leaves,
          memberCount = excluded.memberCount`
      )
      .run(guild.id, joins, leaves, guild.memberCount);
  }

  // Returns every day that something changed in a server, oldest first
  getGrowth(guildId) {
    return this.db
      .prepare(
        "SELECT day, joins, leaves, memberCount FROM ServerGrowth WHERE guildId = ? ORDER BY day"
      )
      .all(guildId);
  }
}

module.exports = new StateManager();
