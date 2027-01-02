const assert = require("node:assert/strict");
const test = require("node:test");
const { rewritePenyim } = require("../src/convert/rewrite");

test("penyim is rewritten so that the API reads it correctly", () => {
  for (const [word, fromType, expected] of [
    ["heu55", undefined, "heu55"],
    ["hoi-san", undefined, "hoi-san"],
    ["heu-", undefined, "heu55"],
    ["n(e)i‘hau-", undefined, "n(e)i33hau55"],
    ["heu*-", "DJ", "heu225"],
    ["xa-", "DJ", "sa55"],
    ["zab-", "DJ", "jab55"],
    ["qi-", "DJ", "ci55"],
    ["heu32", undefined, "heu32"],
    ["heu32", "JW", "heu325"],
    ["dēm", undefined, "diām"],
    ["jẽp/", "GC", "dziãp/"],
    ["dēim", "GC", "dēim"],
    ["lh(e)i33", undefined, "ɬi33"],
    ["lhiu33", undefined, "lhiu33"],
  ]) {
    assert.equal(rewritePenyim(word, fromType), expected.normalize("NFC"), word);
  }
});
