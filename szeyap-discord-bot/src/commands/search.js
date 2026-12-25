const { SlashCommandBuilder } = require("@discordjs/builders");

const { ApiError } = require("../api/szeyapApi");
const { codeRomanMap, defaultRomanType } = require("../config/config.json");
const SearchView = require("../embeds/SearchView");
const { parseQuery, searchDictionary, MAX_PHRASE_LENGTH } = require("../search/search");
const StateManager = require("../utils/StateManager");
const { textToSlash, commandTypes } = require("../utils/textToSlash");

// Updates the message for one button press or menu choice
async function handleComponent(i, view, query) {
  if (i.customId === "switchDict") {
    const dictType = view.otherDictType;
    await i.deferUpdate();
    if (!view.hasResults(dictType)) {
      try {
        view.setResults(dictType, await searchDictionary(query, dictType));
      } catch (err) {
        if (!(err instanceof ApiError)) throw err;
        console.error(err);
        await i.followUp({ content: err.message, ephemeral: true });
        return;
      }
    }
    view.showDictionary(dictType);
    await i.editReply(view.render());
    return;
  }

  if (i.customId === "favRoman") {
    const romanType = i.values[0];
    StateManager.emit("romanizationUpdated", i.user.id, romanType);
    view.askForDefault = false;
    await i.update(view.render());
    await i.followUp({
      content: `Your default is set to ${codeRomanMap[romanType]}'s romanization.\nYou can change this using the command \`/change-romanization\``,
      ephemeral: true,
    });
    return;
  }

  if (i.customId === "feedback") {
    // TODO: update db with results
    view.feedbackGiven = true;
  } else if (i.customId in codeRomanMap) {
    view.setRomanType(i.customId);
  } else {
    view.navigate(i.customId);
  }
  await i.update(view.render());
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("search")
    .setDescription("Searches the dictionary for a word")
    .addStringOption((option) =>
      option
        .setName("phrase")
        .setDescription("English, Chinese or penyim (ex. heu55)")
        .setRequired(true)
    )
    .setDefaultPermission(true),
  async execute({ type, args, message }) {
    const interaction = type == commandTypes.TEXT ? textToSlash(message) : message;
    const phrase = (
      type == commandTypes.TEXT ? args[0] : interaction.options.getString("phrase")
    )?.trim();
    if (!phrase) {
      await interaction.reply({
        content: "Please provide a phrase or word to search!",
        ephemeral: true,
      });
      return;
    }
    if (phrase.length > MAX_PHRASE_LENGTH) {
      await interaction.reply({
        content: `Please keep your search under ${MAX_PHRASE_LENGTH} characters!`,
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    let query;
    let results;
    try {
      query = await parseQuery(phrase);
      if (!query) {
        await interaction.editReply({ content: "Please provide a phrase or word to search!" });
        return;
      }
      results = await searchDictionary(query, "SL");
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
      console.error(err);
      await interaction.editReply({ content: err.message });
      return;
    }

    const favRomanType = await StateManager.getFavRomanType(interaction.user.id);
    const view = new SearchView({
      phrase,
      romanType: favRomanType ?? defaultRomanType,
      askForDefault: favRomanType === null,
    });
    view.setResults("SL", results);

    const sentMsg = await interaction.editReply(view.render());
    const collector = sentMsg.createMessageComponentCollector({
      filter: (i) => i.customId !== "mic",
      time: 1800 * 1000,
    });
    collector.on("collect", (i) => handleComponent(i, view, query).catch(console.error));
  },
  parse(commandString) {
    return [commandString.trim()];
  },
};
