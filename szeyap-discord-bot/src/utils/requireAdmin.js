// Resolves to true if an admin is using the command in a server. Otherwise it tells them why not.
module.exports = async function requireAdmin(interaction) {
  if (!interaction.guildId) {
    await interaction.reply({ content: "Sorry, this command is only available in a server!" });
    return false;
  }
  if (!interaction.memberPermissions.has("ADMINISTRATOR")) {
    await interaction.reply({
      content: "Sorry, you must be an admin to use this command!",
      ephemeral: true,
    });
    return false;
  }
  return true;
};
