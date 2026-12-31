const StateManager = require("../utils/StateManager");

module.exports = {
  name: "guildMemberRemove",
  execute: (member) => StateManager.recordGrowth(member.guild, { leaves: 1 }),
};
