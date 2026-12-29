import { z } from "zod";
import { Catalogue } from "./schema/components";
import { Lesson } from "./schema/lesson";
import { Levels } from "./schema/levels";
import { Problem } from "./schema/problem";

const NOTE =
  "Generated from the Zod schemas in packages/content by `pnpm content:schema`. Do not edit by hand.";

function render(title: string, schema: z.ZodType): string {
  const json = z.toJSONSchema(schema, { io: "input", unrepresentable: "any", cycles: "ref" });
  return JSON.stringify({ title, $comment: NOTE, ...json }, null, 2) + "\n";
}

/** File name → JSON Schema text, for every content file type. */
export function jsonSchemas(): Record<string, string> {
  return {
    "components.schema.json": render("Component catalogue", Catalogue),
    "lesson.schema.json": render("Lesson", Lesson),
    "levels.schema.json": render("Levels", Levels),
    "problem.schema.json": render("Problem", Problem),
  };
}
