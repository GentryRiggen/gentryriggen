# GitHub profile README redesign

## Intent

Rebuild github.com/gentryriggen so recruiters, future hires and other engineers
land on it and think "this person is clever and on the leading edge." The
current page reads like 2018 (PHP, Express, MySQL) and its one stats card is
broken (dead Heroku service).

## Goals

- Recruiters can skim it in 10 seconds: role, years, what he leads, what he ships.
- Engineers find something to admire: work they can play with, and machinery
  that is visibly self-built.
- It stays fresh without Gentry touching it.

## Non-goals and anti-goals

- No third-party stats services (they die; the streak card did).
- No wall of skill logos, no badge soup, no "visitor counter."
- Not a whole-page terminal gimmick: content must be real Markdown text so it
  skims, searches and reads aloud.
- Nothing about family, health, money or beliefs. No internal JBREC details
  (people, customers, data vendors, product names, metrics).

## Approaches

- **A. Polished static page.** Looks great on day one, no upkeep, but tells
  rather than shows and goes stale.
- **B. Self-updating page (picked).** A plus a nightly GitHub Action that
  regenerates an animated terminal header, a "recently shipped" feed and
  home-made stats. Picked because self-built machinery is the "clever" signal
  for engineers and matches the "builds systems" director story.
- **C. Whole page as one animated terminal.** Eye-catching, but recruiters
  can't skim it and screen readers can't read it.

## Content (approved by Gentry)

1. **Animated terminal header** (SVG, matches gentryriggen.com's terminal):
   `whoami` → "Gentry Riggen, Director of Software Engineering", then a few
   typed lines on what he's building now. Plain-text fallback right under it.
2. **One-line pitch + quick facts:** 15 years, Colorado, "I turn ideas into
   things you can click." First full-time engineer at JBREC, now leads its
   software team.
3. **Now:** AI on the leading edge, kept high level: using AI to build faster
   (agentic workflows, AI in the dev lifecycle) and building AI into JBREC's
   products for its users. No product name, no numbers.
4. **Knowling:** "a private memory that works with your AI": end-to-end
   encrypted, passkeys, works with Claude and ChatGPT through MCP. Links to
   https://knowling.ai.
5. **Play my games:** Shipwreck, Flamelings, Planet Smasher, Ship Builder,
   Plane Builder, Ever Onward. Card grid with a screenshot or short GIF each,
   linking to the live game on gentryriggen.com. Note that they're built for
   his kids and installed as home-screen apps on iPads.
6. **Recently shipped (auto):** the latest 5 releases across the six games,
   newest first, version + one line, read from each game's `changelog.ts`.
7. **Stats (auto, self-drawn SVG):** commits and contributions this year,
   releases shipped this year, a contribution sparkline. Light and dark.
8. **Career, condensed:** Progressive Insurance (IT analyst, data center) →
   Lockheed Martin → TrainHeroic → Church Community Builder (shipped its first
   iOS/Android apps, ~50k monthly users) → IMS Global (joined as engineer #2,
   grew the team to 9; 500-file JS→TS migration; accessibility scores from ~30%
   to 93–100%) → Side (payments lead, 10+ engineers) → Lucra (backend lead) →
   JBREC (Director).
9. **Personality line:** CrossFit every weekday, can walk on his hands,
   cheeseburger connoisseur, dad jokes on request.
10. **Links:** LinkedIn, gentryriggen.com.

Dropped: ChapterCheck, Minty, Stack Overflow, X, the skills logo row.

## How it works

- Repo: `gentryriggen/gentryriggen` (public). `README.md` is generated from
  `template.md` with marked slots; hand-written text lives in the template.
- `scripts/` (Node, TypeScript or plain ESM, no heavy deps) builds:
  `assets/terminal.svg` (CSS-animated typing, respects
  `prefers-reduced-motion`), `assets/stats-{light,dark}.svg`, and the
  "recently shipped" Markdown.
- `.github/workflows/refresh.yml`: nightly cron + manual dispatch; runs the
  scripts, commits only when output changed.
- Data: changelogs from the public `gentryriggen/gentryriggen.com` repo (raw
  files); contributions from the GitHub GraphQL API.
- Light/dark images via `<picture>` with `prefers-color-scheme` sources.
- Game screenshots: captured once from the live site and committed under
  `assets/games/` (not regenerated nightly).

## Left to the builder

- Exact terminal lines and timing; palette (start from gentryriggen.com's).
- Whether private contributions show: needs either the profile's "include
  private contributions" setting or a fine-grained PAT secret. If a PAT is
  needed, Gentry adds it; the Action must work (with public data) without it.
- Changelog parsing approach (the files are TS arrays; parse, don't eval).
