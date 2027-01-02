const { MessageActionRow, MessageEmbed } = require("discord.js");
const buttons = require("../components/buttons");
const {
  codeRomanMap,
  defaultRomanType,
  romanExamples,
  sl_color,
} = require("../config/config.json");
const collectButtons = require("../utils/collectButtons");
const StateManager = require("../utils/StateManager");

const SAVED_COLOR = [87, 201, 128];

// Lists every system with an example, and points at the selected one
function compareSystems(selected) {
  const width = Math.max(...Object.values(codeRomanMap).map((name) => name.length));
  const lines = Object.entries(codeRomanMap).map(([type, name]) => {
    const pointer = type === selected ? "▸" : " ";
    return `${pointer} ${name.padEnd(width)}   ${romanExamples[type]}`;
  });
  return `\`\`\`\n${lines.join("\n")}\n\`\`\``;
}

function render({ romanType, hideBrackets }, saved = false) {
  const isDefault = romanType === defaultRomanType;
  const embed = new MessageEmbed()
    .setTitle("⚙️ Your Preferences")
    .setDescription("Choose how penyim is written in your searches and conversions.")
    .setColor(saved ? SAVED_COLOR : sl_color)
    .addFields(
      {
        name: "Romanization system",
        value: `**${codeRomanMap[romanType]}**${isDefault ? " (default)" : ""}`,
      },
      { name: "How each one writes 口 (mouth)", value: compareSystems(romanType) },
      {
        name: "Display penyim without brackets",
        value: hideBrackets ? "**On**, ex. nei33" : "**Off** (default), ex. n(e)i33",
      }
    )
    .setFooter(saved ? "✅ Saved" : "Use the menu and button below to change these");
  return {
    embeds: [embed],
    components: [
      new MessageActionRow().addComponents(buttons.favRomanDropdown(romanType)),
      new MessageActionRow().addComponents(buttons.brackets(hideBrackets)),
    ],
  };
}

// Shows the preferences menu. `send` posts the message and `onSave` runs after each change.
async function openPreferences({ user, send, onSave }) {
  const current = StateManager.getPreferences(user.id);
  const sentMsg = await send({ ...render(current), ephemeral: true, fetchReply: true });

  collectButtons(
    sentMsg,
    async (i) => {
      if (i.user.id !== user.id) {
        await i.reply({
          content: "Use `/preferences` to change your own preferences!",
          ephemeral: true,
        });
        return;
      }
      let preferences;
      try {
        // Read again because they may have been changed from another message
        preferences = StateManager.getPreferences(user.id);
        if (i.customId === "brackets") preferences.hideBrackets = !preferences.hideBrackets;
        else preferences.romanType = i.values[0];
        StateManager.setPreferences(user.id, preferences);
      } catch (err) {
        console.error(err);
        await i.reply({
          content: "Sorry, I couldn't save that. Please try again!",
          ephemeral: true,
        });
        return;
      }
      await i.update(render(preferences, true));
      await onSave?.(preferences);
    },
    { hidden: true }
  );
}

module.exports = { openPreferences };
