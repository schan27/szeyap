const StateManager = require("../utils/StateManager");

module.exports = {
  name: "guildDelete",
  execute(guild) {
    try {
      console.log("Left the guild: ", guild.name);
      StateManager.removeGuild(guild.id);
      StateManager.emit("guildLeave", guild.id);
    } catch (err) {
      console.error(err);
    }
  },
};
