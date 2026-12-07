// Reads a game's changelog.ts as text. The file is never evaluated: we only
// pull out each release's version, date and title properties.

const STR = String.raw`"((?:[^"\\]|\\.)*)"`;
const prop = (name) => new RegExp(String.raw`^[ \t]*${name}:\s*${STR}`, "m");
const VERSION = new RegExp(String.raw`^[ \t]*version:\s*${STR}`, "gm");

function unescape(s) {
  return s.replace(/\\(.)/g, "$1");
}

/** @returns {Array<{version: string, date: string, title: string}>} newest first, as in the file */
export function parseChangelog(source) {
  const starts = [...source.matchAll(VERSION)];
  const releases = [];
  starts.forEach((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : source.length;
    const chunk = source.slice(m.index, end);
    const date = chunk.match(prop("date"));
    const title = chunk.match(prop("title"));
    if (!date || !title) return;
    releases.push({
      version: unescape(m[1]),
      date: unescape(date[1]),
      title: unescape(title[1]),
    });
  });
  return releases;
}
