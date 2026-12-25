CREATE TABLE IF NOT EXISTS Guilds
(
  guildId VARCHAR(100) NOT NULL PRIMARY KEY,
  guildOwnerId VARCHAR(100) NOT NULL,
  cmdPrefix VARCHAR(10) NOT NULL DEFAULT '+',
  welcomeMessage BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS Users
(
  userId VARCHAR(100) NOT NULL PRIMARY KEY,
  favRomanType VARCHAR(10)
);

-- One row per server for each day (UTC) that something changed
CREATE TABLE IF NOT EXISTS ServerGrowth
(
  guildId VARCHAR(100) NOT NULL,
  day DATE NOT NULL,
  joins INT NOT NULL DEFAULT 0,
  leaves INT NOT NULL DEFAULT 0,
  memberCount INT NOT NULL,
  PRIMARY KEY (guildId, day)
);
