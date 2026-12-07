import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchContributions, renderStatsSvg } from "./stats.mjs";

const weeks = Array.from({ length: 52 }, (_, i) => i * 3);

for (const theme of ["light", "dark"]) {
  test(`stats svg (${theme}) shows formatted numbers and 52 bars`, () => {
    const svg = renderStatsSvg({ contributions: 6632, releases: 214, gamesLive: 6, weeks }, theme);
    assert.match(svg, /^<svg[^>]+viewBox="0 0 840 200"/);
    assert.ok(svg.includes(">6,632<"));
    assert.ok(svg.includes(">214<"));
    assert.ok(svg.includes(">6<"));
    assert.equal(svg.match(/<rect class="bar"/g).length, 52);
    assert.ok(!svg.includes("NaN"));
  });
}

test("all-zero weeks render without NaN", () => {
  const svg = renderStatsSvg({ contributions: 0, releases: 0, gamesLive: 6, weeks: new Array(52).fill(0) }, "dark");
  assert.ok(!svg.includes("NaN"));
  assert.ok(!svg.includes("Infinity"));
});

test("pads short week lists to 52 bars", () => {
  const svg = renderStatsSvg({ contributions: 1, releases: 1, gamesLive: 6, weeks: [1, 2] }, "light");
  assert.equal(svg.match(/<rect class="bar"/g).length, 52);
});

function stubFetch(body) {
  return async () => ({ ok: true, json: async () => body });
}

test("fetchContributions sums weeks and keeps the last 52", async () => {
  const weeksIn = Array.from({ length: 53 }, (_, i) => ({
    contributionDays: [{ contributionCount: i }, { contributionCount: 1 }],
  }));
  const body = { data: { user: { contributionsCollection: { contributionCalendar: { totalContributions: 999, weeks: weeksIn } } } } };
  const got = await fetchContributions({ token: "t", login: "x", fetchImpl: stubFetch(body) });
  assert.equal(got.total, 999);
  assert.equal(got.weeks.length, 52);
  assert.equal(got.weeks[0], 2);
  assert.equal(got.weeks[51], 53);
});

test("fetchContributions throws on GraphQL errors", async () => {
  await assert.rejects(
    fetchContributions({ token: "t", login: "x", fetchImpl: stubFetch({ errors: [{ message: "nope" }] }) }),
    /nope/
  );
});
