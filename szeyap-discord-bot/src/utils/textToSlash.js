module.exports.textToSlash = (message) => {
  return {
    reply: (msg) => {
      return message.reply(msg.content ?? msg);
    },
    // text commands can't be deferred, so show that the bot is typing instead
    deferReply: () => message.channel.sendTyping(),
    editReply: (msg) => message.reply(msg),
    memberPermissions: message.member.permissions,
    guildId: message.guildId,
    user: message.author,
  };
};

module.exports.commandTypes = {
  TEXT: "TEXT_COMMAND",
  SLASH: "SLASH_COMMAND",
};
