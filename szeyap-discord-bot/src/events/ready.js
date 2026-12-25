const { REST } = require("@discordjs/rest");
const { Routes } = require("discord-api-types/v9");
const config = require("../config/config.json");
const StateManager = require("../utils/StateManager");

async function registerCommands(clientId, commands) {
  const rest = new REST({ version: "9" }).setToken(process.env.TOKEN);
  const guildCommands = Routes.applicationGuildCommands(clientId, String(config.guildId));

  if (process.env.DEV_STAGE !== "production") {
    await rest.put(guildCommands, { body: commands });
    console.log("Successfully registered commands locally.");
    return;
  }
  await rest.put(Routes.applicationCommands(clientId), { body: commands });
  console.log("Successfully registered commands globally.");
  // Commands left over from testing would show up twice. This fails if the bot isn't in the
  // test server, in which case there is nothing to remove.
  await rest.put(guildCommands, { body: [] }).catch(() => {});
}

module.exports = {
  name: "ready",
  once: true,
  async execute(client, commands) {
    console.log("Sze Yap bot is online");
    console.log("Commands:", commands.map(({ name }) => name).join(", "));

    // The commands from last time still work if this fails
    await registerCommands(client.user.id, commands).catch(console.error);

    require("./addListeners");
    for (const guild of client.guilds.cache.values()) {
      StateManager.guildPrefixCache.set(guild.id, StateManager.addGuild(guild));
      // catches up on members who joined or left while the bot was off
      StateManager.recordGrowth(guild);
    }
    console.log(StateManager.guildPrefixCache);
  },
};
