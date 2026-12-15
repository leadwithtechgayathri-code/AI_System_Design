import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findContentDir } from "../src/load";

export const REAL = findContentDir();

type Json = Record<string, unknown>;

/** Copies content/ to a temp folder, lets a test break one file, returns the copy's path. */
export function brokenCopy(file: string, mutate: (json: Json) => void | string): string {
  const root = mkdtempSync(join(tmpdir(), "lab-content-"));
  const dir = join(root, "content");
  cpSync(REAL, dir, { recursive: true });
  const path = join(dir, file);
  const json = JSON.parse(readFileSync(path, "utf8")) as Json;
  const replaced = mutate(json);
  writeFileSync(path, typeof replaced === "string" ? replaced : JSON.stringify(json));
  return dir;
}

/** Walks a JSON path like ["rubric", 0, "max"] and returns the parent and key. */
export function at(
  json: Json,
  path: (string | number)[],
): [Record<string | number, unknown>, string | number] {
  let node = json as Record<string | number, unknown>;
  for (const key of path.slice(0, -1)) node = node[key] as Record<string | number, unknown>;
  return [node, path[path.length - 1]!];
}

export function set(json: Json, path: (string | number)[], value: unknown) {
  const [parent, key] = at(json, path);
  parent[key] = value;
}

export function remove(json: Json, path: (string | number)[]) {
  const [parent, key] = at(json, path);
  delete parent[key];
}
