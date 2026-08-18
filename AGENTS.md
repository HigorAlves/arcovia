# Working in this repository

Arcovia is a deterministic static-analysis CLI for React and Next.js projects.
Read `ARCHITECTURE.md` before changing anything under `src/`.

## The rule that matters most

**Dependencies point inward.** `src/domain` and `src/errors` import nothing.
The analysis subsystems (`scanner`, `parser`, `graph`, `rules`, `policies`,
`score`, `reporters`) are siblings and must not import one another. `src/core`
must never import `src/cli`.

This is enforced twice — by `.arcovia.json` via `pnpm dogfood`, and by Biome
`noRestrictedImports` overrides via `pnpm lint`. Both run in CI. If you need two
subsystems to share code, put it in `src/shared`; if you need to compose them,
do it in `src/core` or `src/cli`.

## Before you claim anything works

```bash
pnpm verify   # lint → typecheck → test → build → dogfood
```

Run it and read the output. "Should work" is not a result.

## Conventions

- **Tests first.** Write the failing test, watch it fail, then implement. A test
  that passes before the fix is not a regression test — prove it fails without
  the change.
- **Determinism is a product invariant.** Sort explicitly, never rely on
  filesystem or `Object.keys` order, keep machine-specific paths out of
  artifacts. `analysis.json` must be reproducible across runs and machines.
- **False positives are bugs.** A rule that fires on healthy code costs more
  trust than it earns. Give every rule a threshold and a quiet default.
- **New rules** go in `src/rules/initial-rules.ts` via `createRule`. Pick a
  `category` the score engine actually scores (see `CATEGORIES` in
  `src/score/score-engine.ts`) — an unknown category is dropped from the score
  without warning. Use tags for themes that are not score categories.
- **Imports are relative with explicit `.js` extensions** (NodeNext). There are
  no path aliases.
- **Errors extend `ArcoviaError`** and carry an `errorCode` plus actionable
  `suggestions`. CLI failures map to an `ExitCode`.
- **One barrel per symbol.** `src/index.ts` re-exports every subsystem with
  `export *`. A name exported from two starred barrels disappears silently from
  the public API.
- **Minimal runtime dependencies.** Arcovia is run with `npx`. Adding a runtime
  dependency is a deliberate decision, not a convenience.

## Repository layout

- `src/` — the CLI and library (see `ARCHITECTURE.md` for the layer table)
- `tests/` — Vitest suites, one per subsystem
- `docs/` — a separate Astro/Starlight site with its own lockfile
- `.arcovia.json` — Arcovia's own architecture policies
