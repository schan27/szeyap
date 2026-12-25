-- This runs every time the bot starts, so tables are only created if they are missing
CREATE TABLE IF NOT EXISTS Guilds
(
  guildId TEXT NOT NULL PRIMARY KEY,
  guildOwnerId TEXT NOT NULL,
  cmdPrefix TEXT NOT NULL DEFAULT '+' CHECK (length(cmdPrefix) <= 10)
);

CREATE TABLE IF NOT EXISTS Users
(
  userId TEXT NOT NULL PRIMARY KEY,
  favRomanType TEXT NOT NULL
);

-- One row per server for each day (UTC) that something changed
CREATE TABLE IF NOT EXISTS ServerGrowth
(
  guildId TEXT NOT NULL,
  day TEXT NOT NULL, -- e.g. 2026-12-25
  joins INTEGER NOT NULL DEFAULT 0,
  leaves INTEGER NOT NULL DEFAULT 0,
  memberCount INTEGER NOT NULL,
  PRIMARY KEY (guildId, day)
);
