// Makes a text command (+search cat) look like a slash command, so that commands only need to
// be written once. `options` is what the command's parse() returned, e.g. { phrase: "cat" }.
module.exports.textToSlash = (message, options = {}) => {
  // Discord can't hide replies to text commands, so `ephemeral` is left out
  const reply = ({ ephemeral, fetchReply, ...msg }) => message.reply(msg);
  return {
    reply,
    // text commands can't be deferred, so show that the bot is typing instead
    deferReply: () => message.channel.sendTyping(),
    editReply: reply,
    options: { getString: (name) => options[name] || null },
    memberPermissions: message.member?.permissions,
    guildId: message.guildId,
    user: message.author,
    client: message.client,
  };
};
