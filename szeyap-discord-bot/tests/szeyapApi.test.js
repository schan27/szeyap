const assert = require("node:assert/strict");
const test = require("node:test");
const api = require("../src/api/szeyapApi");
const { mockApi, HEU55 } = require("./helpers");

test("translate sends the search and returns the translations", async (t) => {
  const requests = await mockApi(t, () => ({ translations: [{ english: "Cat" }] }));
  const result = await api.translate({
    phrase: "貓 & 狗",
    dictionary: "GC_DICT",
    language: "unk",
    limit: 5,
  });
  assert.deepEqual(result, [{ english: "Cat" }]);
  assert.equal(requests[0].pathname, "/api/translation");
  assert.deepEqual(Object.fromEntries(requests[0].searchParams), {
    phrase: "貓 & 狗",
    dictionary: "GC_DICT",
    language: "unk",
    penyim: "false",
    limit: "5",
  });
});

test("romanize returns every romanization", async (t) => {
  await mockApi(t, () => HEU55);
  assert.deepEqual(await api.romanize("heu55"), HEU55);
});

for (const [status, kind] of [
  [500, "rejected"],
  [400, "rejected"],
  [502, "unavailable"],
  [503, "unavailable"],
]) {
  test(`HTTP ${status} is reported as ${kind}`, async (t) => {
    await mockApi(t, () => ({ status, body: {} }));
    await assert.rejects(api.romanize("x"), { name: "ApiError", kind });
  });
}

test("an unreachable API is reported as unavailable", async () => {
  process.env.SZEYAP_API_URL = "http://127.0.0.1:1";
  await assert.rejects(api.romanize("x"), { name: "ApiError", kind: "unavailable" });
});
