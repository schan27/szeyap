const { SlashCommandBuilder } = require("@discordjs/builders");
const { MessageActionRow, MessageEmbed } = require("discord.js");

const pages = require("../assets/help.json");
const buttons = require("../components/buttons");
const PaginationEmbed = require("../embeds/PaginationEmbed");
const collectButtons = require("../utils/collectButtons");
const StateManager = require("../utils/StateManager");

// Lists every command using its own description, so this page never needs to be updated
function commandsPage() {
  const lines = StateManager.commands.map(({ data }) => `\`/${data.name}\` ${data.description}`);
  return new MessageEmbed()
    .setTitle("Commands")
    .setDescription(lines.join("\n"))
    .setColor([250, 241, 160]);
}

function textPage({ title, name, value, colour }) {
  return new MessageEmbed()
    .setTitle(title)
    .setDescription(`\`${name}\`\n${value}`)
    .setColor(colour);
}

module.exports = {
  data: new SlashCommandBuilder().setName("help").setDescription("A guide to using Sze Yap Bot"),
  async execute(interaction) {
    const [intro, ...credits] = pages.map(textPage);
    const paginate = new PaginationEmbed([intro, commandsPage(), ...credits]).addFooters();

    const sentMsg = await interaction.reply({
      embeds: [paginate.render()],
      components: [new MessageActionRow().addComponents(buttons.prev, buttons.next)],
      fetchReply: true,
    });
    collectButtons(sentMsg, async (i) => {
      const page = i.customId === "next" ? paginate.nextPage() : paginate.prevPage();
      await i.update({ embeds: [page] });
    });
  },
  parse: () => ({}),
};
