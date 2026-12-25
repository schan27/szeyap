const { REST } = require("@discordjs/rest");
const { Routes } = require("discord-api-types/v9");
const setupDatabase = require("../../database/setup");
const config = require("../config/config.json");
const StateManager = require("../utils/StateManager");

module.exports = {
  name: "ready",
  once: true,
  execute(client, commands) {
    console.log("Sze Yap bot is online");
    console.log("Commands:", commands.map(({ name }) => name).join(", "));

    const CLIENT_ID = client.user.id;

    const rest = new REST({
      version: "9",
    }).setToken(process.env.TOKEN);

    (async () => {
      try {
        if (process.env.DEV_STAGE === "production") {
          await rest.put(Routes.applicationCommands(CLIENT_ID), {
            body: commands,
          });
          console.log("Successfully registered commands globally.");
        } else {
          await rest.put(Routes.applicationGuildCommands(CLIENT_ID, String(config.guildId)), {
            body: commands,
          });
          console.log("Successfully registered commands locally.");
        }

        await setupDatabase(StateManager.connection);
        require("./addListeners");
        for (const guild of client.guilds.cache.values()) {
          const [rows] = await StateManager.connection.query(
            "SELECT cmdPrefix FROM Guilds WHERE guildId = ?",
            [guild.id]
          );
          if (!rows.length) {
            console.log("Guild not found, creating entry in db...");
            await StateManager.connection.query("INSERT INTO Guilds VALUES(?, ?, '+', '0')", [
              guild.id,
              guild.ownerId,
            ]);
          }
          StateManager.guildPrefixCache.set(guild.id, rows[0]?.cmdPrefix ?? "+");
          // catches up on members who joined or left while the bot was off
          await StateManager.recordGrowth(guild);
        }
        console.log(StateManager.guildPrefixCache);
      } catch (error) {
        if (error) console.error(error);
      }
    })();
  },
};
