const { SlashCommandBuilder } = require("@discordjs/builders");
const { openPreferences } = require("../embeds/PreferencesView");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("preferences")
    .setDescription("Changes how penyim is written, including the romanization system and brackets"),
  execute: (interaction) =>
    openPreferences({ user: interaction.user, send: (msg) => interaction.reply(msg) }),
  parse: () => ({}),
};
