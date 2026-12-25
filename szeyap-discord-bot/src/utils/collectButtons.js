const LIFETIME_MS = 30 * 60 * 1000;

// Calls onPress for every button or menu used on a message. The buttons are removed once the
// bot stops listening to them.
module.exports = function collectButtons(sentMsg, onPress, time = LIFETIME_MS) {
  const collector = sentMsg.createMessageComponentCollector({ time });
  collector.on("collect", (i) => onPress(i).catch(console.error));
  // This fails if the message was deleted or is only visible to one user, which is fine
  collector.on("end", () => sentMsg.edit({ components: [] }).catch(() => {}));
};
