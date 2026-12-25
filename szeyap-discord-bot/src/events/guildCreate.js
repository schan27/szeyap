const StateManager = require("../utils/StateManager");

module.exports = {
  name: "guildCreate",
  execute(guild) {
    try {
      console.log("Joined the guild: ", guild.name);
      const prefix = StateManager.addGuild(guild);
      StateManager.emit("guildJoin", guild.id, prefix);
      StateManager.recordGrowth(guild);
    } catch (err) {
      console.error(err);
    }
  },
};
