// Rebuilds README.md and the generated SVGs. Run nightly by
// .github/workflows/refresh.yml; safe to run locally with GH_TOKEN set.
//
// Fails soft: when a source can't be fetched, the previous output for that
// part is kept, so a flaky night never blanks the profile.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { parseChangelog } from "./lib/changelog.mjs";
import { GAMES, latestPerGame, releasesSince, renderShipped } from "./lib/shipped.mjs";
import { fetchContributions, renderStatsSvg } from "./lib/stats.mjs";
import { renderTerminalSvg } from "./lib/terminal.mjs";
import { injectSlot, readSlot } from "./lib/inject.mjs";

const LOGIN = "gentryriggen";
const RAW = "https://raw.githubusercontent.com/gentryriggen/gentryriggen.com/main/lib";
const MAX_LINE = 84;

const readOr = (path, fallback) => readFile(path, "utf8").catch(() => fallback);
const warn = (msg) => console.warn(`::warning::${msg}`);

async function writeIfChanged(path, content) {
  if ((await readOr(path, null)) === content) return false;
  await writeFile(path, content);
  console.log(`wrote ${path}`);
  return true;
}

async function loadChangelogs() {
  const byGame = {};
  for (const { slug } of GAMES) {
    const res = await fetch(`${RAW}/${slug}/changelog.ts`);
    if (!res.ok) throw new Error(`${slug} changelog: HTTP ${res.status}`);
    const releases = parseChangelog(await res.text(), (w) => warn(`${slug} changelog: ${w}`));
    if (!releases.length) throw new Error(`${slug} changelog: no releases parsed`);
    byGame[slug] = releases;
  }
  return byGame;
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function terminalLines({ releases, latest }) {
  const top = latest[0];
  return [
    { kind: "cmd", text: "whoami" },
    { kind: "out", tone: "accent", text: "Gentry Riggen · Director of Software Engineering" },
    { kind: "cmd", text: "cat now.md" },
    { kind: "out", text: "▸ building AI into our products, and building with it" },
    { kind: "out", text: "▸ knowling.ai: a private memory that works with your AI" },
    { kind: "out", text: `▸ 6 games for my kids · ${releases} releases in the last 12 months` },
    { kind: "cmd", text: "./ship --latest" },
    { kind: "out", tone: "ok", text: clip(`✓ ${top.game} ${top.version} · ${top.title}`, MAX_LINE) },
  ];
}

async function main() {
  await mkdir("assets", { recursive: true });
  const prev = JSON.parse(await readOr("assets/stats.json", "{}"));
  const state = { ...prev, gamesLive: GAMES.length };

  try {
    const byGame = await loadChangelogs();
    const since = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
    state.releasesLast12Months = releasesSince(byGame, since);
    state.latest = latestPerGame(byGame).map(({ game, slug, version, date, title }) => ({ game, slug, version, date, title }));
  } catch (e) {
    warn(`changelogs: ${e.message}; keeping the previous feed`);
  }

  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (token) {
    try {
      const { total, weeks } = await fetchContributions({ token, login: LOGIN });
      state.contributions = total;
      state.weeks = weeks;
    } catch (e) {
      warn(`contributions: ${e.message}; keeping the previous stats`);
    }
  } else {
    warn("no GH_TOKEN; keeping the previous stats");
  }

  const ordered = {
    contributions: state.contributions ?? null,
    releasesLast12Months: state.releasesLast12Months ?? null,
    gamesLive: state.gamesLive,
    weeks: state.weeks ?? [],
    latest: state.latest ?? [],
  };
  await writeIfChanged("assets/stats.json", `${JSON.stringify(ordered, null, 2)}\n`);

  if (ordered.latest.length && ordered.releasesLast12Months != null) {
    const lines = terminalLines({ releases: ordered.releasesLast12Months, latest: ordered.latest });
    for (const theme of ["light", "dark"]) {
      await writeIfChanged(`assets/terminal-${theme}.svg`, renderTerminalSvg(lines, theme));
    }
  }
  if (ordered.contributions != null && ordered.releasesLast12Months != null) {
    const input = {
      contributions: ordered.contributions,
      releases: ordered.releasesLast12Months,
      gamesLive: ordered.gamesLive,
      weeks: ordered.weeks,
    };
    for (const theme of ["light", "dark"]) {
      await writeIfChanged(`assets/stats-${theme}.svg`, renderStatsSvg(input, theme));
    }
  }

  const template = await readFile("template.md", "utf8");
  const shipped = ordered.latest.length
    ? renderShipped(ordered.latest)
    : readSlot(await readOr("README.md", ""), "shipped") ?? "";
  await writeIfChanged("README.md", injectSlot(template, "shipped", shipped));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
