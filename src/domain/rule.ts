/** Severity assigned to a deterministic architecture finding. */
export enum Severity {
  Info = "info",
  Warning = "warning",
  Error = "error",
  Critical = "critical",
}

/** Built-in and extensible categories for architecture rules. */
export type RuleCategory =
  | "architecture"
  | "components"
  | "complexity"
  | "context"
  | "hooks"
  | "imports"
  | "maintainability"
  | "naming"
  | "performance"
  | "routes"
  | (string & {});

/** Serializable metadata describing an architecture rule. */
export interface RuleMetadata {
  readonly category: RuleCategory;
  readonly description: string;
  readonly documentationUrl?: string;
  readonly estimatedRuntimeMs?: number;
  readonly id: string;
  readonly name: string;
  readonly tags: readonly string[];
  readonly version: string;
}

/** Severity ordering, from least to most severe. */
const SEVERITY_RANK: Readonly<Record<Severity, number>> = {
  [Severity.Info]: 0,
  [Severity.Warning]: 1,
  [Severity.Error]: 2,
  [Severity.Critical]: 3,
};

/** Compares two severities from least to most severe. Stable across releases. */
export function compareSeverity(left: Severity, right: Severity): number {
  return SEVERITY_RANK[left] - SEVERITY_RANK[right];
}

/** Returns whether a severity meets or exceeds a threshold. */
export function isSeverityAtLeast(value: Severity, threshold: Severity): boolean {
  return SEVERITY_RANK[value] >= SEVERITY_RANK[threshold];
}

/** Parses a user-supplied severity name, returning undefined when unrecognized. */
export function parseSeverity(value: string): Severity | undefined {
  return SEVERITY_NAMES.has(value) ? (value as Severity) : undefined;
}

const SEVERITY_NAMES: ReadonlySet<string> = new Set(Object.values(Severity));
