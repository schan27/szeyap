const assert = require("node:assert/strict");
const test = require("node:test");
const { parseQuery, searchDictionary } = require("../src/search/search");
const { mockApi, slEntry, HEU55, HEU22 } = require("./helpers");

test("parseQuery tells Chinese, English and penyim apart", async (t) => {
  await mockApi(t, () => HEU55);
  assert.deepEqual(await parseQuery(" 你好! "), { phrase: "你好", language: "unk", penyim: false });
  assert.deepEqual(await parseQuery("to eat"), { phrase: "to eat", language: "en", penyim: false });
  for (const phrase of ["heu55", "həu55", "hēo", "nei33 hau55"]) {
    assert.equal((await parseQuery(phrase)).penyim, true, phrase);
  }
});

test("penyim the API can't read is searched as English", async (t) => {
  await mockApi(t, () => ({ status: 500, body: {} }));
  assert.deepEqual(await parseQuery("covid19"), {
    phrase: "covid19",
    language: "en",
    penyim: false,
  });
});

test("special characters are removed from English", async () => {
  assert.equal((await parseQuery("a( cat.*")).phrase, "a cat");
  assert.equal(await parseQuery("?!"), null);
});

test("exact tone matches come first when searching by penyim", async (t) => {
  const requests = await mockApi(t, () => ({
    translations: [slEntry("Head", "头", HEU22), slEntry("Mouth", "口", HEU55)],
  }));
  const query = { phrase: "heu55", penyim: true, romanizations: HEU55 };
  const results = await searchDictionary(query, "SL");
  assert.deepEqual(
    results.map(({ english }) => english),
    ["Mouth", "Head"]
  );
  assert.equal(requests[0].searchParams.get("dictionary"), "SL_DICT");
  assert.equal(requests[0].searchParams.get("penyim"), "true");
  assert.equal(requests[0].searchParams.has("romanizations"), false);
});
