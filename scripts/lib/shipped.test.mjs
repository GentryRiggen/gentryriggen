import { test } from "node:test";
import assert from "node:assert/strict";
import { latestReleases, releasesInYear, renderShipped } from "./shipped.mjs";

const byGame = {
  shipwreck: [
    { version: "1.28.10", date: "2026-12-01", title: "Ten" },
    { version: "1.28.2", date: "2026-12-01", title: "Two" },
    { version: "1.0.0", date: "2025-06-01", title: "Old" },
  ],
  flamelings: [{ version: "2.2.0", date: "2026-11-30", title: "Comet Home" }],
};

test("merges games newest first, same day by semver", () => {
  const got = latestReleases(byGame, 3).map((r) => `${r.slug}@${r.version}`);
  assert.deepEqual(got, ["shipwreck@1.28.10", "shipwreck@1.28.2", "flamelings@2.2.0"]);
  assert.equal(latestReleases(byGame, 1)[0].game, "Shipwreck");
});

test("counts releases in a year", () => {
  assert.equal(releasesInYear(byGame, 2026), 3);
  assert.equal(releasesInYear(byGame, 2025), 1);
});

test("renders an escaped markdown list with version links", () => {
  const md = renderShipped([
    { slug: "planet-smasher", game: "Planet Smasher", version: "1.4.1", date: "2026-11-16", title: "Smash <b>*big*</b> [planets]_" },
  ]);
  assert.equal(
    md,
    "- [**Planet Smasher 1.4.1**](https://gentryriggen.com/planet-smasher/versions) · Smash &lt;b&gt;\\*big\\*&lt;/b&gt; \\[planets\\]\\_ · <sub>Nov 16</sub>"
  );
});

test("counts releases on or after a date", async () => {
  const { releasesSince } = await import("./shipped.mjs");
  assert.equal(releasesSince(byGame, "2026-11-30"), 3);
  assert.equal(releasesSince(byGame, "2026-12-01"), 2);
});

test("latestPerGame keeps each game's newest release, newest first", async () => {
  const { latestPerGame } = await import("./shipped.mjs");
  const got = latestPerGame(byGame).map((r) => `${r.slug}@${r.version}`);
  assert.deepEqual(got, ["shipwreck@1.28.10", "flamelings@2.2.0"]);
});
