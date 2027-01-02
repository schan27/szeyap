// The API reads tone numbers from every system, but it misreads some of the ways that Deng Jun,
// Gene Chin and Jade Wu write penyim. This rewrites those with HSR's tone numbers first.

// Deng Jun's tone marks. The ones with two characters have to come first.
const DJ_TONES = {
  "‘-": "335",
  "*-": "225",
  "`-": "325",
  "〉-": "215",
  "-*": "552",
  "-’": "553",
  "`‘": "323",
  "-": "55",
  "‘": "33",
  "*": "22",
  "`": "32",
  "〉": "21",
};
const DJ_TONE = /‘-|\*-|`-|〉-|-\*|-’|`‘|[-‘*`〉]/g;

// Jade Wu's tone numbers. Some of them mean another tone in HSR, e.g. 32 and 21.
const JW_TONES = {
  2: "55",
  1: "33",
  4: "22",
  3: "32",
  5: "21",
  12: "335",
  42: "225",
  32: "325",
  52: "215",
  24: "552",
  21: "553",
  35: "321",
  25: "521",
  31: "323",
};

const GC_INITIALS = { ch: "ts", j: "dz", x: "lh" };
const TONE_MARK = /[\u0300\u0302\u0303\u0304\u0308]/; // only Gene Chin uses these

// Some spellings mean a different syllable in HSR, which is what the API would read them as
function respell(word, fromType) {
  if (fromType === "GC") {
    // jēm -> dziām, but not jēim
    return word
      .normalize("NFD")
      .replace(/(ch|j|x)?e(\p{M}?)([mp])(?![a-z])/gu, (_, initial, tone, final) => {
        return `${GC_INITIALS[initial] ?? ""}ia${tone}${final}`;
      })
      .normalize("NFC");
  }
  if (fromType === "DJ") {
    return word.replace(/[xqz]/g, (initial) => ({ x: "s", q: "c", z: "j" })[initial]);
  }
  return word;
}

// fromType: the system the word is written in, or undefined if it isn't known
function rewritePenyim(word, fromType) {
  let result = word.normalize("NFC").toLowerCase();
  // A dash between syllables isn't a tone, but one at the end is (hoi-san, heu-)
  if (!fromType && /^[^0-9]*[-‘*`〉’]$/.test(result)) fromType = "DJ";
  if (!fromType && TONE_MARK.test(result.normalize("NFD"))) fromType = "GC";

  result = respell(result, fromType);
  if (fromType === "DJ") {
    result = result.replace(DJ_TONE, (mark) => DJ_TONES[mark]);
  } else if (fromType === "JW") {
    result = result.replace(/[1-6]+/g, (tone) => JW_TONES[tone] ?? tone);
  }
  // The API only recognizes this syllable (e.g. 四) with Stephen Li's spelling
  return result.replace(/(?:lh|hl)(?:\(e\)|e)?i(?![a-z])/g, "ɬi");
}

module.exports = { rewritePenyim };
