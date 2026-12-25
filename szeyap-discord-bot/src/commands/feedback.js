const { SlashCommandBuilder } = require("@discordjs/builders");
const { MessageEmbed } = require("discord.js");
const { feedbackChannelId } = require("../config/config.json");

const MAX_LENGTH = 1000;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("feedback")
    .setDescription("Sends feedback to the people who make this bot")
    .addStringOption((option) =>
      option.setName("message").setDescription("What would you like to tell us?").setRequired(true)
    ),
  async execute(interaction) {
    const feedback = interaction.options.getString("message")?.trim();
    if (!feedback || feedback.length > MAX_LENGTH) {
      await interaction.reply({
        content: `Please write some feedback, up to ${MAX_LENGTH} characters!`,
        ephemeral: true,
      });
      return;
    }

    try {
      const channel = await interaction.client.channels.fetch(feedbackChannelId);
      await channel.send({
        embeds: [
          new MessageEmbed({
            title: "Feedback",
            description: feedback,
            footer: { text: `From ${interaction.user.tag}` },
          }),
        ],
      });
    } catch (err) {
      console.error(err);
      await interaction.reply({
        content: "Sorry, I couldn't send your feedback. Please try again later!",
        ephemeral: true,
      });
      return;
    }
    await interaction.reply({ content: "Thanks for your feedback!", ephemeral: true });
  },
  parse: (text) => ({ message: text }),
};
