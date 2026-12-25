const { SlashCommandBuilder } = require("@discordjs/builders");
const { render } = require("../embeds/GrowthView");
const collectButtons = require("../utils/collectButtons");
const requireAdmin = require("../utils/requireAdmin");
const StateManager = require("../utils/StateManager");

const DEFAULT_DAYS = 30;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("growth")
    .setDescription("Shows how many members joined and left this server (admins only)"),
  async execute(interaction) {
    if (!(await requireAdmin(interaction))) return;

    const rows = await StateManager.getGrowth(interaction.guildId);
    if (!rows.length) {
      await interaction.reply({ content: "Nothing has been recorded yet!", ephemeral: true });
      return;
    }

    const sentMsg = await interaction.reply({
      ...render(rows, DEFAULT_DAYS),
      ephemeral: true,
      fetchReply: true,
    });
    collectButtons(sentMsg, (i) => i.update(render(rows, Number(i.customId))), { hidden: true });
  },
  parse: () => ({}),
};
