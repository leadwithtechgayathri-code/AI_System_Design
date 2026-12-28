import { describe, expect, it } from "vitest";
import { wirePath } from "./curve";

describe("wirePath", () => {
  it("runs sideways to a target on the right, ending short of it", () => {
    expect(wirePath({ x: 0, y: 0 }, { x: 400, y: 0 })).toBe(
      "M162.0 32.0C277.5 32.0 277.5 32.0 393.0 32.0",
    );
  });

  it("runs sideways to the left", () => {
    expect(wirePath({ x: 400, y: 0 }, { x: 0, y: 0 })).toBe(
      "M398.0 32.0C282.5 32.0 282.5 32.0 167.0 32.0",
    );
  });

  it("runs downwards and upwards when the target is mostly above or below", () => {
    expect(wirePath({ x: 0, y: 0 }, { x: 0, y: 300 })).toBe(
      "M80.0 66.0C80.0 179.5 80.0 179.5 80.0 293.0",
    );
    expect(wirePath({ x: 0, y: 300 }, { x: 0, y: 0 })).toBe(
      "M80.0 298.0C80.0 184.5 80.0 184.5 80.0 71.0",
    );
  });

  it("keeps a minimum bend for close components and handles overlap", () => {
    expect(wirePath({ x: 0, y: 0 }, { x: 170, y: 0 })).toContain("C192.0");
    expect(wirePath({ x: 0, y: 0 }, { x: 0, y: 0 })).toMatch(/^M162\.0 32\.0/);
    expect(wirePath({ x: 0, y: 0 }, { x: 0, y: 70 })).toMatch(/^M80\.0 66\.0C80\.0 90\.0/);
  });
});
