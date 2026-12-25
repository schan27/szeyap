const StateManager = require("../utils/StateManager");
const runCommand = require("../utils/runCommand");

module.exports = {
  name: "interactionCreate",
  async execute(interaction) {
    if (!interaction.isCommand()) return;

    const command = StateManager.commands.get(interaction.commandName);

    if (!command) {
      await interaction.reply({
        content:
          "Sorry, that is not a valid command. You can find a list of commands by using `/help`",
        ephemeral: true,
      });
      return;
    }

    // DM channels aren't loaded until they're needed, and buttons can't be listened to without one
    if (!interaction.channel) {
      await interaction.client.channels.fetch(interaction.channelId).catch(console.error);
    }
    await runCommand(command, interaction);
  },
};
