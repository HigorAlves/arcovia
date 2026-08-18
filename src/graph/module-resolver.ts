import { posix } from "node:path";

import type { Module } from "../domain/index.js";

const MODULE_INDEX = new WeakMap<readonly Module[], ReadonlyMap<string, Module>>();

const EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs"] as const;

/** TypeScript source extensions a NodeNext specifier extension may actually refer to. */
const NODE_NEXT_REWRITES: Readonly<Record<string, readonly string[]>> = {
  ".cjs": [".cts"],
  ".js": [".ts", ".tsx"],
  ".jsx": [".tsx"],
  ".mjs": [".mts"],
};

/** Resolves Arcovia's supported project-local import spellings to a parsed module. */
export function resolveLocalModule(
  source: string,
  sourcePath: string,
  modules: readonly Module[],
): Module | undefined {
  if (source.startsWith(".")) {
    const index = moduleIndex(modules);
    for (const candidate of relativeCandidates(source, sourcePath)) {
      const module = index.get(candidate);
      if (module !== undefined) return module;
    }
    return undefined;
  }

  if (!source.startsWith("@/")) return undefined;

  const normalizedAlias = `src/${source.slice(2)}`;
  const aliasMatches = modules.filter(
    (module) =>
      stripExtension(module.path) === normalizedAlias ||
      stripExtension(module.path).endsWith(`/${normalizedAlias}`),
  );
  return aliasMatches.length === 1 ? aliasMatches[0] : undefined;
}

/**
 * Candidate module paths for a relative specifier, most specific first.
 *
 * Order is significant: callers take the first match, so a specifier that names a
 * real file on disk always wins over a NodeNext rewrite of the same name.
 */
function relativeCandidates(source: string, sourcePath: string): readonly string[] {
  const base = posix.normalize(posix.join(posix.dirname(sourcePath), source));
  return [
    base,
    ...EXTENSIONS.map((extension) => `${base}${extension}`),
    ...EXTENSIONS.map((extension) => `${base}/index${extension}`),
    ...nodeNextCandidates(base),
  ];
}

/**
 * Paths a NodeNext specifier may refer to.
 *
 * TypeScript projects using "moduleResolution": "nodenext" spell an import of a
 * .ts/.tsx source file with the .js extension it compiles to, so the specifier
 * never matches the source path Arcovia records for the module.
 */
function nodeNextCandidates(base: string): readonly string[] {
  const match = /\.[cm]?jsx?$/u.exec(base);
  if (match === null) return [];
  const stem = base.slice(0, -match[0].length);
  const rewrites = NODE_NEXT_REWRITES[match[0]] ?? [];
  return [
    ...rewrites.map((extension) => `${stem}${extension}`),
    ...rewrites.map((extension) => `${stem}/index${extension}`),
  ];
}

/** Indexes modules by path so resolution does not rescan the model per import. */
function moduleIndex(modules: readonly Module[]): ReadonlyMap<string, Module> {
  const cached = MODULE_INDEX.get(modules);
  if (cached !== undefined) return cached;

  const index = new Map<string, Module>();
  for (const module of modules) if (!index.has(module.path)) index.set(module.path, module);
  MODULE_INDEX.set(modules, index);
  return index;
}

function stripExtension(path: string): string {
  return path.replace(/\.(?:[cm]?[jt]sx?)$/u, "");
}
