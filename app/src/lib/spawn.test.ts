import { describe, expect, it } from "vitest";
import { radialChildSpawn } from "./spawn";

describe("radial child placement", () => {
  it("places the first child above the parent", () => {
    const first = radialChildSpawn(100, 100, 0);
    expect(first.x).toBeCloseTo(100, 2);
    expect(first.y).toBeCloseTo(-10, 2);
  });

  it("advances clockwise for each existing child", () => {
    const second = radialChildSpawn(100, 100, 1);
    expect(second.x).toBeCloseTo(206.07, 2);
    expect(second.y).toBeCloseTo(22.22, 2);

    const third = radialChildSpawn(100, 100, 2);
    expect(third.x).toBeCloseTo(250, 2);
    expect(third.y).toBeCloseTo(100, 2);
  });
});
