const { MessageSelectMenu, MessageButton } = require("discord.js");
const { codeRomanMap, romanExamples, romanLabels } = require("../config/config.json");

module.exports = {
  switchDictionary: (dictType) =>
    new MessageButton()
      .setCustomId("switchDict")
      .setLabel(`Switch to ${codeRomanMap[dictType]}'s dictionary`)
      .setStyle("PRIMARY"),
  preferences: new MessageButton()
    .setCustomId("preferences")
    .setLabel("Change preferences")
    .setStyle("SECONDARY"),
  brackets: (hidden) =>
    new MessageButton()
      .setCustomId("brackets")
      .setLabel(hidden ? "Display with brackets" : "Display without brackets")
      .setStyle("SECONDARY"),
  prev: new MessageButton().setCustomId("prev").setLabel("Previous").setStyle("DANGER"),
  next: new MessageButton().setCustomId("next").setLabel("Next").setStyle("SUCCESS"),
  up: new MessageButton().setCustomId("up").setLabel("Up").setStyle("PRIMARY"),
  down: new MessageButton().setCustomId("down").setLabel("Down").setStyle("PRIMARY"),
  romanizations: (selected) =>
    Object.keys(codeRomanMap).map((type) =>
      new MessageButton()
        .setCustomId(type)
        .setLabel(romanLabels[type])
        .setStyle(type === selected ? "PRIMARY" : "SECONDARY")
    ),
  growthPeriods: (selected) =>
    [7, 30, 90].map((days) =>
      new MessageButton()
        .setCustomId(String(days))
        .setLabel(`${days} days`)
        .setStyle(days === selected ? "PRIMARY" : "SECONDARY")
    ),
  favRomanDropdown: (selected) =>
    new MessageSelectMenu()
      .setCustomId("favRoman")
      .setPlaceholder("Choose a romanization system")
      .setOptions(
        Object.entries(romanExamples).map(([type, example]) => ({
          label: codeRomanMap[type],
          value: type,
          description: `ex. ${example}`,
          default: type === selected,
        }))
      ),
};
