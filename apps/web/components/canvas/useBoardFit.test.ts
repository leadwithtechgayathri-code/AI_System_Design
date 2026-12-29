import { describe, expect, it } from "vitest";
import { fitBoard } from "./useBoardFit";

describe("fitBoard", () => {
  it("fits a laptop canvas, centred, up to 120%", () => {
    expect(fitBoard(960, 520, false)).toEqual({
      zoom: 1,
      width: 960,
      height: 520,
      x: 0,
      y: 0,
      narrow: false,
    });
    expect(fitBoard(2000, 2000, false).zoom).toBe(1.2);
    expect(fitBoard(1200, 520, false)).toMatchObject({ zoom: 1, x: 120 });
  });

  it("never goes below 65% on a laptop, scrolling instead", () => {
    expect(fitBoard(600, 520, false)).toMatchObject({ zoom: 0.65, width: 624, x: 0 });
  });

  it("uses the full width on a phone, never below 75%", () => {
    expect(fitBoard(900, 300, true)).toMatchObject({ zoom: 900 / 960, width: 900, y: 8 });
    const phone = fitBoard(390, 300, true);
    expect(phone).toMatchObject({ zoom: 0.75, width: 720, height: 406, x: 0 });
  });
});
