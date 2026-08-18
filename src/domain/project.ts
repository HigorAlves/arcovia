import type { FrameworkType, PackageManager, WorkspaceType } from "./framework.js";
import type { ProjectFile } from "./project-file.js";

/** Summary statistics collected while discovering a project. */
export interface ProjectMetadata {
  /** Design system detected for the project's UI layer, when one is in use. */
  readonly designSystem?: string;
  readonly directories: number;
  /** Whether the project has Storybook configured. */
  readonly hasStorybook?: boolean;
  readonly hiddenFiles: number;
  readonly ignoredFiles: number;
  readonly largestFile?: {
    readonly path: string;
    readonly size: number;
  };
  readonly scanDuration: number;
  readonly skippedFiles: number;
  readonly sourceFiles: number;
  /** Number of *.stories.* files discovered, whether or not they were scanned. */
  readonly storyFiles?: number;
  readonly totalFiles: number;
  readonly workspacePackages: number;
}

/** A project discovered by Arcovia's scanner. */
export interface Project {
  readonly files: readonly ProjectFile[];
  readonly framework: FrameworkType;
  readonly id: string;
  readonly metadata: ProjectMetadata;
  readonly name: string;
  readonly packageManager: PackageManager;
  readonly root: string;
  readonly workspace: WorkspaceType;
}
