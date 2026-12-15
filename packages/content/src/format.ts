import type { z } from "zod";

/** Turns a path like ["targets", 1, "value"] into "targets[1].value". */
export function formatPath(path: readonly PropertyKey[]): string {
  return path
    .map((key, i) => (typeof key === "number" ? `[${key}]` : `${i === 0 ? "" : "."}${String(key)}`))
    .join("");
}

/** One readable line per problem: "file → path: message". */
export function formatIssues(file: string, error: z.ZodError): string[] {
  return error.issues.map((i) => {
    const where = formatPath(i.path);
    return `${file} → ${where || "(top level)"}: ${i.message}`;
  });
}
