import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blend, contrastRatio, luminance, parseHex } from "./contrast";
import { COLOR_TOKENS, CONTRAST_PAIRS, THEMES, colors } from "./tokens";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

describe("contrast helpers", () => {
  it("gives 21:1 for black on white and 1:1 for equal colours", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#2d3277", "#2d3277")).toBe(1);
  });
  it("handles the low-channel branch of luminance", () => {
    expect(luminance("#010101")).toBeCloseTo(1 / 255 / 12.92, 8);
  });
  it("rejects malformed colours", () => {
    expect(() => parseHex("#fff")).toThrow(/#rrggbb/);
  });
  it("blends a translucent colour over a background", () => {
    expect(blend("#ffffff", "#000000", 0.5)).toBe("#808080");
  });
});

describe("tokens.css", () => {
  it.each(COLOR_TOKENS)("declares --%s with the light and dark values from tokens.ts", (token) => {
    const light = colors.light[token];
    const dark = colors.dark[token];
    expect(css).toContain(`--${token}: light-dark(${light}, ${dark});`);
  });
});

describe("WCAG 2.1 AA contrast", () => {
  for (const theme of THEMES) {
    it.each(CONTRAST_PAIRS)(`${theme}: $fg on $bg ($use)`, ({ fg, bg, min }) => {
      expect(contrastRatio(colors[theme][fg], colors[theme][bg])).toBeGreaterThanOrEqual(min);
    });

    it(`${theme}: header progress steps stay readable`, () => {
      const head = colors[theme].head;
      const onHead = colors[theme]["on-head"];
      // Upcoming steps: on-head at 75% opacity. Current step: on-head on a 16% pill.
      expect(contrastRatio(blend(onHead, head, 0.75), head)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(onHead, blend(onHead, head, 0.16))).toBeGreaterThanOrEqual(4.5);
    });
  }
});
