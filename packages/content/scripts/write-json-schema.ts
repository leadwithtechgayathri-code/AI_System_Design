/**
 * Writes JSON Schema files next to the content so editors autocomplete and underline
 * mistakes while you write. Zod stays the source of truth: run `pnpm content:schema`
 * after changing a schema (a unit test fails if these files are out of date).
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { findContentDir } from "../src/load";
import { jsonSchemas } from "../src/json-schema";

const dir = join(findContentDir(), "schema");
for (const [name, schema] of Object.entries(jsonSchemas())) {
  writeFileSync(join(dir, name), schema);
  console.log(`wrote content/schema/${name}`);
}
