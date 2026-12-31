process.env.DB_PATH = ":memory:"; // has to be set before the database is opened

const http = require("node:http");
const StateManager = require("../src/utils/StateManager");

// Starts a mock szeyap-api. respond(url) returns { status, body } or a body to send with a 200.
async function mockApi(t, respond) {
  const requests = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    requests.push(url);
    const result = respond(url);
    res.writeHead(result.status ?? 200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result.status ? result.body : result));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.SZEYAP_API_URL = `http://127.0.0.1:${server.address().port}/`;
  t.after(() => {
    server.close();
    server.closeAllConnections?.();
  });
  return requests;
}

const HEU55 = { HSR: "heu55", GC: "hēo", SL: "həu55", DJ: "heu-", JW: "heu2" };
const HEU22 = { HSR: "heu22", GC: "hẽo", SL: "həu22", DJ: "heu*", JW: "heu4" };

const slEntry = (english, word, penyim) => ({
  english,
  chinese: { simplified: [word], traditional: null, penyim: [penyim] },
  taishanese: [word],
});

// Empties the database before a test
function resetDatabase() {
  for (const table of ["Guilds", "Users", "ServerGrowth"]) {
    StateManager.db.prepare(`DELETE FROM ${table}`).run();
  }
}

const RECORDED = ["reply", "update", "deferReply", "deferUpdate", "editReply", "followUp"];

// Records what the bot sends in `calls`. Each message that was sent has a press() that uses one
// of its buttons or menus, and resolves to the interaction that Discord would send for it.
function recorder(fields) {
  const interaction = { calls: [], ...fields };
  for (const name of RECORDED) {
    interaction[name] = async (msg) => {
      interaction.calls.push([name, msg]);
      return (interaction.sent = sentMessage());
    };
  }
  return interaction;
}

function sentMessage() {
  const handlers = {};
  const message = {
    edits: [],
    edit: async (msg) => void message.edits.push(msg),
    createMessageComponentCollector: () => ({ on: (event, fn) => (handlers[event] = fn) }),
    expire: () => handlers.end(),
    press: async (customId, { values, userId = "42" } = {}) => {
      const i = recorder({ customId, values, user: { id: userId } });
      await handlers.collect(i);
      return i;
    },
  };
  return message;
}

const fakeInteraction = (options = {}, fields = {}) =>
  recorder({
    user: { id: "42", tag: "tester#0001" },
    guildId: "7",
    memberPermissions: { has: () => true },
    options: { getString: (name) => options[name] ?? null },
    ...fields,
  });

module.exports = { mockApi, resetDatabase, fakeInteraction, slEntry, HEU55, HEU22 };
