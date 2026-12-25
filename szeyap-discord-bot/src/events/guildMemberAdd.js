const StateManager = require("../utils/StateManager");

module.exports = {
  name: "guildMemberAdd",
  execute(member) {
    try {
      StateManager.recordGrowth(member.guild, { joins: 1 });
    } catch (err) {
      console.error(err);
    }
  },
};
