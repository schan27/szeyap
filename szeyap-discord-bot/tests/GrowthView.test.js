const assert = require("node:assert/strict");
const test = require("node:test");
const { summarize, drawChart } = require("../src/embeds/GrowthView");

const now = Date.parse("2026-03-20T12:00:00Z");
const row = (day, joins, leaves, memberCount) => ({ day, joins, leaves, memberCount });

test("compares with the previous period and fills in days without changes", () => {
  const rows = [
    row("2026-03-01", 0, 0, 10),
    row("2026-03-13", 4, 1, 13), // last day of the previous 7 days
    row("2026-03-14", 2, 0, 15), // first day of the last 7 days
    row("2026-03-20", 0, 1, 14),
  ];
  assert.deepEqual(summarize(rows, 7, now), {
    current: { joins: 2, leaves: 1, net: 1 },
    previous: { joins: 4, leaves: 1, net: 3 },
    memberCounts: [15, 15, 15, 15, 15, 15, 14],
  });
});

test("doesn't compare with days that weren't tracked", () => {
  const { previous, memberCounts } = summarize([row("2026-03-19", 1, 0, 5)], 7, now);
  assert.equal(previous, null);
  assert.deepEqual(memberCounts, [5, 5]);
});

test("draws a chart with at most 30 bars that ends with today", () => {
  assert.equal(drawChart([1, 2, 8]), "▁▂█");
  assert.equal(drawChart([5, 5]), "▄▄");
  const chart = drawChart(Array.from({ length: 90 }, (_, i) => i));
  assert.equal(chart.length, 30);
  assert.equal(chart.at(-1), "█");
});
