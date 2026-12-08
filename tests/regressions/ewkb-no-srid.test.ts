import { describe, expect, it } from "vitest";
import { Geometry, Point } from "../../src/index";
import { allFixtureEntries, fromHex } from "../helpers/fixtures";

describe("EWKB without SRID", () => {
  for (const [dimension, caseName, fixture] of allFixtureEntries()) {
    it(`round-trips ${dimension} / ${caseName}`, () => {
      const original = Geometry.parse(fromHex(fixture.ewkbNoSrid));
      const reparsed = Geometry.parse(original.toEwkb());

      original.srid = 0;

      expect(reparsed).toStrictEqual(original);
    });
  }

  it("produces a valid EWKB for a Z point without an SRID", () => {
    const point = Point.Z(1, 2, 3);
    const reparsed = Geometry.parse(point.toEwkb()) as Point;

    expect(reparsed.x).toBe(1);
    expect(reparsed.y).toBe(2);
    expect(reparsed.z).toBe(3);
    expect(reparsed.hasZ).toBe(true);
    expect(reparsed.srid).toBe(0);
  });

  it("uses SRID 0 in EWKT when no SRID is set", () => {
    expect(new Point(1, 2).toEwkt()).toBe("SRID=0;POINT(1 2)");
  });
});
