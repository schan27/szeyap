// Docker passes these settings in itself, so there is no .env file there
require("dotenv").config({ path: __dirname + "/.env" });

if (!process.env.TOKEN) {
  console.error("TOKEN is missing. Copy src/.env.example to src/.env and fill it in.");
  process.exit(1);
}

const fs = require("fs");
const path = require("path");
const { Intents, Client } = require("discord.js");
const StateManager = require("./utils/StateManager");

const client = new Client({
  intents: [
    Intents.FLAGS.GUILDS,
    Intents.FLAGS.GUILD_MEMBERS,
    Intents.FLAGS.GUILD_MESSAGES,
    Intents.FLAGS.DIRECT_MESSAGES,
  ],
  // needed to receive DMs, and to see members leave who joined before the bot started
  partials: ["CHANNEL", "GUILD_MEMBER"],
});

const commands = [];

// retrieve commands in command folder
const commandFiles = fs
  .readdirSync(path.join(__dirname, "commands"))
  .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const command = require(`./commands/${file}`);
  // set key to name of command and value as exported module of file
  commands.push(command.data.toJSON());
  StateManager.commands.set(command.data.name, command);
}

const eventFiles = fs
  .readdirSync(path.join(__dirname, "events"))
  .filter((file) => file.endsWith(".js"));

for (const file of eventFiles) {
  const event = require(`./events/${file}`);
  if (!event.name) continue;
  console.log("Registering event: ", event.name);
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, commands));
  } else {
    client.on(event.name, (...args) => event.execute(...args, commands));
  }
}

// Logs out when the host stops the bot, so that two copies don't reply during a deploy
function shutDown() {
  console.log("Shutting down");
  client.destroy();
  StateManager.db.close();
  process.exit(0);
}
process.once("SIGTERM", shutDown);
process.once("SIGINT", shutDown);

client.login(process.env.TOKEN);
