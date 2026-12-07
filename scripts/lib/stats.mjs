import { escapeXml } from "./escape.mjs";
import { THEMES, MONO } from "./theme.mjs";

const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { contributionCount } }
      }
    }
  }
}`;

/** Last year's contributions (GitHub's default window) as a total and 52 weekly sums. */
export async function fetchContributions({ token, login, fetchImpl = fetch }) {
  const res = await fetchImpl("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-refresh" },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const body = await res.json();
  if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join("; "));
  const cal = body.data.user.contributionsCollection.contributionCalendar;
  const weeks = cal.weeks.map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0));
  return { total: cal.totalContributions, weeks: weeks.slice(-52) };
}

const fmt = (n) => n.toLocaleString("en-US");

export function renderStatsSvg({ contributions, releases, gamesLive, weeks }, theme) {
  const t = THEMES[theme];
  const w = [...new Array(Math.max(0, 52 - weeks.length)).fill(0), ...weeks.slice(-52)];
  const max = Math.max(1, ...w);
  const tiles = [
    [contributions, "contributions", "last 12 months"],
    [releases, "game releases", "last 12 months"],
    [gamesLive, "games live", "built for my kids"],
  ];
  const tileSvg = tiles
    .map(
      ([n, label, sub], i) => `
  <g transform="translate(${28 + i * 180} 78)">
    <text class="num" y="0">${escapeXml(fmt(n))}</text>
    <text class="label" y="26">${escapeXml(label)}</text>
    <text class="sub" y="44">${escapeXml(sub)}</text>
  </g>`
    )
    .join("");
  // Sparkline: 52 weekly bars on the right.
  const x0 = 588, chartW = 224, chartH = 96, base = 128, bw = chartW / 52;
  const bars = w
    .map((v, i) => {
      const h = Math.max(2, Math.round((v / max) * chartH));
      return `<rect class="bar" x="${(x0 + i * bw).toFixed(1)}" y="${base - h}" width="${(bw - 1).toFixed(1)}" height="${h}" rx="1"/>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 200" width="840" height="200" role="img" aria-label="${escapeXml(
    `${fmt(contributions)} contributions in the last 12 months, ${fmt(releases)} game releases in the last 12 months, ${gamesLive} games live`
  )}">
  <style>
    .num { font: 700 34px ${MONO}; fill: ${t.ok}; }
    .label { font: 13px ${MONO}; fill: ${t.text}; }
    .sub { font: 12px ${MONO}; fill: ${t.faint}; }
    .bar { fill: ${t.ok}; opacity: .85; }
    .foot { font: 12px ${MONO}; fill: ${t.faint}; }
    .key { fill: ${t.key}; }
  </style>
  <rect x="0.5" y="0.5" width="839" height="199" rx="12" fill="${t.bg}" stroke="${t.border}"/>
  ${tileSvg}
  ${bars}
  <text class="sub" x="${x0}" y="${base + 20}">contributions by week</text>
  <text class="foot" x="28" y="178"><tspan class="key">$</tspan> redrawn nightly by a GitHub Action · scripts/lib/stats.mjs · no third-party services</text>
</svg>
`;
}
