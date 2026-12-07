import { test } from "node:test";
import assert from "node:assert/strict";
import { renderTerminalSvg } from "./terminal.mjs";

const lines = [
  { kind: "cmd", text: "whoami" },
  { kind: "out", text: "Gentry <Riggen> & co" },
  { kind: "cmd", text: "cat now.md" },
];

for (const theme of ["light", "dark"]) {
  test(`terminal svg (${theme}) escapes text and animates each line`, () => {
    const svg = renderTerminalSvg(lines, theme);
    assert.match(svg, /^<svg[^>]+viewBox="0 0 840 \d+"/);
    assert.ok(svg.includes("Gentry &lt;Riggen&gt; &amp; co"));
    assert.ok(svg.includes(">whoami<"));
    assert.equal(svg.match(/<g class="l" style="animation-delay:\d+ms"/g).length, lines.length);
    assert.equal(svg.match(/<rect class="cover"/g).length, 2);
    assert.match(svg, /class="cursor"[^>]+animation-delay:\d+ms/);
    assert.ok(svg.includes("prefers-reduced-motion: reduce"));
  });
}

test("height grows with line count", () => {
  const short = renderTerminalSvg(lines.slice(0, 1), "dark").match(/viewBox="0 0 840 (\d+)"/)[1];
  const long = renderTerminalSvg(lines, "dark").match(/viewBox="0 0 840 (\d+)"/)[1];
  assert.ok(Number(long) > Number(short));
});

test("each typing cover is removed once its command is typed (WebKit can stop steps() one short)", () => {
  const svg = renderTerminalSvg([{ kind: "cmd", text: "cat now.md" }], "dark");
  const style = svg.match(/<rect class="cover"[^>]*style="([^"]+)"/)[1];
  const [, typeDelay] = style.match(/type \d+ms steps\(\d+\) (\d+)ms/);
  const [, typed] = style.match(/type (\d+)ms/);
  const [, goneDelay] = style.match(/gone 1ms linear (\d+)ms/);
  assert.equal(Number(goneDelay), Number(typeDelay) + Number(typed));
  assert.ok(svg.includes("@keyframes gone"));
});
