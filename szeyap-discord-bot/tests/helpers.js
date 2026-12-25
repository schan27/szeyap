const http = require("node:http");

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

// A slash command interaction that records what the bot sends and lets tests press buttons
function fakeInteraction(options = {}) {
  const calls = [];
  const interaction = {
    calls,
    user: { id: "42" },
    guildId: "7",
    memberPermissions: { has: () => true },
    options: { getString: (name) => options[name] },
    reply: async (msg) => void calls.push(["reply", msg]),
    deferReply: async () => void calls.push(["deferReply"]),
    editReply: async (msg) => {
      calls.push(["editReply", msg]);
      return {
        createMessageComponentCollector: ({ filter }) => ({
          on: (event, handler) => {
            interaction.press = async (customId, values) => {
              const pressed = [];
              const record = (name) => async (sent) => void pressed.push([name, sent]);
              const i = { customId, values, user: { id: "42" } };
              for (const name of ["update", "deferUpdate", "editReply", "followUp"]) {
                i[name] = record(name);
              }
              if (!filter || filter(i)) await handler(i);
              return pressed;
            };
          },
        }),
      };
    },
  };
  return interaction;
}

module.exports = { mockApi, fakeInteraction, slEntry, HEU55, HEU22 };
