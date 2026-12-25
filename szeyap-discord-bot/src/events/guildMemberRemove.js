const StateManager = require("../utils/StateManager");

module.exports = {
  name: "guildMemberRemove",
  execute(member) {
    try {
      StateManager.recordGrowth(member.guild, { leaves: 1 });
    } catch (err) {
      console.error(err);
    }
  },
};
