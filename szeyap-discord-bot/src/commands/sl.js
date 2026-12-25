const { SlashCommandBuilder } = require("@discordjs/builders");
const runSearch = require("../search/runSearch");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sl")
    .setDescription("Searches Stephen Li's dictionary")
    .addStringOption((option) =>
      option
        .setName("phrase")
        .setDescription("English, Chinese or penyim (ex. heu55)")
        .setRequired(true)
    ),
  execute: (interaction) => runSearch(interaction, ["SL"]),
  parse: (text) => ({ phrase: text }),
};
