const { MessageActionRow, MessageEmbed } = require("discord.js");
const buttons = require("../components/buttons");
const { sl_color } = require("../config/config.json");

const DAY_MS = 24 * 60 * 60 * 1000;
const BARS = "▁▂▃▄▅▆▇█";
const MAX_BARS = 30;

const signed = (number) => (number > 0 ? `+${number}` : `${number}`);

function total(rows) {
  const joins = rows.reduce((sum, row) => sum + row.joins, 0);
  const leaves = rows.reduce((sum, row) => sum + row.leaves, 0);
  return { joins, leaves, net: joins - leaves };
}

// rows: a server's rows from ServerGrowth, oldest first. Days without a row had no changes.
function summarize(rows, days, now = Date.now()) {
  const daysAgo = (count) => new Date(now - count * DAY_MS).toISOString().slice(0, 10);
  const between = (from, to) => rows.filter(({ day }) => day >= from && day <= to);

  const memberCounts = [];
  for (let i = days - 1; i >= 0; i--) {
    const latest = rows.filter(({ day }) => day <= daysAgo(i)).at(-1);
    if (latest) memberCounts.push(latest.memberCount);
  }

  // Only compare with the previous period if all of it was tracked
  const previousStart = daysAgo(days * 2 - 1);
  const hasPrevious = rows[0].day <= previousStart;
  return {
    current: total(between(daysAgo(days - 1), daysAgo(0))),
    previous: hasPrevious ? total(between(previousStart, daysAgo(days))) : null,
    memberCounts,
  };
}

// Draws numbers as bars, e.g. ▁▃▅█
function drawChart(numbers) {
  const step = Math.ceil(numbers.length / MAX_BARS);
  // counts back from the end so that today is always included
  const shown = numbers.filter((_, i) => (numbers.length - 1 - i) % step === 0);
  const low = Math.min(...shown);
  const range = Math.max(...shown) - low;
  return shown
    .map((number) => BARS[range ? Math.round(((number - low) / range) * (BARS.length - 1)) : 3])
    .join("");
}

function render(rows, days) {
  const { current, previous, memberCounts } = summarize(rows, days);
  const compare = (key) => (previous ? `\n${signed(current[key] - previous[key])} vs before` : "");

  const embed = new MessageEmbed()
    .setTitle("📈 Server Growth")
    .setDescription(`**${memberCounts.at(-1)}** members • Last ${days} days`)
    .setColor(sl_color)
    .addField("Joined", `**${current.joins}**${compare("joins")}`, true)
    .addField("Left", `**${current.leaves}**${compare("leaves")}`, true)
    .addField("Net growth", `**${signed(current.net)}**${compare("net")}`, true)
    .addField(
      "Members over time",
      `\`\`\`\n${drawChart(memberCounts)}\n\`\`\`` +
        `Lowest ${Math.min(...memberCounts)} • Highest ${Math.max(...memberCounts)}`
    )
    .setFooter(`Tracking since ${rows[0].day}`);
  return {
    embeds: [embed],
    components: [new MessageActionRow().addComponents(buttons.growthPeriods(days))],
  };
}

module.exports = { render, summarize, drawChart };
