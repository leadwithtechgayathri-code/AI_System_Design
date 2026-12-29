import { checkContent, findContentDir } from "../src/load";

const result = checkContent(findContentDir());
if (result.ok) {
  const { problems, lessons } = result.value;
  console.log(
    `✓ Content is valid: components, levels, ${lessons.length} lesson(s) and ${problems.length} problem(s)`,
  );
  for (const p of problems) console.log(`  · ${p.id} (${p.level}, ${p.type})`);
} else {
  console.error(`✕ Content has ${result.lines.length} problem(s):`);
  for (const line of result.lines) console.error(`  ${line}`);
  process.exit(1);
}
