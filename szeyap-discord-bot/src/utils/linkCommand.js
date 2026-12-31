const { SlashCommandBuilder } = require("@discordjs/builders");
const { links } = require("../config/config.json");

// Creates a command that posts one of the links in config.json
module.exports = function linkCommand(name, description, linkName) {
  return {
    data: new SlashCommandBuilder().setName(name).setDescription(description),
    execute: (interaction) => interaction.reply({ content: links[linkName] }),
    parse: () => ({}),
  };
};
