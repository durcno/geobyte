import { describe, expect, it } from "vitest";
import { Geometry, Point } from "../../src/index";

describe("strict WKT validation", () => {
  it("rejects non-numeric coordinates", () => {
    expect(() => Geometry.parse("POINT(a b)")).toThrow(
      /Invalid coordinate value/,
    );
    expect(() => Geometry.parse("POINT(1 abc)")).toThrow(
      /Invalid coordinate value/,
    );
    expect(() => Geometry.parse("POINT(1 2 nope)")).toThrow(
      /Invalid coordinate value/,
    );
    expect(() => Geometry.parse("POINT(1e999 2)")).toThrow(
      /Invalid coordinate value/,
    );
    expect(() => Geometry.parse("POINT(. 2)")).toThrow(
      /Invalid coordinate value/,
    );
  });

  it("rejects trailing input", () => {
    expect(() => Geometry.parse("POINT(1 2)junk")).toThrow(
      /Unexpected trailing characters/,
    );
    expect(() => Geometry.parse("POINT(1 2);")).toThrow(
      /Unexpected trailing characters/,
    );
    expect(() => Geometry.parse("POINT(1 2) POINT(3 4)")).toThrow(
      /Unexpected trailing characters/,
    );
  });

  it("allows surrounding whitespace", () => {
    expect(Geometry.parse("  POINT( 1   2 )  \n\t")).toStrictEqual(
      new Point(1, 2),
    );
  });

  it("accepts tabs and newlines between coordinates", () => {
    expect(Geometry.parse("LINESTRING(1 2,\n\t3 4)").toWkt()).toBe(
      "LINESTRING(1 2,3 4)",
    );
  });

  it("parses keywords case-insensitively", () => {
    expect(Geometry.parse("point(1 2)")).toStrictEqual(new Point(1, 2));
    expect(Geometry.parse("point z (1 2 3)")).toStrictEqual(Point.Z(1, 2, 3));
    expect(Geometry.parse("PointZm(1 2 3 4)")).toStrictEqual(
      Point.ZM(1, 2, 3, 4),
    );
    expect(Geometry.parse("geometrycollection empty").toWkt()).toBe(
      "GEOMETRYCOLLECTION EMPTY",
    );
  });

  it("parses lowercase EWKT", () => {
    expect(Geometry.parse("srid=4326;point(1 2)")).toStrictEqual(
      new Point(1, 2, undefined, undefined, 4326),
    );
  });

  it("rejects malformed geometry structure", () => {
    expect(() => Geometry.parse("TEST")).toThrow(/Expected geometry type/);
    expect(() => Geometry.parse("POINT)")).toThrow(/Expected group start/);
    expect(() => Geometry.parse("POINT(1 2")).toThrow(/Expected group end/);
    expect(() => Geometry.parse("POINT(1)")).toThrow(/Expected coordinates/);
    expect(() => Geometry.parse("")).toThrow(/Expected geometry type/);
  });

  it("handles nested collections without reporting trailing input", () => {
    expect(
      Geometry.parse(
        "GEOMETRYCOLLECTION(\n POINT(1 2),\n LINESTRING(3 4,5 6)\n)",
      ).toWkt(),
    ).toBe("GEOMETRYCOLLECTION(POINT(1 2),LINESTRING(3 4,5 6))");
  });
});
