const api = require("../api/szeyapApi");

const RESULT_LIMIT = 100;
const MAX_PHRASE_LENGTH = 100;

// A syllable carrying a tone number (heu55, həu55) or one of Gene Chin's tone marks (hēo).
const TONED_SYLLABLE = /^\p{L}\p{M}*[\p{L}\p{M}()]*[1-6]{1,3}$/u;
const TONE_MARK = /[\u0300\u0302\u0303\u0304\u0308\u0342]/;

function looksLikePenyim(phrase) {
  return phrase
    .normalize("NFD")
    .split(/\s+/)
    .every((word) => TONED_SYLLABLE.test(word) || TONE_MARK.test(word));
}

// Works out how the API should search for what the user typed. Returns null if there is
// nothing searchable in it.
async function parseQuery(input) {
  const phrase = input.trim();

  const chinese = phrase.match(/\p{Script=Han}+/u);
  if (chinese) return { phrase: chinese[0], language: "unk", penyim: false };

  if (phrase && looksLikePenyim(phrase)) {
    try {
      return { phrase, penyim: true, romanizations: await api.romanize(phrase) };
    } catch (err) {
      // Not penyim after all (e.g. "covid19"), so search for it as English.
      if (err.kind !== "rejected") throw err;
    }
  }

  // The API uses English input as a regular expression, so leave out special characters.
  const english = phrase
    .replace(/[^\p{L}\p{M}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return english ? { phrase: english, language: "en", penyim: false } : null;
}

async function searchDictionary({ romanizations, ...query }, dictType) {
  const translations = await api.translate({
    ...query,
    dictionary: `${dictType}_DICT`,
    limit: RESULT_LIMIT,
  });
  if (!romanizations) return translations;

  // The API ignores tones when searching by penyim, so list exact tone matches first.
  const isExact = ({ chinese }) =>
    (chinese.penyim ?? []).some((penyim) => penyim?.HSR === romanizations.HSR);
  return [
    ...translations.filter(isExact),
    ...translations.filter((translation) => !isExact(translation)),
  ];
}

module.exports = { parseQuery, searchDictionary, RESULT_LIMIT, MAX_PHRASE_LENGTH };
