// Escapes Discord markdown. Deng Jun's romanization marks tones with * and `.
function escapeMarkdown(text) {
  return text.replace(/[\\*_`~|]/g, "\\$&");
}

function truncate(text, max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

// The API joins syllables together (miu55vong22). Every system but Gene Chin's ends each
// syllable with its tone, so those can be split up again.
function spaceSyllables(romanization, type) {
  if (type === "GC") return romanization;
  return romanization.replace(/([0-9]+|[-‘’*`〉]+)(?=\p{L})/gu, "$1 ");
}

// Some syllables have an optional letter in brackets, e.g. n(e)i33
function removeBrackets(romanization) {
  return romanization.replace(/[()]/g, "");
}

// Makes a romanization from the API ready to show in a message
function formatRomanization(romanization, { romanType, hideBrackets }) {
  const spaced = spaceSyllables(romanization, romanType);
  return escapeMarkdown(hideBrackets ? removeBrackets(spaced) : spaced);
}

module.exports = { escapeMarkdown, truncate, formatRomanization };
