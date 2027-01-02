const { ApiError } = require("../api/szeyapApi");
const SearchView = require("../embeds/SearchView");
const { openPreferences } = require("../embeds/PreferencesView");
const collectButtons = require("../utils/collectButtons");
const StateManager = require("../utils/StateManager");
const { parseQuery, searchDictionary, MAX_PHRASE_LENGTH } = require("./search");

async function switchDictionary(i, view, query) {
  const dictType = view.otherDictType;
  await i.deferUpdate();
  if (!view.hasSearched(dictType)) {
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
}

// Opens the menu under the search results, then redraws the results with the new choice
async function changePreferences(i, view, ownerId) {
  await i.deferUpdate();
  await openPreferences({
    user: i.user,
    send: (msg) => i.followUp(msg),
    onSave: async (preferences) => {
      // someone else's preferences shouldn't change this user's results
      if (i.user.id !== ownerId) return;
      view.setPreferences(preferences);
      await i.editReply(view.render());
    },
  });
}

// Used by /search, /sl and /gc. Shows the first dictionary in dictTypes that has results.
module.exports = async function runSearch(interaction, dictTypes) {
  const phrase = interaction.options.getString("phrase")?.trim();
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

  const preferences = StateManager.getPreferences(interaction.user.id);
  const view = new SearchView({ phrase, preferences, dictTypes });
  let query;
  try {
    query = await parseQuery(phrase);
    if (!query) {
      await interaction.editReply({ content: "Please provide a phrase or word to search!" });
      return;
    }
    for (const dictType of dictTypes) {
      view.setResults(dictType, await searchDictionary(query, dictType));
      view.showDictionary(dictType);
      if (view.pageCount) break;
    }
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    console.error(err);
    await interaction.editReply({ content: err.message });
    return;
  }

  const sentMsg = await interaction.editReply(view.render());
  collectButtons(sentMsg, async (i) => {
    if (i.customId === "switchDict") {
      await switchDictionary(i, view, query);
    } else if (i.customId === "preferences") {
      await changePreferences(i, view, interaction.user.id);
    } else {
      view.navigate(i.customId);
      await i.update(view.render());
    }
  });
};
