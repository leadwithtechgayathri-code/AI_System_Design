import { describe, expect, it } from "vitest";
import { THEMES } from "./index";

describe("ui", () => {
  it("supports light and dark themes", () => {
    expect(THEMES).toEqual(["light", "dark"]);
  });
});
