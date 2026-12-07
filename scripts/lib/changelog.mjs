// Reads a game's changelog.ts as text. The file is never evaluated: we only
// pull out each release's version, date and title properties.

// A JS string literal in double, single or backtick quotes (no ${} expected).
const STR = String.raw`(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|\x60((?:[^\x60\\]|\\.)*)\x60)`;
const prop = (name) => new RegExp(String.raw`^[ \t]*${name}:\s*${STR}`, "m");
const VERSION = new RegExp(String.raw`^[ \t]*version:\s*${STR}`, "gm");

const ESCAPES = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", 0: "\0" };

function unescape(s) {
  return s.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g, (_, e) => {
    if (e[0] === "u" && e.length > 1) return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ""), 16));
    if (e[0] === "x" && e.length === 3) return String.fromCharCode(parseInt(e.slice(1), 16));
    return ESCAPES[e] ?? e;
  });
}

const value = (m) => unescape(m[1] ?? m[2] ?? m[3]);

/**
 * @param {string} source
 * @param {(warning: string) => void} [onWarn] called for a release missing its date or title
 * @returns {Array<{version: string, date: string, title: string}>} newest first, as in the file
 */
export function parseChangelog(source, onWarn = () => {}) {
  const starts = [...source.matchAll(VERSION)];
  const releases = [];
  starts.forEach((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : source.length;
    const chunk = source.slice(m.index, end);
    const date = chunk.match(prop("date"));
    const title = chunk.match(prop("title"));
    if (!date || !title) {
      onWarn(`release ${value(m)} has no ${date ? "title" : "date"} we can read`);
      return;
    }
    releases.push({ version: value(m), date: value(date), title: value(title) });
  });
  return releases;
}
