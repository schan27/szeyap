const { SlashCommandBuilder } = require("@discordjs/builders");
const { MessageActionRow, MessageEmbed } = require("discord.js");

const api = require("../api/szeyapApi");
const buttons = require("../components/buttons");
const { codeRomanMap, romanLabels } = require("../config/config.json");
const { convertWords, countWords, isChinese, splitPhrase } = require("../convert/convert");
const collectButtons = require("../utils/collectButtons");
const { escapeMarkdown, formatRomanization, truncate } = require("../utils/format");
const StateManager = require("../utils/StateManager");

const MAX_WORDS = 20;
const MAX_WORD_LENGTH = 50;

const systemChoices = Object.entries(romanLabels).map(([type, label]) => [
  `${label} (${codeRomanMap[type]})`,
  type,
]);

// Finds the system that a name like "GPS" stands for. The old names GC and JW still work.
function findRomanType(name = "") {
  const upper = name.toUpperCase();
  return Object.keys(romanLabels).find((type) => type === upper || romanLabels[type] === upper);
}

// Reads the systems at the start of "gps heu55" or "wps to gps heu2"
function readSystems(input) {
  const [first, to, second] = input.split(/\s+/);
  const firstType = findRomanType(first);
  const secondType = to?.toLowerCase() === "to" ? findRomanType(second) : undefined;
  const skip = (count) => input.split(/\s+/).slice(count).join(" ");
  if (firstType && secondType) return { from: firstType, to: secondType, phrase: skip(3) };
  if (firstType) return { to: firstType, phrase: skip(1) };
  return { phrase: input };
}

function render(items, preferences) {
  const { romanType } = preferences;
  const write = (penyim) => formatRomanization(penyim[romanType], preferences);

  const converted = items
    .map(({ text, readings }) => (readings.length ? write(readings[0]) : escapeMarkdown(text)))
    .join(" ");
  const chinese = items.some(({ text }) => isChinese(text));
  const original = escapeMarkdown(items.map(({ text }) => text).join(" "));
  const embed = new MessageEmbed({
    title: `Convert to ${romanLabels[romanType]}`,
    description: chinese ? `${original}\n${converted}` : converted,
  });

  const seen = new Map(items.map((item) => [item.text, item])); // lists repeated words once
  const others = [...seen.values()]
    .filter(({ readings }) => readings.length > 1)
    .map(({ text, readings }) => `${text}: ${readings.slice(1).map(write).join(", ")}`);
  if (others.length) embed.addField("Other readings", truncate(others.join("\n"), 1024));

  const unknown = [...seen.values()].filter(({ readings }) => !readings.length);
  if (unknown.length) {
    embed.setFooter(`Couldn't convert: ${unknown.map(({ text }) => text).join(", ")}`);
  }
  return {
    embeds: [embed],
    components: [new MessageActionRow().addComponents(buttons.romanizations(romanType))],
  };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("convert")
    .setDescription("Converts Chinese characters or penyim to any romanization system")
    .addStringOption((option) =>
      option
        .setName("phrase")
        .setDescription("Chinese or penyim to convert (ex. 你好 or heu55)")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("to")
        .setDescription("The system to convert to. Uses your preference if left out")
        .addChoices(systemChoices)
    )
    .addStringOption((option) =>
      option
        .setName("from")
        .setDescription("The system your penyim is written in. Detected if left out")
        .addChoices(systemChoices)
    ),
  async execute(interaction) {
    const typed = readSystems((interaction.options.getString("phrase") ?? "").trim());
    const toType = interaction.options.getString("to") ?? typed.to;
    const fromType = interaction.options.getString("from") ?? typed.from;
    const words = splitPhrase(typed.phrase);

    if (words.length < 1) {
      await interaction.reply({ content: "Please provide a phrase to convert!", ephemeral: true });
      return;
    }
    if (countWords(words) > MAX_WORDS || words.some((word) => word.length > MAX_WORD_LENGTH)) {
      await interaction.reply({
        content: `Please convert at most ${MAX_WORDS} characters or syllables at a time, with spaces between syllables!`,
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();
    const preferences = StateManager.getPreferences(interaction.user.id);
    if (toType) preferences.romanType = toType;

    let items;
    try {
      items = await convertWords(words, fromType);
    } catch (err) {
      if (!(err instanceof api.ApiError)) throw err;
      console.error(err);
      await interaction.editReply({ content: err.message });
      return;
    }
    if (items.every(({ readings }) => !readings.length)) {
      await interaction.editReply({
        content: "Sorry, I couldn't find penyim for that. Try something like `你好` or `heu55`!",
      });
      return;
    }

    const sentMsg = await interaction.editReply(render(items, preferences));
    collectButtons(sentMsg, (i) =>
      i.update(render(items, { ...preferences, romanType: i.customId }))
    );
  },
  parse: (text) => ({ phrase: text }),
};
