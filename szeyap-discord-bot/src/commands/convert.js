const { SlashCommandBuilder } = require("@discordjs/builders");
const { MessageActionRow, MessageEmbed } = require("discord.js");

const api = require("../api/szeyapApi");
const buttons = require("../components/buttons");
const { codeRomanMap } = require("../config/config.json");
const collectButtons = require("../utils/collectButtons");
const { escapeMarkdown, spaceSyllables } = require("../utils/format");
const StateManager = require("../utils/StateManager");

const MAX_WORDS = 20;
const MAX_WORD_LENGTH = 50;

// Converts each word on its own because the API joins syllables without spaces. Words the API
// can't read come back as null.
function convertWords(words) {
  return Promise.all(
    words.map((word) =>
      api.romanize(word).catch((err) => {
        if (err.kind === "rejected") return null;
        throw err;
      })
    )
  );
}

function render(words, conversions, romanType) {
  const description = words
    .map((word, i) => {
      const converted = conversions[i]?.[romanType];
      return escapeMarkdown(converted ? spaceSyllables(converted, romanType) : word);
    })
    .join(" ");
  return {
    embeds: [new MessageEmbed({ title: `Convert to ${romanType}`, description })],
    components: [new MessageActionRow().addComponents(buttons.romanizations(romanType))],
  };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("convert")
    .setDescription("Converts penyim between romanization systems")
    .addStringOption((option) =>
      option
        .setName("phrase")
        .setDescription("Penyim to convert, optionally starting with HSR, SL, GC, DJ or JW")
        .setRequired(true)
    ),
  async execute(interaction) {
    const input = interaction.options.getString("phrase") ?? "";
    let words = input.split(/\s+/).filter(Boolean);

    // check if they provided a type to convert to
    let romanType = words[0]?.toUpperCase();
    if (romanType in codeRomanMap) {
      words = words.slice(1);
    } else {
      romanType = null;
    }

    if (words.length < 1) {
      await interaction.reply({ content: "Please provide a phrase to convert!", ephemeral: true });
      return;
    }
    if (words.length > MAX_WORDS || words.some((word) => word.length > MAX_WORD_LENGTH)) {
      await interaction.reply({
        content: `Please convert at most ${MAX_WORDS} syllables at a time, with spaces between them!`,
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();
    romanType ??= await StateManager.getFavRomanType(interaction.user.id);

    let conversions;
    try {
      conversions = await convertWords(words);
    } catch (err) {
      if (!(err instanceof api.ApiError)) throw err;
      console.error(err);
      await interaction.editReply({ content: err.message });
      return;
    }
    if (conversions.every((conversion) => conversion === null)) {
      await interaction.editReply({
        content: "Sorry, I couldn't read that as penyim. Try something like `heu55`!",
      });
      return;
    }

    const sentMsg = await interaction.editReply(render(words, conversions, romanType));
    collectButtons(sentMsg, (i) => i.update(render(words, conversions, i.customId)));
  },
  parse: (text) => ({ phrase: text }),
};
