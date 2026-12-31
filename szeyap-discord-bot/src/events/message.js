const runCommand = require("../utils/runCommand");
const StateManager = require("../utils/StateManager");
const { textToSlash } = require("../utils/textToSlash");

const DEFAULT_PREFIX = "+"; // used in DMs, which don't have their own prefix

module.exports = {
  name: "messageCreate",
  async execute(message) {
    if (message.author.bot) return;

    const prefix = StateManager.guildPrefixCache.get(message.guildId) ?? DEFAULT_PREFIX;
    if (!message.content.startsWith(prefix)) return;

    // "+search cat" -> name "search", text "cat"
    const input = message.content.slice(prefix.length);
    const name = input.match(/^[a-z0-9-]+/i)?.[0];
    const command = StateManager.commands.get(name?.toLowerCase());
    if (!command) return;

    const text = input.slice(name.length).trim();
    await runCommand(command, textToSlash(message, command.parse(text)));
  },
};
