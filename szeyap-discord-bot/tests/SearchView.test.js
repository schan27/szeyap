const assert = require("node:assert/strict");
const test = require("node:test");
const SearchView = require("../src/embeds/SearchView");
const { slEntry, HEU55 } = require("./helpers");

function viewOf(results, options) {
  const view = new SearchView({
    phrase: "test",
    preferences: { romanType: "HSR", hideBrackets: false },
    dictTypes: ["SL", "GC"],
    ...options,
  });
  view.setResults("SL", results);
  return view;
}
const buttonIds = (view) =>
  view.render().components.map((row) => row.components.map(({ customId }) => customId));
const fields = (view) => view.render().embeds[0].fields;
const entries = (count) =>
  Array.from({ length: count }, (_, i) => slEntry(`word ${i}`, "口", HEU55));

test("shows the word, romanization and definition", () => {
  const [field] = fields(viewOf([slEntry("Mouth", "口", HEU55)]));
  assert.equal(field.name, "🠶 口 heu55");
  assert.equal(field.value, "```asciidoc\n= Mouth =```");
});

test("handles Gene Chin entries with string, null and missing values", () => {
  const view = viewOf([
    {
      english: "cat",
      chinese: { simplified: ["猫"], traditional: ["貓"], penyim: [HEU55] },
      taishanese: "猫",
    },
    {
      english: "hi",
      chinese: { simplified: ["你好"], traditional: [null], penyim: [null] },
      taishanese: ["你好"],
    },
    { english: "?", chinese: { simplified: [], traditional: [], penyim: [] }, taishanese: "" },
    {
      english: "two forms",
      chinese: { simplified: ["甲", "乙"], traditional: ["甲", "乙"], penyim: [HEU55] },
      taishanese: ["甲", "乙"],
    },
  ]);
  assert.deepEqual(
    fields(view).map(({ name }) => name),
    ["🠶 貓 heu55", "你好", "(no characters listed)", "甲 heu55 or\n乙"]
  );
});

test("switching romanization separates syllables and escapes markdown", () => {
  const penyim = { HSR: "miu55vong22", GC: "mīuvõng", DJ: "miu-vong*" };
  const view = viewOf([slEntry("Elvis", "猫王", penyim)]);
  assert.equal(fields(view)[0].name, "🠶 猫王 miu55 vong22");
  view.setPreferences({ romanType: "DJ" });
  assert.equal(fields(view)[0].name, "🠶 猫王 miu- vong\\*");
  view.setPreferences({ romanType: "GC" });
  assert.equal(fields(view)[0].name, "🠶 猫王 mīuvõng");
});

test("brackets can be removed", () => {
  const view = viewOf([slEntry("You", "你", { HSR: "n(e)i33" })]);
  assert.equal(fields(view)[0].name, "🠶 你 n(e)i33");
  view.setPreferences({ romanType: "HSR", hideBrackets: true });
  assert.equal(fields(view)[0].name, "🠶 你 nei33");
});

test("pages and selection wrap around", () => {
  const view = viewOf(entries(7));
  view.navigate("prev");
  assert.equal(view.render().embeds[0].footer.text, "Stephen Li's dictionary • Page 2 of 2");
  assert.equal(fields(view).length, 2);
  view.navigate("up");
  assert.match(fields(view)[1].name, /^🠶/);
  view.navigate("down");
  assert.match(fields(view)[0].name, /^🠶/);
  view.navigate("next");
  assert.equal(view.render().embeds[0].footer.text, "Stephen Li's dictionary • Page 1 of 2");
});

test("shows the dictionary used and only offers to switch when there is another one", () => {
  const both = viewOf(entries(1));
  assert.match(both.render().embeds[0].footer.text, /^Stephen Li's dictionary/);
  assert.deepEqual(buttonIds(both)[1], ["switchDict", "preferences"]);
  assert.deepEqual(buttonIds(viewOf(entries(1), { dictTypes: ["SL"] }))[1], ["preferences"]);
});

test("each dictionary keeps its own page", () => {
  const view = viewOf(entries(7));
  view.navigate("next");
  view.setResults("GC", entries(1));
  view.showDictionary("GC");
  assert.equal(view.render().embeds[0].footer.text, "Gene Chin's dictionary • Page 1 of 1");
  view.showDictionary("SL");
  assert.equal(view.render().embeds[0].footer.text, "Stephen Li's dictionary • Page 2 of 2");
});

test("no results hides navigation", () => {
  const view = viewOf([]);
  view.navigate("next");
  assert.equal(view.render().embeds[0].title, "Not Found!");
  assert.deepEqual(buttonIds(view), [["switchDict"]]);
  view.setResults("GC", []);
  assert.deepEqual(buttonIds(view), [], "there is nothing to switch to");
});

test("stays within Discord's limits", () => {
  const long = slEntry("x".repeat(2000), "口".repeat(300), HEU55);
  const { embeds, components } = viewOf(Array(100).fill(long)).render();
  assert.equal(components.length, 2);
  assert.match(embeds[0].footer.text, /first 100 results/);
  for (const { name, value } of embeds[0].fields) {
    assert.ok(name.length <= 256 && value.length <= 1024);
  }
  assert.ok(embeds[0].length <= 6000, `embed is ${embeds[0].length} characters`);
});
