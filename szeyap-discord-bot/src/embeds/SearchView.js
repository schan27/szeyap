const { MessageActionRow, MessageEmbed } = require("discord.js");
const buttons = require("../components/buttons");
const config = require("../config/config.json");
const { RESULT_LIMIT } = require("../search/search");
const { escapeMarkdown, spaceSyllables, truncate } = require("../utils/format");

const PAGE_SIZE = 5;
// Keeps five entries within the 6000 characters Discord allows in an embed
const MAX_DEFINITION_LENGTH = 900;

const toArray = (value) => (Array.isArray(value) ? value : [value]);

// Pairs up the characters and romanizations of an entry, e.g. "貓 miu55"
function entryName({ chinese, taishanese }, romanType) {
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
    const romanization = penyim[i]?.[romanType];
    const name = [word, romanization && escapeMarkdown(spaceSyllables(romanization, romanType))]
      .filter(Boolean)
      .join(" ");
    if (name) names.push(name);
  }
  return names.join(" or\n") || "(no characters listed)";
}

// Everything needed to draw the reply to /search. Buttons change this state, then render() again.
class SearchView {
  constructor({ phrase, romanType, askForDefault }) {
    this.phrase = phrase;
    this.romanType = romanType;
    this.askForDefault = askForDefault;
    this.feedbackGiven = false;
    this.dictType = "SL";
    this.dictionaries = {}; // SL/GC -> { results, page }
    this.highlighted = 0;
  }

  get otherDictType() {
    return this.dictType === "SL" ? "GC" : "SL";
  }

  hasResults(dictType) {
    return dictType in this.dictionaries;
  }

  setResults(dictType, results) {
    this.dictionaries[dictType] = { results, page: 0 };
  }

  showDictionary(dictType) {
    this.dictType = dictType;
    this.highlighted = 0;
  }

  setRomanType(romanType) {
    this.romanType = romanType;
    this.highlighted = 0;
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
    const capped = results.length >= RESULT_LIMIT ? ` (first ${RESULT_LIMIT} results)` : "";
    return new MessageEmbed()
      .setTitle(`Words Matching "${escapeMarkdown(this.phrase)}"`)
      .setColor(this.dictType === "SL" ? config.sl_color : config.gc_color)
      .setFooter(`Page ${page + 1} of ${this.pageCount}${capped}`)
      .addFields(
        this.pageResults.map((entry, index) => {
          const selected = index === this.highlighted;
          const english = truncate(
            entry.english || "(no definition)",
            MAX_DEFINITION_LENGTH
          ).replaceAll("```", "'''");
          return {
            name: truncate((selected ? "🠶 " : "") + entryName(entry, this.romanType), 256),
            value: selected ? `\`\`\`asciidoc\n= ${english} =\`\`\`` : `\`\`\`${english}\`\`\``,
            inline: false,
          };
        })
      );
  }

  _components() {
    const rows = [
      [
        ...(this.pageCount ? [buttons.prev, buttons.next, buttons.up, buttons.down] : []),
        buttons.mic,
      ],
      [buttons.switchDictionary(this.dictType)],
      [buttons.relevanceDropdown(this.feedbackGiven)],
      buttons.romanizations(this.romanType),
      ...(this.askForDefault ? [[buttons.favRomanDropdown]] : []),
    ];
    return rows.map((row) => new MessageActionRow().addComponents(row));
  }
}

module.exports = SearchView;
