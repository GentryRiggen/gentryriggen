import { test } from "node:test";
import assert from "node:assert/strict";
import { injectSlot, readSlot } from "./inject.mjs";

const doc = "a\n<!-- shipped:start -->\nold\n<!-- shipped:end -->\nz\n<!-- other:start -->keep<!-- other:end -->";

test("replaces only inside the named markers", () => {
  const out = injectSlot(doc, "shipped", "new");
  assert.equal(out, "a\n<!-- shipped:start -->\nnew\n<!-- shipped:end -->\nz\n<!-- other:start -->keep<!-- other:end -->");
});

test("is idempotent", () => {
  const once = injectSlot(doc, "shipped", "new");
  assert.equal(injectSlot(once, "shipped", "new"), once);
});

test("content with $ patterns is inserted literally", () => {
  assert.ok(injectSlot(doc, "shipped", "cost $& $1").includes("\ncost $& $1\n"));
});

test("throws when markers are missing", () => {
  assert.throws(() => injectSlot(doc, "nope", "x"), /nope/);
});

test("readSlot returns the current slot content or null", () => {
  assert.equal(readSlot(doc, "shipped"), "old");
  assert.equal(readSlot(doc, "nope"), null);
});
