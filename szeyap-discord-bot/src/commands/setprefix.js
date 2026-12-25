const { SlashCommandBuilder } = require("@discordjs/builders");
const StateManager = require("../utils/StateManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setprefix")
    .setDescription("Change the prefix!")
    .addStringOption((option) => {
      return option
        .setName("prefix")
        .setDescription("The new prefix for text commands")
        .setRequired(true);
    }),
  async execute(interaction) {
    if (!interaction.guildId) {
      await interaction.reply({ content: "Sorry, this command is only available in a server!" });
      return;
    }
    const newPrefix = interaction.options.getString("prefix");
    if (!newPrefix) {
      await interaction.reply({
        content: "Please provide a prefix. Use `/help` for details.",
        ephemeral: true,
      });
      return;
    }

    if (!interaction.memberPermissions.has("ADMINISTRATOR")) {
      await interaction.reply({
        content: "Sorry, you must be an admin to use this command!",
        ephemeral: true,
      });
      return;
    }
    if (newPrefix === "/") {
      await interaction.reply({ content: "Sorry, please use another prefix!" });
      return;
    }
    try {
      await StateManager.connection.query("UPDATE Guilds SET cmdPrefix = ? WHERE guildId = ?", [
        newPrefix,
        interaction.guildId,
      ]);
      StateManager.emit("prefixUpdate", interaction.guildId, newPrefix);
      await interaction.reply({ content: `Updated guild prefix to ${newPrefix}` });
    } catch (err) {
      console.log(err);
      await interaction.reply({ content: `Failed to update guild prefix to ${newPrefix}` });
    }
  },
  parse: (text) => ({ prefix: text.split(/\s+/)[0] }),
};
