import { escapeMd } from "./escape.mjs";

export const GAMES = [
  { slug: "shipwreck", name: "Shipwreck" },
  { slug: "flamelings", name: "Flamelings" },
  { slug: "planet-smasher", name: "Planet Smasher" },
  { slug: "ship-builder", name: "Ship Builder" },
  { slug: "plane-builder", name: "Plane Builder" },
  { slug: "ever-onward", name: "Ever Onward" },
];

const nameOf = (slug) => GAMES.find((g) => g.slug === slug)?.name ?? slug;

function compareSemverDesc(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pb[i] ?? 0) - (pa[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** Newest releases across every game: date desc, then version desc. */
export function latestReleases(byGame, n) {
  return Object.entries(byGame)
    .flatMap(([slug, list]) => list.map((r) => ({ ...r, slug, game: nameOf(slug) })))
    .sort((a, b) => b.date.localeCompare(a.date) || compareSemverDesc(a.version, b.version))
    .slice(0, n);
}

export function releasesInYear(byGame, year) {
  const prefix = `${year}-`;
  return Object.values(byGame).flat().filter((r) => r.date.startsWith(prefix)).length;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

export function renderShipped(items) {
  return items
    .map(
      (r) =>
        `- [**${escapeMd(r.game)} ${escapeMd(r.version)}**](https://gentryriggen.com/${r.slug}/versions) · ${escapeMd(r.title)} · <sub>${shortDate(r.date)}</sub>`
    )
    .join("\n");
}

/** Releases dated on or after `isoDate` (YYYY-MM-DD). */
export function releasesSince(byGame, isoDate) {
  return Object.values(byGame).flat().filter((r) => r.date >= isoDate).length;
}

/** Each game's newest release, newest game first. */
export function latestPerGame(byGame) {
  return Object.keys(byGame)
    .map((slug) => latestReleases({ [slug]: byGame[slug] }, 1)[0])
    .filter(Boolean)
    .sort((a, b) => b.date.localeCompare(a.date) || compareSemverDesc(a.version, b.version));
}
