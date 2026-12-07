import { escapeXml } from "./escape.mjs";
import { THEMES, MONO } from "./theme.mjs";

const LINE_H = 26, TOP = 64, FONT = 15, CHAR_W = FONT * 0.6, LEFT = 28;
const TYPE_MS = 45; // per character for commands
const PAUSE_MS = 350;

/**
 * A terminal window that types each command and then reveals its output.
 * @param {Array<{kind: "cmd"|"out", text: string, tone?: "ok"|"accent"|"link"}>} lines
 */
export function renderTerminalSvg(lines, theme) {
  const t = THEMES[theme];
  const height = TOP + lines.length * LINE_H + 28;
  let clock = 400;
  const body = lines
    .map((line, i) => {
      const y = TOP + i * LINE_H;
      const delay = clock;
      if (line.kind === "cmd") {
        const typed = line.text.length * TYPE_MS;
        clock += typed + PAUSE_MS;
        const x = LEFT + 2 * CHAR_W; // after "$ "
        // One character of overshoot absorbs wider fonts; the cover is also
        // faded out when typing ends, since WebKit can stop steps() one short.
        const coverW = Math.ceil((line.text.length + 1) * CHAR_W) + 6;
        return `<g class="l" style="animation-delay:${delay}ms">
    <text x="${LEFT}" y="${y}"><tspan class="prompt">$</tspan> <tspan class="cmd">${escapeXml(line.text)}</tspan></text>
    <rect class="cover" x="${x - 1}" y="${y - FONT}" width="${coverW}" height="${FONT + 6}" style="--w:${coverW}px;animation:type ${typed}ms steps(${Math.max(1, line.text.length)}) ${delay}ms both, gone 1ms linear ${delay + typed}ms forwards"/>
  </g>`;
      }
      clock += 120;
      return `<g class="l" style="animation-delay:${delay}ms"><text x="${LEFT}" y="${y}" class="${line.tone ?? "out"}">${escapeXml(line.text)}</text></g>`;
    })
    .join("\n  ");
  const cursorY = TOP + lines.length * LINE_H;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 ${height}" width="840" height="${height}" role="img" aria-label="${escapeXml(
    lines.map((l) => (l.kind === "cmd" ? `$ ${l.text}` : l.text)).join(" / ")
  )}">
  <style>
    text { font: ${FONT}px ${MONO}; white-space: pre; }
    .prompt { fill: ${t.key}; }
    .cmd { fill: ${t.fg}; font-weight: 600; }
    .out { fill: ${t.text}; }
    .ok { fill: ${t.ok}; }
    .accent { fill: ${t.accent}; font-weight: 600; }
    .link { fill: ${t.link}; }
    .title { font-size: 12px; fill: ${t.muted}; }
    .cover { fill: ${t.bg}; }
    .l { opacity: 0; animation: show 1ms linear both; }
    .cursor { fill: ${t.ok}; opacity: 0; animation: show 1ms linear both, blink 1s step-end infinite; }
    @keyframes show { to { opacity: 1; } }
    @keyframes type { from { transform: translateX(0); } to { transform: translateX(var(--w)); } }
    @keyframes gone { to { opacity: 0; } }
    @keyframes blink { 50% { fill-opacity: 0; } }
    @media (prefers-reduced-motion: reduce) {
      .l, .cursor { opacity: 1; animation: none; }
      .cover { display: none; }
    }
  </style>
  <rect x="0.5" y="0.5" width="839" height="${height - 1}" rx="12" fill="${t.bg}" stroke="${t.border}"/>
  <path d="M0.5 12.5a12 12 0 0 1 12-12h815a12 12 0 0 1 12 12v19.5h-839z" fill="${t.bar}"/>
  <circle cx="24" cy="16" r="6" fill="#ef4444"/><circle cx="44" cy="16" r="6" fill="#eab308"/><circle cx="64" cy="16" r="6" fill="#22c55e"/>
  <text x="420" y="20" text-anchor="middle" class="title">gentry@colorado: ~</text>
  ${body}
  <rect class="cursor" x="${LEFT}" y="${cursorY - FONT + 2}" width="${CHAR_W}" height="${FONT + 2}" style="animation-delay:${clock}ms, ${clock}ms"/>
</svg>
`;
}
