// Runs a text or slash command and tells the user if something goes wrong
module.exports = async function runCommand(command, interaction) {
  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);

    const content = "An error occurred while executing that command.";
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ content }).catch(console.error);
    } else {
      await interaction.reply({ content, ephemeral: true }).catch(console.error);
    }
  }
};
