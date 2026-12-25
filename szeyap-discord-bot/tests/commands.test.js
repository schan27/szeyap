const assert = require("node:assert/strict");
const test = require("node:test");
const StateManager = require("../src/utils/StateManager");
const search = require("../src/commands/search");
const penyim = require("../src/commands/convertPenyim");
const setprefix = require("../src/commands/setprefix");
const { commandTypes } = require("../src/utils/textToSlash");
const { mockApi, fakeInteraction, slEntry, HEU55 } = require("./helpers");

const run = (command, interaction) =>
  command.execute({ type: commandTypes.SLASH, args: [], message: interaction });
const last = (interaction) => interaction.calls.at(-1)[1];

// Stands in for MySQL and records queries
function mockDatabase(t, rows = []) {
  const queries = [];
  const original = StateManager.connection;
  StateManager.connection = {
    query: async (sql, values) => {
      queries.push([sql, values]);
      return [rows];
    },
  };
  StateManager.userFavRomanCache.clear();
  t.after(() => (StateManager.connection = original));
  return queries;
}

test("/search replies, switches romanization without a request and switches dictionary", async (t) => {
  mockDatabase(t, [{ favRomanType: "SL" }]);
  const requests = await mockApi(t, () => ({ translations: [slEntry("Mouth", "口", HEU55)] }));
  const interaction = fakeInteraction({ phrase: "mouth" });
  await run(search, interaction);
  assert.deepEqual(
    interaction.calls.map(([name]) => name),
    ["deferReply", "editReply"]
  );
  assert.equal(last(interaction).embeds[0].fields[0].name, "🠶 口 həu55");

  const [[, updated]] = await interaction.press("JW");
  assert.equal(updated.embeds[0].fields[0].name, "🠶 口 heu2");
  assert.equal(requests.length, 1);

  const switched = await interaction.press("switchDict");
  assert.deepEqual(
    switched.map(([name]) => name),
    ["deferUpdate", "editReply"]
  );
  assert.equal(requests[1].searchParams.get("dictionary"), "GC_DICT");
  await interaction.press("switchDict");
  await interaction.press("switchDict");
  assert.equal(requests.length, 2, "both dictionaries are remembered");
});

test("/search offers to save a default to new users", async (t) => {
  const queries = mockDatabase(t);
  await mockApi(t, () => ({ translations: [] }));
  const interaction = fakeInteraction({ phrase: "mouth" });
  await run(search, interaction);
  assert.equal(last(interaction).components.length, 5);
  assert.deepEqual(
    queries.map(([, values]) => values),
    [["42"], ["42"]]
  );
  const [[, updated], [name]] = await interaction.press("favRoman", ["GC"]);
  assert.equal(updated.components.length, 4);
  assert.equal(name, "followUp");
});

test("/search still works when the database is down", async (t) => {
  mockDatabase(t);
  StateManager.connection.query = async () => {
    throw new Error("database is down");
  };
  await mockApi(t, () => ({ translations: [slEntry("Mouth", "口", HEU55)] }));
  const interaction = fakeInteraction({ phrase: "mouth" });
  await run(search, interaction);
  assert.equal(last(interaction).embeds[0].fields[0].name, "🠶 口 heu55");
  assert.equal(last(interaction).components.length, 4);
});

test("API failures get a friendly message", async (t) => {
  mockDatabase(t);
  process.env.SZEYAP_API_URL = "http://127.0.0.1:1";
  for (const [command, phrase] of [
    [search, "mouth"],
    [penyim, "heu55"],
  ]) {
    const interaction = fakeInteraction({ phrase });
    await run(command, interaction);
    assert.match(last(interaction).content, /can't reach the dictionary/);
  }
});

test("a failed dictionary switch keeps the current results", async (t) => {
  mockDatabase(t);
  let down = false;
  await mockApi(t, () =>
    down ? { status: 503, body: {} } : { translations: [slEntry("Mouth", "口", HEU55)] }
  );
  const interaction = fakeInteraction({ phrase: "mouth" });
  await run(search, interaction);
  down = true;
  const pressed = await interaction.press("switchDict");
  assert.deepEqual(
    pressed.map(([name]) => name),
    ["deferUpdate", "followUp"]
  );
  const [[, updated]] = await interaction.press("HSR");
  assert.match(updated.components[1].components[0].label, /Gene Chin/);
});

test("/penyim converts word by word and keeps words it can't read", async (t) => {
  const requests = await mockApi(t, (url) =>
    url.searchParams.get("phrase") === "heu55" ? HEU55 : { status: 500, body: {} }
  );
  const interaction = fakeInteraction({ phrase: "sl heu55 xyz heu55" });
  await run(penyim, interaction);
  assert.equal(last(interaction).embeds[0].title, "Convert to SL");
  assert.equal(last(interaction).embeds[0].description, "həu55 xyz həu55");
  const count = requests.length;
  const [[, updated]] = await interaction.press("GC");
  assert.equal(updated.embeds[0].description, "hēo xyz hēo");
  assert.equal(requests.length, count);
});

test("/penyim explains when nothing could be read", async (t) => {
  await mockApi(t, () => ({ status: 500, body: {} }));
  const interaction = fakeInteraction({ phrase: "可以" });
  await run(penyim, interaction);
  assert.match(last(interaction).content, /couldn't read that as penyim/);
});

test("/setprefix never puts the prefix into the SQL", async (t) => {
  const queries = mockDatabase(t);
  const prefix = "'; DROP TABLE Guilds; --";
  await run(setprefix, fakeInteraction({ prefix }));
  assert.deepEqual(queries, [["UPDATE Guilds SET cmdPrefix = ? WHERE guildId = ?", [prefix, "7"]]]);
});
