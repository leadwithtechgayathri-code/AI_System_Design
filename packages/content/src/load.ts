/**
 * Reads and validates everything in content/. Node only (uses the file system).
 * Adding a problem is adding a file to content/problems/: no code changes.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import type { z } from "zod";
import { formatIssues } from "./format";
import { Catalogue } from "./schema/components";
import { Lesson } from "./schema/lesson";
import { Levels } from "./schema/levels";
import { Problem } from "./schema/problem";

export class ContentError extends Error {
  constructor(readonly lines: string[]) {
    super(`Invalid content:\n  ${lines.join("\n  ")}`);
    this.name = "ContentError";
  }
}

/**
 * Finds the content/ folder by walking up from the working directory.
 * Pages are prerendered at build time, so the deployed app never reads these files:
 * the comment stops Next's file tracing from bundling the whole repository.
 */
export function findContentDir(from = process.cwd()): string {
  let dir = resolve(/*turbopackIgnore: true*/ from);
  for (;;) {
    const candidate = join(dir, "content");
    if (existsSync(join(candidate, "components.json"))) return candidate;
    const parent = dirname(dir);
    if (parent === dir) throw new Error(`No content/components.json found above ${from}`);
    dir = parent;
  }
}

type Result<T> = { ok: true; value: T } | { ok: false; lines: string[] };

/** Parses one JSON file against a schema; never throws. */
export function readContentFile<S extends z.ZodType>(
  file: string,
  schema: S,
  label = file,
): Result<z.output<S>> {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    return { ok: false, lines: [`${label} → ${(err as Error).message}`] };
  }
  const parsed = schema.safeParse(raw);
  return parsed.success
    ? { ok: true, value: parsed.data }
    : { ok: false, lines: formatIssues(label, parsed.error) };
}

export type Content = {
  catalogue: Catalogue;
  levels: Levels;
  problems: Problem[];
  lessons: Lesson[];
};

/** Reads a folder with one JSON file per item, adding any faults to `lines`. */
function readFolder<S extends z.ZodType<{ id: string }>>(
  folder: string,
  schema: S,
  label: (f: string) => string,
  lines: string[],
): z.output<S>[] {
  const files = existsSync(folder)
    ? readdirSync(folder)
        .filter((f) => f.endsWith(".json"))
        .sort()
    : [];
  if (files.length === 0) lines.push(`${label(folder)} → no ${basename(folder, "s")} files found`);
  const items: z.output<S>[] = [];
  for (const name of files) {
    const file = join(folder, name);
    const result = readContentFile(file, schema, label(file));
    const expected = name.replace(/\.json$/, "");
    if (!result.ok) lines.push(...result.lines);
    else if (result.value.id !== expected) {
      lines.push(
        `${label(file)} → id: "${result.value.id}" must match the file name "${expected}"`,
      );
    } else items.push(result.value);
  }
  return items;
}

/** Validates every content file and reports all problems at once. */
export function checkContent(dir = findContentDir()): Result<Content> {
  const root = dirname(dir);
  const label = (f: string) => relative(root, f).replaceAll("\\", "/");
  const lines: string[] = [];

  const catFile = join(dir, "components.json");
  const catalogue = readContentFile(catFile, Catalogue, label(catFile));
  if (!catalogue.ok) lines.push(...catalogue.lines);

  const levelsFile = join(dir, "levels.json");
  const levels = readContentFile(levelsFile, Levels, label(levelsFile));
  if (!levels.ok) lines.push(...levels.lines);

  const problems = readFolder(join(dir, "problems"), Problem, label, lines);
  const lessons = readFolder(join(dir, "lessons"), Lesson, label, lines);
  // Only once every file is valid, so one broken problem is not reported again by its lesson.
  for (const l of lines.length ? [] : lessons) {
    if (l.problem && !problems.some((p) => p.id === l.problem && p.level === l.level)) {
      lines.push(`content/lessons/${l.id}.json → problem: no ${l.level} problem "${l.problem}"`);
    }
  }

  if (lines.length || !catalogue.ok || !levels.ok) return { ok: false, lines };
  return {
    ok: true,
    value: { catalogue: catalogue.value, levels: levels.value, problems, lessons },
  };
}

let cached: Content | undefined;

/** Loads all content, throwing a ContentError that lists every problem found. */
export function loadContent(dir?: string): Content {
  if (cached && !dir) return cached;
  const result = checkContent(dir);
  if (!result.ok) throw new ContentError(result.lines);
  if (!dir) cached = result.value;
  return result.value;
}

export function loadProblem(id: string, dir?: string): Problem {
  const problem = loadContent(dir).problems.find((p) => p.id === id);
  if (!problem) throw new Error(`No problem with id "${id}" in content/problems`);
  return problem;
}
