import { describe, expect, it } from "vitest";
import { Geometry, LineString, Point, ZigZag } from "../../src/index";

describe("TWKB large coordinates", () => {
  it("round-trips the upstream large point", () => {
    const point = new Point(10000, 20000);
    const twkb = point.toTwkb();

    expect(twkb.toString("hex")).toBe("a10080a8d6b90780d0acf30e");
    expect(Geometry.parseTwkb(twkb)).toStrictEqual(point);
  });

  it("round-trips coordinates above the signed 32-bit range", () => {
    const point = new Point(100000, 200000);

    expect(Geometry.parseTwkb(point.toTwkb())).toStrictEqual(point);
  });

  it("round-trips negative coordinates above the signed 32-bit range", () => {
    const point = new Point(-100000, -200000);

    expect(Geometry.parseTwkb(point.toTwkb())).toStrictEqual(point);
  });

  it("round-trips a line string with large deltas", () => {
    const lineString = new LineString([
      new Point(100000, 200000),
      new Point(-100000, -200000),
      new Point(150000, 250000),
    ]);

    expect(Geometry.parseTwkb(lineString.toTwkb())).toStrictEqual(lineString);
  });
});

describe("ZigZag boundaries", () => {
  const values = [
    -4294967296, -2147483649, -2147483648, -2147483647, -2, -1, 0, 1, 2,
    2147483647, 2147483648, 4294967296,
  ];

  it.each(values)("round-trips %d", (value) => {
    expect(ZigZag.decode(ZigZag.encode(value))).toBe(value);
  });

  it("keeps the documented encoding", () => {
    expect(ZigZag.encode(-2)).toBe(3);
    expect(ZigZag.encode(-1)).toBe(1);
    expect(ZigZag.encode(0)).toBe(0);
    expect(ZigZag.encode(1)).toBe(2);
    expect(ZigZag.encode(2)).toBe(4);
  });

  it("rejects unsafe integers", () => {
    expect(() => ZigZag.encode(Number.MAX_SAFE_INTEGER)).toThrow(RangeError);
    expect(() => ZigZag.encode(1.5)).toThrow(RangeError);
    expect(() => ZigZag.decode(-1)).toThrow(RangeError);
  });
});
