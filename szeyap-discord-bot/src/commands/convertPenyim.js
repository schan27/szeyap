const { SlashCommandBuilder } = require("@discordjs/builders");
const { MessageActionRow, MessageEmbed } = require("discord.js");

const api = require("../api/szeyapApi");
const buttons = require("../components/buttons");
const { codeRomanMap, defaultRomanType } = require("../config/config.json");
const { escapeMarkdown, spaceSyllables } = require("../utils/format");
const { textToSlash, commandTypes } = require("../utils/textToSlash");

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
    .setName("penyim")
    .setDescription("Converts penyim between romanization systems")
    .addStringOption((option) =>
      option
        .setName("phrase")
        .setDescription("Penyim to convert, optionally starting with HSR, SL, GC, DJ or JW")
        .setRequired(true)
    )
    .setDefaultPermission(true),
  async execute({ type, args, message }) {
    const interaction = type == commandTypes.TEXT ? textToSlash(message) : message;
    const input =
      type == commandTypes.TEXT ? args.join(" ") : interaction.options.getString("phrase");
    let words = input.split(/\s+/).filter(Boolean);

    // check if they provided a type to convert to
    let romanType = defaultRomanType;
    if (words[0]?.toUpperCase() in codeRomanMap) {
      romanType = words[0].toUpperCase();
      words = words.slice(1);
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
    const collector = sentMsg.createMessageComponentCollector({
      componentType: "BUTTON",
      time: 1800 * 1000,
    });
    collector.on("collect", (i) =>
      i.update(render(words, conversions, i.customId)).catch(console.error)
    );
  },
  parse(commandString) {
    return commandString.trim().split(" ");
  },
};
