import { describe, expect, it } from "vitest";
import { Geometry, Point } from "../../src/index";

describe("TWKB precision", () => {
  it("rounds xy coordinates at the requested precision", () => {
    const point = new Point(1.239, 5.678);
    const parsed = Geometry.parseTwkb(point.toTwkb({ precision: 2 })) as Point;

    expect(parsed.x).toBe(1.24);
    expect(parsed.y).toBe(5.68);
  });

  it("supports negative xy precision", () => {
    const point = new Point(123.4, 56.7);
    const parsed = Geometry.parseTwkb(point.toTwkb({ precision: -1 })) as Point;

    expect(parsed.x).toBe(120);
    expect(parsed.y).toBe(60);
  });

  it("rounds z coordinates with a separate precision", () => {
    const point = Point.Z(1, 2, 1.234);
    const twkb = point.toTwkb({ zPrecision: 2 });
    const parsed = Geometry.parseTwkb(twkb) as Point;

    expect(twkb[2]).toBe(0x09);
    expect(parsed.z).toBe(1.23);
  });

  it("rounds m coordinates with a separate precision", () => {
    const point = Point.M(1, 2, 1.234);
    const twkb = point.toTwkb({ mPrecision: 2 });
    const parsed = Geometry.parseTwkb(twkb) as Point;

    expect(twkb[2]).toBe(0x42);
    expect(parsed.m).toBe(1.23);
  });

  it("writes combined z and m precision", () => {
    const point = Point.ZM(1, 2, 1.234, 5.678);
    const twkb = point.toTwkb({ zPrecision: 2, mPrecision: 2 });
    const parsed = Geometry.parseTwkb(twkb) as Point;

    expect(twkb[2]).toBe(0x4b);
    expect(parsed.z).toBe(1.23);
    expect(parsed.m).toBe(5.68);
  });

  it("keeps the default output unchanged", () => {
    expect(new Point(1, 2).toTwkb().toString("hex")).toBe("a100c09a0c80b518");
  });

  it("rejects out-of-range precision values", () => {
    const point = new Point(1, 2);

    expect(() => point.toTwkb({ precision: 8 })).toThrow(RangeError);
    expect(() => point.toTwkb({ precision: -9 })).toThrow(RangeError);
    expect(() => point.toTwkb({ zPrecision: -1 })).toThrow(RangeError);
    expect(() => point.toTwkb({ mPrecision: 8 })).toThrow(RangeError);
    expect(() => point.toTwkb({ precision: 1.5 })).toThrow(RangeError);
  });
});
