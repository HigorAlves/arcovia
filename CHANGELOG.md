# Changelog

All notable changes to Arcovia are documented in this file.

## Unreleased

### Added

- `arcovia analyze --fail-on <severity>` and `--min-score <score>` turn an analysis
  into a build gate, exiting `7` when the threshold is breached. `analyze`
  previously always exited `0`, so it could not fail CI.
- `missing-storybook` and `missing-design-system` rules warn when a
  component-heavy project has no Storybook and no detected design system.
  Detection covers shadcn/ui (`components.json`), twelve common design-system
  packages, `.storybook/`, and `*.stories.*` files.
- `designSystem`, `hasStorybook` and `storyFiles` in the analysis JSON `project`
  block.
- `compareSeverity`, `isSeverityAtLeast` and `parseSeverity` exported from the
  domain, replacing severity orderings that were duplicated across reporters.
- `ARCHITECTURE.md` and `AGENTS.md` documenting the layer contract and how it is
  enforced.

### Changed

- Arcovia now enforces its own architecture. `.arcovia.json` encodes twelve layer
  policies, checked in CI by `pnpm dogfood` and mirrored as Biome
  `noRestrictedImports` rules for in-editor feedback.
- Moved `resolveLocalModule` to `src/shared` and policy configuration loading to
  `src/policies` so no analysis subsystem imports a sibling. Both remain exported
  from their existing entry points; the public API is unchanged.

### Removed

- `@tanstack/react-table`, `lucide-react` and `recharts` runtime dependencies.
  None were imported anywhere in `src/`, and all three shipped to every install.

### Fixed

- Resolve NodeNext `.js` import specifiers to their TypeScript sources. Projects
  using `"moduleResolution": "nodenext"` spell an import of a `.ts` file with the
  `.js` extension it compiles to; Arcovia previously failed to resolve every such
  import, so architecture policies passed without checking anything and the
  dependency graph filled with orphan and phantom "missing" nodes.
- Resolve relative imports deterministically by trying candidate paths in priority
  order, so a real `.js` file on disk always wins over a NodeNext rewrite.

## v0.2.0

### Added

- Custom policy rules through `.arcovia.json` for project-specific architecture boundaries.
- `arcovia:recommended` policy preset support with project-level overrides and disabled inherited policies.
- Policy findings in the CLI summary, JSON artifact, and HTML report.
- Configurable policy score penalties through `policyScore`.
- Public documentation for custom policy rules, including schema fields, common patterns, presets, and invalid configuration behavior.

### Changed

- Architecture policy guidance now points to the public documentation site instead of internal engineering docs.

## v0.1.3 

### Fixed

- Resolved Windows `npx` HTML report generation by normalizing compiled report-asset paths before
  loading `dist/report/app.css` and `dist/report/app.js`.

## v0.1.2

### Added

- Offline HTML and versioned JSON architecture reports.
- Explainable category scoring, maintenance burden, critical-risk adjustment, and A− grade band.
- Interactive grouped dependency graph, hotspot analysis, Quick Wins, and refactoring roadmap.
- Report history with timeline and links to archived HTML reports.
- Empirical benchmark profiles through `--benchmark <path>` and Arcovia quality bands through
  `--benchmark`.

### Changed

- Default reports are written to `.arcovia-report` and previous reports are archived automatically.
- README is the public product source of truth.
