const { MessageActionRow, MessageEmbed } = require("discord.js");
const buttons = require("../components/buttons");
const config = require("../config/config.json");
const { RESULT_LIMIT } = require("../search/search");
const { escapeMarkdown, formatRomanization, truncate } = require("../utils/format");

const PAGE_SIZE = 5;
// Keeps five entries within the 6000 characters Discord allows in an embed
const MAX_DEFINITION_LENGTH = 900;

const toArray = (value) => (Array.isArray(value) ? value : [value]);

// Pairs up the characters and romanizations of an entry, e.g. "貓 miu55"
function entryName({ chinese, taishanese }, preferences) {
  const taishaneseWords = toArray(taishanese);
  const traditional = chinese.traditional ?? [];
  const simplified = chinese.simplified ?? [];
  const penyim = chinese.penyim ?? [];
  const count = Math.max(
    taishaneseWords.length,
    traditional.length,
    simplified.length,
    penyim.length
  );

  const names = [];
  for (let i = 0; i < count; i++) {
    const word = traditional[i] || taishaneseWords[i] || simplified[i];
    const romanization = penyim[i]?.[preferences.romanType];
    const name = [word, romanization && formatRomanization(romanization, preferences)]
      .filter(Boolean)
      .join(" ");
    if (name) names.push(name);
  }
  return names.join(" or\n") || "(no characters listed)";
}

// Everything needed to draw the reply to a search. Buttons change this state, then render() again.
class SearchView {
  // dictTypes: the dictionaries this search can show, e.g. ["SL", "GC"]
  // preferences: { romanType, hideBrackets }
  constructor({ phrase, preferences, dictTypes }) {
    this.phrase = phrase;
    this.preferences = preferences;
    this.dictTypes = dictTypes;
    this.dictType = dictTypes[0];
    this.dictionaries = {}; // SL/GC -> { results, page }
    this.highlighted = 0;
  }

  // undefined when only one dictionary is being searched
  get otherDictType() {
    return this.dictTypes.find((dictType) => dictType !== this.dictType);
  }

  // False if there is no other dictionary or it is already known to have no results
  get canSwitch() {
    const other = this.otherDictType;
    if (!other) return false;
    return !this.hasSearched(other) || this.dictionaries[other].results.length > 0;
  }

  hasSearched(dictType) {
    return dictType in this.dictionaries;
  }

  setResults(dictType, results) {
    this.dictionaries[dictType] = { results, page: 0 };
  }

  showDictionary(dictType) {
    this.dictType = dictType;
    this.highlighted = 0;
  }

  setPreferences(preferences) {
    this.preferences = preferences;
  }

  get pageCount() {
    return Math.ceil(this.dictionaries[this.dictType].results.length / PAGE_SIZE);
  }

  get pageResults() {
    const { results, page } = this.dictionaries[this.dictType];
    return results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  }

  // action: "next", "prev", "up" or "down"
  navigate(action) {
    if (!this.pageCount) return;
    const step = action === "next" || action === "down" ? 1 : -1;
    if (action === "next" || action === "prev") {
      const dictionary = this.dictionaries[this.dictType];
      dictionary.page = (dictionary.page + step + this.pageCount) % this.pageCount;
      this.highlighted = 0;
    } else {
      const count = this.pageResults.length;
      this.highlighted = (this.highlighted + step + count) % count;
    }
  }

  render() {
    return { embeds: [this._embed()], components: this._components() };
  }

  _embed() {
    if (!this.pageCount) {
      return new MessageEmbed({ title: "Not Found!", description: "sorry i looked everywhere" });
    }
    const { results, page } = this.dictionaries[this.dictType];
    const dictName = config.codeRomanMap[this.dictType];
    const capped = results.length >= RESULT_LIMIT ? ` (first ${RESULT_LIMIT} results)` : "";
    return new MessageEmbed()
      .setTitle(`Words Matching "${escapeMarkdown(this.phrase)}"`)
      .setColor(this.dictType === "SL" ? config.sl_color : config.gc_color)
      .setFooter(`${dictName}'s dictionary • Page ${page + 1} of ${this.pageCount}${capped}`)
      .addFields(
        this.pageResults.map((entry, index) => {
          const selected = index === this.highlighted;
          const english = truncate(
            entry.english || "(no definition)",
            MAX_DEFINITION_LENGTH
          ).replaceAll("```", "'''");
          return {
            name: truncate((selected ? "🠶 " : "") + entryName(entry, this.preferences), 256),
            value: selected ? `\`\`\`asciidoc\n= ${english} =\`\`\`` : `\`\`\`${english}\`\`\``,
            inline: false,
          };
        })
      );
  }

  _components() {
    const rows = [
      this.pageCount ? [buttons.prev, buttons.next, buttons.up, buttons.down] : [],
      [
        ...(this.canSwitch ? [buttons.switchDictionary(this.otherDictType)] : []),
        ...(this.pageCount ? [buttons.preferences] : []),
      ],
    ];
    return rows
      .filter((row) => row.length)
      .map((row) => new MessageActionRow().addComponents(row));
  }
}

module.exports = SearchView;
