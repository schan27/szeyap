const api = require("../api/szeyapApi");
const { rewritePenyim } = require("./rewrite");

const DICTIONARIES = ["SL_DICT", "GC_DICT"];
const RESULT_LIMIT = 500;
const MAX_READINGS = 4;
// Readings found inside longer words include mistakes, so leave out the ones that are rare
const MIN_SHARE = 0.15;

const toArray = (value) => (Array.isArray(value) ? value : [value]);

// Lists each way an entry is written with the penyim that goes with it
function spellings({ chinese, taishanese, source }) {
  const words = toArray(taishanese);
  return (chinese.penyim ?? []).flatMap((penyim, i) => {
    if (!penyim?.HSR) return [];
    const simplified = chinese.simplified?.[i];
    const forms = [words[i]];
    // Stephen Li's other forms are Mandarin, which is often a different word
    if (source !== "Stephen Li" || simplified === words[i]) {
      forms.push(simplified, chinese.traditional?.[i]);
    }
    return [...new Set(forms.filter(Boolean))].map((form) => ({ form: [...form], penyim }));
  });
}

// Resolves to the penyim of each way to say a word, most common first
async function findReadings(word) {
  const results = await Promise.all(
    DICTIONARIES.map((dictionary) =>
      api.translate({ phrase: word, dictionary, language: "tisa", limit: RESULT_LIMIT })
    )
  );
  const exact = new Map(); // HSR -> penyim
  const counts = new Map(); // HSR -> number of times that a character is read this way
  for (const { form, penyim } of results.flat().flatMap(spellings)) {
    if (form.join("") === word && !exact.has(penyim.HSR)) exact.set(penyim.HSR, penyim);

    const syllables = penyim.HSR.match(/[^0-9]+[0-9]+/g) ?? [];
    if (syllables.length !== form.length) continue;
    form.forEach((character, i) => {
      if (character === word) counts.set(syllables[i], (counts.get(syllables[i]) ?? 0) + 1);
    });
  }

  const byCount = (a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0);
  if (exact.size) {
    return [...exact.keys()]
      .sort(byCount)
      .slice(0, MAX_READINGS)
      .map((hsr) => exact.get(hsr));
  }
  // Many characters can only be found inside longer words, e.g. 食 in 食物
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  const common = [...counts.keys()]
    .filter((hsr) => counts.get(hsr) / total >= MIN_SHARE)
    .sort(byCount)
    .slice(0, MAX_READINGS);
  return Promise.all(common.map((hsr) => api.romanize(rewritePenyim(hsr))));
}

module.exports = { findReadings };
