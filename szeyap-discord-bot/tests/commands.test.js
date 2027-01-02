const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { mockApi, resetDatabase, fakeInteraction, slEntry, HEU55 } = require("./helpers");
const StateManager = require("../src/utils/StateManager");
const joinEvent = require("../src/events/guildMemberAdd");
const leaveEvent = require("../src/events/guildMemberRemove");
const messageEvent = require("../src/events/message");

const commandFolder = path.join(__dirname, "../src/commands");
for (const file of fs.readdirSync(commandFolder)) {
  const command = require(path.join(commandFolder, file));
  StateManager.commands.set(command.data.name, command);
}
const run = async (name, options, fields) => {
  const interaction = fakeInteraction(options, fields);
  await StateManager.commands.get(name).execute(interaction);
  return interaction;
};
const names = ({ calls }) => calls.map(([name]) => name);
const last = ({ calls }) => calls.at(-1)[1];
const mouth = { translations: [slEntry("Mouth", "口", HEU55)] };
const isRomanize = (url) => url.pathname === "/api/romanizations";

test.beforeEach(resetDatabase);

function breakDatabase(t) {
  const { db } = StateManager;
  StateManager.db = {
    prepare: () => {
      throw new Error("database is broken");
    },
  };
  t.after(() => (StateManager.db = db));
}

test("every command can be registered with Discord", () => {
  for (const command of StateManager.commands.values()) {
    const { name, description } = command.data.toJSON();
    assert.ok(name && description);
    assert.equal(typeof command.parse(""), "object", name);
  }
});

test("/search uses the saved romanization and remembers both dictionaries", async (t) => {
  StateManager.setPreferences("42", { romanType: "SL" });
  const requests = await mockApi(t, () => mouth);
  const interaction = await run("search", { phrase: "mouth" });
  assert.deepEqual(names(interaction), ["deferReply", "editReply"]);
  assert.equal(last(interaction).embeds[0].fields[0].name, "🠶 口 həu55");
  assert.equal(requests.length, 1);

  const switched = await interaction.sent.press("switchDict");
  assert.deepEqual(names(switched), ["deferUpdate", "editReply"]);
  assert.equal(requests[1].searchParams.get("dictionary"), "GC_DICT");
  await interaction.sent.press("switchDict");
  await interaction.sent.press("switchDict");
  assert.equal(requests.length, 2);
});

test("/search skips to Gene Chin when Stephen Li has nothing", async (t) => {
  await mockApi(t, (url) =>
    url.searchParams.get("dictionary") === "GC_DICT" ? mouth : { translations: [] }
  );
  const { embeds, components } = last(await run("search", { phrase: "mouth" }));
  assert.match(embeds[0].footer.text, /^Gene Chin/);
  assert.deepEqual(
    components[1].components.map(({ customId }) => customId),
    ["preferences"]
  );
});

test("/sl and /gc search one dictionary", async (t) => {
  const requests = await mockApi(t, () => ({ translations: [] }));
  await run("sl", { phrase: "mouth" });
  await run("gc", { phrase: "mouth" });
  assert.deepEqual(
    requests.map((url) => url.searchParams.get("dictionary")),
    ["SL_DICT", "GC_DICT"]
  );
});

test("removing brackets is saved and used in searches and conversions", async (t) => {
  const you = { HSR: "n(e)i33", GC: "nï" };
  await mockApi(t, (url) =>
    isRomanize(url) ? you : { translations: [slEntry("You", "你", you)] }
  );
  const interaction = await run("search", { phrase: "you" });
  const button = await interaction.sent.press("preferences");
  const preferences = button.sent;
  const menu = await preferences.press("brackets");
  assert.match(last(menu).embeds[0].fields[2].value, /On/);
  assert.equal(last(button).embeds[0].fields[0].name, "🠶 你 nei33");
  assert.equal(last(await run("convert", { phrase: "nei33" })).embeds[0].description, "nei33");

  await preferences.press("favRoman", { values: ["SL"] });
  assert.deepEqual(StateManager.getPreferences("42"), { romanType: "SL", hideBrackets: true });
  await preferences.press("brackets");
  assert.deepEqual(StateManager.getPreferences("42"), { romanType: "SL", hideBrackets: false });
});

test("the preferences button saves the choice and updates the results", async (t) => {
  await mockApi(t, () => mouth);
  const interaction = await run("search", { phrase: "mouth" });
  const button = await interaction.sent.press("preferences");
  assert.deepEqual(names(button), ["deferUpdate", "followUp"]);
  assert.equal(last(button).ephemeral, true);

  const menu = await button.sent.press("favRoman", { values: ["JW"] });
  const [embed] = last(menu).embeds;
  assert.equal(embed.fields[0].value, "**Jade Wu**");
  assert.match(embed.fields[1].value, /▸ Jade Wu +heu2/);
  assert.match(embed.footer.text, /Saved/);
  assert.equal(StateManager.getPreferences("42").romanType, "JW");
  assert.equal(last(button).embeds[0].fields[0].name, "🠶 口 heu2");
});

test("someone else's preferences don't change your results", async (t) => {
  await mockApi(t, () => mouth);
  const interaction = await run("search", { phrase: "mouth" });
  const button = await interaction.sent.press("preferences", { userId: "99" });
  await button.sent.press("favRoman", { values: ["JW"], userId: "99" });
  assert.deepEqual(names(button), ["deferUpdate", "followUp"]);
  assert.equal(StateManager.getPreferences("99").romanType, "JW");
});

test("/preferences only listens to its owner and says when saving fails", async (t) => {
  const interaction = await run("preferences");
  const other = await interaction.sent.press("favRoman", { values: ["GC"], userId: "99" });
  assert.match(last(other).content, /your own preferences/);
  assert.equal(StateManager.getPreferences("42").romanType, "HSR", "nothing was saved");
  assert.equal(StateManager.getPreferences("99").romanType, "HSR", "nothing was saved");

  breakDatabase(t);
  const failed = await interaction.sent.press("favRoman", { values: ["GC"] });
  assert.deepEqual(names(failed), ["reply"]);
  assert.match(last(failed).content, /couldn't save/);
});

test("API failures get a friendly message", async (t) => {
  process.env.SZEYAP_API_URL = "http://127.0.0.1:1";
  assert.match(last(await run("search", { phrase: "mouth" })).content, /can't reach/);
  assert.match(last(await run("convert", { phrase: "heu55" })).content, /can't reach/);
});

test("a failed dictionary switch keeps the current results", async (t) => {
  let down = false;
  await mockApi(t, () => (down ? { status: 503, body: {} } : mouth));
  const interaction = await run("search", { phrase: "mouth" });
  down = true;
  const pressed = await interaction.sent.press("switchDict");
  assert.deepEqual(names(pressed), ["deferUpdate", "followUp"]);
  const moved = await interaction.sent.press("down");
  assert.match(last(moved).embeds[0].footer.text, /^Stephen Li/);
});

test("/convert converts word by word and keeps words it can't read", async (t) => {
  const requests = await mockApi(t, (url) =>
    url.searchParams.get("phrase") === "heu55" ? HEU55 : { status: 500, body: {} }
  );
  const interaction = await run("convert", { phrase: "sl heu55 xyz heu55" });
  assert.equal(last(interaction).embeds[0].title, "Convert to SL");
  assert.equal(last(interaction).embeds[0].description, "həu55 xyz həu55");
  const count = requests.length;
  const pressed = await interaction.sent.press("GC");
  assert.equal(last(pressed).embeds[0].description, "hēo xyz hēo");
  assert.equal(requests.length, count);
});

test("/convert uses the saved romanization and explains when nothing could be read", async (t) => {
  StateManager.setPreferences("42", { romanType: "JW" });
  await mockApi(t, (url) =>
    url.searchParams.get("phrase") === "heu55" ? HEU55 : { status: 500, body: {} }
  );
  assert.equal(last(await run("convert", { phrase: "heu55" })).embeds[0].title, "Convert to WPS");
  assert.match(last(await run("convert", { phrase: "xyz" })).content, /couldn't find penyim/);
});

test("/convert shows GPS and WPS, and accepts the old names", async (t) => {
  await mockApi(t, () => HEU55);
  for (const [name, title] of [
    ["gps", "GPS"],
    ["gc", "GPS"],
    ["WPS", "WPS"],
    ["jw", "WPS"],
  ]) {
    const { embeds, components } = last(await run("convert", { phrase: `${name} heu55` }));
    assert.equal(embeds[0].title, `Convert to ${title}`);
    assert.deepEqual(
      components[0].components.map(({ label }) => label),
      ["HSR", "SL", "GPS", "DJ", "WPS"]
    );
  }
});

test("/convert turns Chinese into penyim and lists other readings", async (t) => {
  const entry = (source, simplified, traditional, ...syllables) => ({
    source,
    chinese: {
      simplified: [simplified],
      traditional: [traditional],
      penyim: [{ HSR: syllables.join(""), GC: "x" }],
    },
    taishanese: [simplified],
  });
  const words = {
    長: [
      entry("Gene Chin", "长", "長", "dziang55"),
      entry("Gene Chin", "长", "長", "tsiang22"),
      entry("Gene Chin", "长城", "長城", "tsiang22", "sen22"),
    ],
    食: [entry("Gene Chin", "食物", null, "set32", "mut32")],
  };
  await mockApi(t, (url) => {
    const phrase = url.searchParams.get("phrase");
    if (isRomanize(url)) return { HSR: phrase, GC: "sèik" };
    const isGc = url.searchParams.get("dictionary") === "GC_DICT";
    return { translations: (isGc && words[phrase]) || [] };
  });
  const interaction = await run("convert", { phrase: "長食哋！" });
  const [embed] = last(interaction).embeds;
  assert.equal(embed.description, "長 食 哋\ntsiang22 set32 哋");
  assert.equal(embed.fields[0].value, "長: dziang55");
  assert.match(embed.footer.text, /哋/);
  const pressed = await interaction.sent.press("GC");
  assert.equal(last(pressed).embeds[0].description, "長 食 哋\nx sèik 哋");
});

test("/convert ignores Stephen Li's Mandarin words", async (t) => {
  const entry = {
    source: "Stephen Li",
    chinese: { simplified: ["的"], traditional: ["的"], penyim: [{ HSR: "goi33" }] },
    taishanese: ["嘅"],
  };
  await mockApi(t, () => ({ translations: [entry] }));
  assert.match(last(await run("convert", { phrase: "的" })).content, /couldn't find penyim/);
});

test("/convert accepts the systems as options or at the start of the phrase", async (t) => {
  const requests = await mockApi(t, () => HEU55);
  for (const options of [
    { phrase: "heu32", from: "JW", to: "GC" },
    { phrase: "wps to gps heu32" },
  ]) {
    assert.equal(last(await run("convert", options)).embeds[0].title, "Convert to GPS");
    assert.equal(requests.at(-1).searchParams.get("phrase"), "heu325");
  }
});

test("/feedback posts to the feedback channel and says when it can't", async () => {
  const sent = [];
  const channel = { send: async (msg) => void sent.push(msg) };
  const client = { channels: { fetch: async () => channel } };
  const interaction = await run("feedback", { message: "love it" }, { client });
  assert.equal(sent[0].embeds[0].description, "love it");
  assert.match(last(interaction).content, /Thanks/);

  client.channels.fetch = async () => {
    throw new Error("Unknown Channel");
  };
  assert.match(last(await run("feedback", { message: "hi" }, { client })).content, /couldn't send/);
});

test("/help lists every command and its buttons expire", async () => {
  const interaction = await run("help");
  const pressed = await interaction.sent.press("next");
  const { description } = last(pressed).embeds[0];
  for (const name of StateManager.commands.keys()) assert.ok(description.includes(`/${name}\``));
  await interaction.sent.expire();
  assert.deepEqual(interaction.sent.edits, [{ components: [] }]);
});

test("/setprefix saves the prefix, whatever it contains", async () => {
  StateManager.addGuild({ id: "7", ownerId: "1" });
  await run("setprefix", { prefix: "');DROP--" });
  assert.equal(StateManager.addGuild({ id: "7", ownerId: "1" }), "');DROP--");
  assert.match(last(await run("setprefix", { prefix: "x".repeat(11) })).content, /Failed/);
});

// Sends a text message and returns the bot's replies
async function say(content, fields = {}) {
  const replies = [];
  await messageEvent.execute({
    content,
    author: { id: "42", bot: false },
    guildId: "7",
    reply: async (msg) => void replies.push(msg),
    ...fields,
  });
  return replies;
}

test("text commands use the server's prefix, and + in DMs", async () => {
  StateManager.guildPrefixCache.set("7", "!");
  assert.match((await say("!youtube"))[0].content, /youtube\.com/);
  assert.match((await say("!YouTube"))[0].content, /youtube\.com/);
  assert.match((await say("+youtube", { guildId: null }))[0].content, /youtube\.com/);
  for (const ignored of ["+youtube", "!nothing", "!", "youtube"]) {
    assert.deepEqual(await say(ignored), [], ignored);
  }
  assert.deepEqual(await say("!youtube", { author: { bot: true } }), []);
});

test("text commands pass on their text", async () => {
  StateManager.guildPrefixCache.set("7", "+");
  assert.match((await say("+search"))[0].content, /provide a phrase/);
  assert.match((await say(`+search ${"x".repeat(101)}`))[0].content, /under 100/);
  assert.match((await say("+setprefix !", { guildId: null }))[0].content, /in a server/);
});

test("members joining and leaving are counted without saving who they are", async (t) => {
  const member = (memberCount) => ({ user: { id: "99" }, guild: { id: "7", memberCount } });
  joinEvent.execute(member(12));
  joinEvent.execute(member(13));
  leaveEvent.execute(member(12));
  const day = new Date().toISOString().slice(0, 10);
  assert.deepEqual(StateManager.getGrowth("7"), [{ day, joins: 2, leaves: 1, memberCount: 12 }]);
  assert.deepEqual(StateManager.getGrowth("8"), []);
  breakDatabase(t);
  joinEvent.execute(member(13)); // doesn't throw
});

test("admin commands refuse everyone else", async () => {
  const memberPermissions = { has: () => false };
  for (const name of ["growth", "setprefix"]) {
    const options = { prefix: "!" };
    assert.match(last(await run(name, options, { memberPermissions })).content, /must be an admin/);
    assert.match(last(await run(name, options, { guildId: null })).content, /in a server/);
  }
});

test("/growth is hidden and its buttons change the period", async () => {
  assert.match(last(await run("growth")).content, /Nothing has been recorded/);

  StateManager.recordGrowth({ id: "7", memberCount: 12 }, { joins: 3, leaves: 1 });
  const interaction = await run("growth");
  assert.equal(last(interaction).ephemeral, true);
  assert.match(last(interaction).embeds[0].description, /12.*30 days/);
  const pressed = await interaction.sent.press("7");
  assert.match(last(pressed).embeds[0].description, /7 days/);
});
