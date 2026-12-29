import { describe, expect, it } from "vitest";
import { parseProgress, withPass } from "./progress";

describe("saved progress", () => {
  it("reads what was saved", () => {
    const p = withPass({}, "slow", "L1", 93);
    expect(parseProgress(JSON.stringify(p))).toEqual({ slow: { level: "L1", best: 93 } });
  });
  it("keeps the best score", () => {
    const p = withPass(withPass({}, "slow", "L1", 93), "slow", "L1", 75);
    expect(p.slow!.best).toBe(93);
  });
  it("ignores missing, broken or unexpected data", () => {
    for (const bad of [null, "", "{", "null", "3", '{"a":null}', '{"a":{"level":1,"best":2}}'])
      expect(parseProgress(bad)).toEqual({});
  });
});
