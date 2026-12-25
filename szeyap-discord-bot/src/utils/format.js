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

module.exports = { escapeMarkdown, truncate, spaceSyllables };
