const assert = require("node:assert/strict");
const test = require("node:test");
const { REST } = require("@discordjs/rest");
const { resetDatabase } = require("./helpers");
const { guildId } = require("../src/config/config.json");
const ready = require("../src/events/ready");
const StateManager = require("../src/utils/StateManager");

test.beforeEach(resetDatabase);

// Starts the bot in one server and returns the commands it registered with Discord
async function start(t, { stage, put = async () => {} }) {
  const requests = [];
  const { put: originalPut } = REST.prototype;
  const originalStage = process.env.DEV_STAGE;
  REST.prototype.put = async (route, { body }) => {
    requests.push([route, body.length]);
    return put(route);
  };
  process.env.DEV_STAGE = stage;
  process.env.TOKEN ??= "test";
  t.after(() => {
    REST.prototype.put = originalPut;
    process.env.DEV_STAGE = originalStage ?? "";
  });
  const guilds = { cache: new Map([["7", { id: "7", ownerId: "1", memberCount: 3 }]]) };
  await ready.execute({ user: { id: "1" }, guilds }, [{ name: "search" }]);
  return requests;
}

test("development only registers commands on the test server", async (t) => {
  assert.deepEqual(await start(t, { stage: "" }), [
    [`/applications/1/guilds/${guildId}/commands`, 1],
  ]);
});

test("production registers commands everywhere and removes the test ones", async (t) => {
  assert.deepEqual(await start(t, { stage: "production" }), [
    ["/applications/1/commands", 1],
    [`/applications/1/guilds/${guildId}/commands`, 0],
  ]);
});

test("servers load with their own prefix, even when commands can't be registered", async (t) => {
  const put = async () => {
    throw new Error("Discord is down");
  };
  await start(t, { stage: "production", put });
  assert.equal(StateManager.guildPrefixCache.get("7"), "+", "new servers use +");

  StateManager.setPrefix("7", "!");
  await start(t, { stage: "production", put });
  assert.equal(StateManager.guildPrefixCache.get("7"), "!");
});
