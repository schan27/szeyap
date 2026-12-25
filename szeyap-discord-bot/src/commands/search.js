const { SlashCommandBuilder } = require("@discordjs/builders");
const runSearch = require("../search/runSearch");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("search")
    .setDescription("Searches Stephen Li's dictionary, then Gene Chin's")
    .addStringOption((option) =>
      option
        .setName("phrase")
        .setDescription("English, Chinese or penyim (ex. heu55)")
        .setRequired(true)
    ),
  execute: (interaction) => runSearch(interaction, ["SL", "GC"]),
  parse: (text) => ({ phrase: text }),
};
