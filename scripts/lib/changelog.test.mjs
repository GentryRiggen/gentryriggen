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
