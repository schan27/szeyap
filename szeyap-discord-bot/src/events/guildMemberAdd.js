const StateManager = require("../utils/StateManager");

module.exports = {
  name: "guildMemberAdd",
  execute: (member) => StateManager.recordGrowth(member.guild, { joins: 1 }),
};
