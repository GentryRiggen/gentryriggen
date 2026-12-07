import { test } from "node:test";
import assert from "node:assert/strict";
import { parseChangelog } from "./changelog.mjs";

const FIXTURE = `
export interface Release {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  highlights: string[];
}

export const CHANGELOG: readonly Release[] = [
  {
    version: "1.28.2",
    date: "2026-12-01",
    title: "A \\"tidy\\" staircase & more",
    highlights: ["version: \\"9.9.9\\" is not a release"],
  },
  {
    version: "1.28.1",
    date: "2026-11-29",
    title: "Steadier rooms",
    highlights: [],
  },
];
`;

test("parses releases in file order and unescapes strings", () => {
  assert.deepEqual(parseChangelog(FIXTURE), [
    { version: "1.28.2", date: "2026-12-01", title: 'A "tidy" staircase & more' },
    { version: "1.28.1", date: "2026-11-29", title: "Steadier rooms" },
  ]);
});

test("returns an empty list for text with no releases", () => {
  assert.deepEqual(parseChangelog("export const CHANGELOG = [];"), []);
});

test("accepts single-quoted and backtick strings (prettier uses them around double quotes)", () => {
  const src = `
  {
    version: "1.29.0",
    date: "2026-12-02",
    title: 'Sink "like the story" or it\\'s a surprise',
  },
  {
    version: '1.28.9',
    date: \`2026-12-01\`,
    title:
      "Wrapped title",
  },`;
  assert.deepEqual(parseChangelog(src), [
    { version: "1.29.0", date: "2026-12-02", title: `Sink "like the story" or it's a surprise` },
    { version: "1.28.9", date: "2026-12-01", title: "Wrapped title" },
  ]);
});

test("reports a release missing its title instead of dropping it silently", () => {
  const warnings = [];
  parseChangelog(`{ \n version: "2.0.0",\n date: "2026-01-01",\n }`, (w) => warnings.push(w));
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /2\.0\.0/);
});
