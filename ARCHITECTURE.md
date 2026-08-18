# Arcovia architecture

Arcovia is a deterministic static-analysis CLI. It scans a project, parses it
into a model, builds a dependency graph, runs rules and policies, scores the
result, and renders reports. Nothing leaves the machine and nothing in the
analyzed project is executed.

## The dependency rule

**Dependencies point inward. A layer may import only the layers listed for it.**

| Layer | May import | Role |
| --- | --- | --- |
| `src/domain` | *(nothing)* | Types, enums, and invariants. The stable core. |
| `src/errors` | *(nothing)* | `ArcoviaError` base every layer builds on. |
| `src/shared` | `domain` | Logger, module resolution. No subsystem knowledge. |
| `src/config` | `domain`, `errors`, `shared` | Environment configuration. |
| `src/scanner` | `domain`, `errors`, `shared` | Filesystem discovery. |
| `src/parser` | `domain`, `errors`, `shared` | TypeScript AST → `ProjectModel`. |
| `src/graph` | `domain`, `errors`, `shared` | Dependency graph, cycles, statistics. |
| `src/rules` | `domain`, `errors`, `shared` | Deterministic rules over `RuleContext`. |
| `src/policies` | `domain`, `errors`, `shared` | User-defined boundary policies. |
| `src/score` | `domain`, `errors`, `shared` | Weighted scoring. |
| `src/reporters` | `domain`, `errors`, `shared` | Console, JSON, HTML output. |
| `src/core` | everything except `cli` | Pipeline orchestration. |
| `src/cli` | everything | Commander program and the composition root. |

Two consequences worth stating explicitly:

- **The subsystems are siblings.** `scanner`, `parser`, `graph`, `rules`,
  `policies`, `score` and `reporters` must not import one another. Anything two
  of them need lives in `src/shared`; anything that composes them lives in
  `src/core` or `src/cli`.
- **`src/core` never imports `src/cli`.** The engine receives its collaborators
  as structural inline types through `CoreEngineDependencies`, which is why it
  can be tested with plain object literals and no mocking library.

The one wiring point is `createDefaultDependencies()` in
`src/cli/default-dependencies.ts`. Nothing else in the codebase calls `new` on a
top-level service.

## How the rule is enforced

The dependency rule is not a convention. Two independent gates check it, and
both run in CI.

1. **`.arcovia.json` — Arcovia analyzing itself.** Twelve policies encode the
   table above. `pnpm dogfood` runs the built CLI against this repository with
   `--fail-on error`, so a boundary violation fails the build. This is the
   authoritative gate: it resolves import specifiers to real module paths, so it
   sees through re-exports, barrels and NodeNext `.js` extensions.

2. **Biome `noRestrictedImports` — the in-editor gate.** Per-layer `overrides`
   in `biome.json` mirror the same rules as red squiggles while you type, and
   run in CI via `pnpm lint`. It matches import specifier text, so it is faster
   but less precise; when the two disagree, `.arcovia.json` is correct.

Both point their error messages back at the policy id in `.arcovia.json`.

To verify a gate still works, reintroduce a violation and watch it fail:

```bash
pnpm build && pnpm dogfood     # exits 7 with the violating file and line
```

## Decisions

**Layers are enforced, not documented.** Arcovia ships a boundary-enforcement
engine; not running it on itself was the gap this structure closes. A rule that
cannot fail is decorative.

**`resolveLocalModule` handles NodeNext specifiers.** TypeScript projects using
`"moduleResolution": "nodenext"` spell an import of a `.ts` file with the `.js`
extension it compiles to. Without rewriting those specifiers, every internal
import in such a project resolves to nothing — policies pass vacuously and the
graph fills with phantom "missing" nodes. Candidates are tried in priority
order so a real `.js` file on disk always wins over a rewrite.

**Module resolution lives in `src/shared`, not `src/graph`.** Both `graph` and
`policies` need it, and siblings may not import each other.

**Policy loading lives in `src/policies`, not `src/config`.** It produces
`PolicyConfiguration` and consumes `RECOMMENDED_POLICY_PRESET`; keeping it in
`config` forced a `config → policies` edge that made the layering ambiguous.

**Severity ordering lives in the domain.** `compareSeverity`,
`isSeverityAtLeast` and `parseSeverity` were previously duplicated in the
console reporter and the JSON reporter, which is how orderings drift apart.

**Design-system rules score under `components`.** `computeCategoryScores` only
maps over its eight known `ScoreCategory` values, so a finding in an unknown
category is silently dropped from the weighted score. `missing-storybook` and
`missing-design-system` therefore use the `components` category and carry a
`design-system` tag for filtering. Promoting `design-system` to a first-class
scored category would rebalance every existing project's score and shift the
benchmark bands — a deliberate product decision, not a side effect.

## Invariants

These hold across the whole codebase and are checked in review:

- **Deterministic output.** Stable sorting everywhere, no machine-specific
  paths in artifacts, no wall-clock in comparisons. Two runs of the same commit
  must produce byte-identical `analysis.json` apart from timestamps.
- **No network on the default path.** Analysis is local-only.
- **False positives are product bugs.** A noisy rule is worse than a missing one.
- **Scoring stays explainable.** Every deduction traces back to a finding.
- **One barrel per symbol.** `src/index.ts` uses `export *` from every
  subsystem; a name exported from two starred barrels is *silently dropped* from
  the merged namespace. When moving a symbol between layers, leave exactly one
  barrel exporting it, and verify with `node -e "import('./dist/index.js')"`.

## Verification

```bash
pnpm verify   # lint → typecheck → test → build → dogfood
```
