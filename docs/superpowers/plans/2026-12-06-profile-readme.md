# GitHub Profile README Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A self-updating GitHub profile README for `gentryriggen` with an animated terminal header, playable game cards, a nightly "recently shipped" feed and self-drawn stats.

**Architecture:** Zero-dependency Node ESM scripts in `scripts/` render SVGs into `assets/` and fill marked slots in `README.md` from `template.md`. A nightly Action runs `npm run build` and commits only when output changed. Pure functions live in `scripts/lib/` and are tested with `node:test`.

**Tech Stack:** Node 24 (ESM, global `fetch`, `node:test`), GitHub Actions, GitHub GraphQL API, raw.githubusercontent.com.

**Spec:** `docs/superpowers/specs/2026-12-06-profile-readme-design.md`

## Global Constraints

- No runtime npm dependencies. Dev-time only for screenshots (Playwright from the gentryriggen.com checkout, not added here).
- No third-party stats or image services. All images are committed SVG/PNG.
- Nothing about family, health, money or beliefs; no JBREC product names, people, customers, vendors or metrics.
- Light and dark versions of every generated SVG, selected with `<picture>` + `prefers-color-scheme`.
- Palette from gentryriggen.com terminal: dark bg `#000000`, bar `#111827`, fg `#f3f4f6`, text `#d1d5db`, muted `#9ca3af`, accent `#fb923c`, ok `#4ade80`, link `#86efac`, key `#fbbf24`, border `#22c55e4d`; light bg `#f9fafb`, bar `#e5e7eb`, border `#d1d5db`, fg `#111827`, text `#374151`, muted `#6b7280`, accent `#ea580c`, ok `#16a34a`, link `#15803d`, key `#b45309`.
- Games (slug → title): `shipwreck` Shipwreck, `flamelings` Flamelings, `planet-smasher` Planet Smasher, `ship-builder` Ship Builder, `plane-builder` Plane Builder, `ever-onward` Ever Onward. Live at `https://gentryriggen.com/<slug>`; changelog at `https://raw.githubusercontent.com/gentryriggen/gentryriggen.com/main/lib/<slug>/changelog.ts`.
- Changelogs are parsed, never evaluated.
- The build fails soft: a failed fetch leaves that slot's previous content and SVG untouched, and exits 0 with a warning.

## Review Focus

- A changelog string containing escaped quotes (`\"`) or `&`/`<`: must parse whole and render escaped in Markdown and SVG.
- One game's changelog fetch 404s: the others still render; nothing is blanked.
- No token / GraphQL error: stats SVG keeps its previous version.
- `prefers-reduced-motion`: the terminal shows all lines fully, no animation.
- Re-running the build with no upstream change produces a byte-identical README (no needless nightly commits): no timestamps in output.

---

### Task 1: Changelog parsing and the shipped feed

**Files:**
- Create: `package.json` (`"type": "module"`, scripts `test: node --test`, `build: node scripts/build.mjs`)
- Create: `scripts/lib/changelog.mjs`, `scripts/lib/shipped.mjs`
- Test: `scripts/lib/changelog.test.mjs`, `scripts/lib/shipped.test.mjs`

**Interfaces:**
- Produces: `parseChangelog(source: string): Array<{version, date, title}>` (file order, newest first)
- Produces: `latestReleases(byGame: Record<slug, Release[]>, n: number): Array<Release & {slug, game}>` sorted by date desc, then semver desc
- Produces: `releasesInYear(byGame, year: number): number`
- Produces: `renderShipped(items): string` Markdown list: `- **Shipwreck 1.28.2** · A tidy Grand Staircase on the Lusitania · <sub>Dec 1</sub>` with game name linking to `https://gentryriggen.com/<slug>/versions`
- Produces: `escapeMd(s)`, `escapeXml(s)` in `scripts/lib/escape.mjs`

- [ ] Tests: parse a fixture with two releases (one title with `\"quoted\"` and `&`), assert exact objects; ignores the `interface Release { version: string; ... }` block; `latestReleases` merges two games and orders same-day releases by semver; `releasesInYear(…, 2026)` counts only 2026 dates; `renderShipped` escapes `<`, `*`, `_`, `[`.
- [ ] Implement: regex over `version:\s*"((?:[^"\\]|\\.)*)"` then the nearest following `date:` and `title:` strings; unescape `\"` and `\\`.
- [ ] `npm test` passes. Commit `feat: parse game changelogs into a shipped feed`.

### Task 2: Stats and terminal SVGs

**Files:**
- Create: `scripts/lib/theme.mjs` (the two palettes above), `scripts/lib/stats.mjs`, `scripts/lib/terminal.mjs`
- Test: `scripts/lib/stats.test.mjs`, `scripts/lib/terminal.test.mjs`

**Interfaces:**
- Produces: `fetchContributions({token, login, from, to}): Promise<{total: number, days: Array<{date, count}>}>` via GraphQL `contributionsCollection(from,to){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}`
- Produces: `renderStatsSvg({contributions, releases, gamesLive, weeks: number[]}, theme: "light"|"dark"): string` (840×190): three big numbers with labels ("contributions in the last year", "game releases this year", "games live") and a weekly bar sparkline (52 bars, height scaled to max, zero-safe)
- Produces: `renderTerminalSvg(lines: Array<{prompt?: string, text: string, kind: "cmd"|"out"}>, theme): string` (840×300): window chrome with the three dots, monospace text, each line revealed by CSS `@keyframes` with staggered `animation-delay`, blinking cursor at the end, `@media (prefers-reduced-motion: reduce)` sets every line visible with no animation

- [ ] Tests: stats SVG for both themes contains the formatted numbers (`6,632`), escapes nothing raw, has 52 `<rect class="bar"`, and all-zero weeks produce no `NaN`; terminal SVG contains every line's text escaped, one animation delay per line, and the reduced-motion rule; `fetchContributions` with a stubbed `fetch` returns summed days and throws on a GraphQL `errors` array.
- [ ] Implement with template strings; fonts `ui-monospace, SFMono-Regular, Menlo, monospace`.
- [ ] `npm test` passes. Commit `feat: draw stats and terminal header SVGs`.

### Task 3: Build script, template and README

**Files:**
- Create: `scripts/lib/inject.mjs`, `scripts/build.mjs`, `template.md`, `assets/terminal-{light,dark}.svg`, `assets/stats-{light,dark}.svg`
- Modify: `README.md` (generated)
- Test: `scripts/lib/inject.test.mjs`

**Interfaces:**
- Produces: `injectSlot(doc: string, name: string, content: string): string` replacing between `<!-- name:start -->` and `<!-- name:end -->`; throws if markers are missing.
- `build.mjs`: fetch the six changelogs (each in its own try), render shipped (top 5) into slot `shipped`; fetch contributions for the last 365 days with `GITHUB_TOKEN`/`GH_TOKEN` (skip stats if absent or failing); write SVGs only when content changed; README = template with slots filled from the previous README's slot content when a source failed.

- [ ] Tests: `injectSlot` replaces only inside markers, is idempotent, throws on missing markers.
- [ ] Write `template.md` with the spec's sections in order: terminal header `<picture>` + plain-text alt line; pitch and quick facts; Now (AI, high level); Knowling; Play my games (2-column table of cards, Task 4 images); Recently shipped slot; Stats `<picture>`; Career (one line per stop, spec text); personality line; links.
- [ ] Run `GH_TOKEN=$(gh auth token) npm run build`; open README in a Markdown preview; run it again and `git diff --exit-code` shows no change.
- [ ] Commit `feat: generate the profile README`.

### Task 4: Game screenshots

**Files:**
- Create: `assets/games/<slug>.png` (6 files, 800×500, under 250 KB each)

- [ ] Capture each live game's title screen with Playwright (Chromium, viewport 1024×640 @2x then downscale), using the gentryriggen.com checkout's installed Playwright from a scratch script.
- [ ] Look at each image; retake any that show a loading screen or blank canvas.
- [ ] Commit `feat: add game screenshots`.

### Task 5: Nightly Action and ship

**Files:**
- Create: `.github/workflows/refresh.yml`

- [ ] Workflow: `schedule: cron "17 9 * * *"` + `workflow_dispatch` + push to main on `template.md`/`scripts/**`; `permissions: contents: write`; `actions/setup-node` Node 24; `npm test`; `npm run build` with `GH_TOKEN: ${{ github.token }}`; commit `chore: refresh profile` as `github-actions[bot]` only if `git status --porcelain` is non-empty.
- [ ] Open a PR, merge, trigger the workflow by hand, confirm it succeeds and makes no commit (output already current), and view github.com/gentryriggen.
