const api = require("../api/szeyapApi");
const { findReadings } = require("./chinese");
const { rewritePenyim } = require("./rewrite");

const isChinese = (text) => /^\p{Script=Han}/u.test(text);

// Splits "我 heu55, 口" into words of penyim and runs of Chinese characters
function splitPhrase(phrase) {
  return (phrase.match(/\p{Script=Han}+|[^\s\p{Script=Han}]+/gu) ?? [])
    .map((word) => word.replace(/^[,.?!;:"，。？！；：、「」]+|[,.?!;:"，。？！；：、「」]+$/gu, ""))
    .filter(Boolean);
}

// Counts each character because each one may have to be looked up
function countWords(words) {
  return words.reduce((sum, word) => sum + (isChinese(word) ? [...word].length : 1), 0);
}

// Resolves to one { text, readings } for a word, or for each character of a word that isn't in
// the dictionaries. `readings` is empty if there is no penyim for it.
async function convertChinese(word) {
  const readings = await findReadings(word);
  const characters = [...word];
  if (readings.length || characters.length === 1) return [{ text: word, readings }];
  return (await Promise.all(characters.map(convertChinese))).flat();
}

async function convertPenyim(word, fromType) {
  try {
    const penyim = await api.romanize(rewritePenyim(word, fromType));
    // These are empty when the word has a syllable that doesn't exist
    return [{ text: word, readings: penyim.HSR ? [penyim] : [] }];
  } catch (err) {
    if (err.kind !== "rejected") throw err;
    return [{ text: word, readings: [] }];
  }
}

// fromType: the system that penyim in the phrase is written in, or undefined to detect it
async function convertWords(words, fromType) {
  const results = await Promise.all(
    words.map((word) => (isChinese(word) ? convertChinese(word) : convertPenyim(word, fromType)))
  );
  return results.flat();
}

module.exports = { splitPhrase, countWords, convertWords, isChinese };
