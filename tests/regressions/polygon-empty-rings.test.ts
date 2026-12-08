import { describe, expect, it } from "vitest";
import { Geometry, Point, Polygon } from "../../src/index";

describe("polygon with interior rings but no exterior ring", () => {
  it("serializes an empty exterior ring without overflowing", () => {
    const polygon = new Polygon([], [[new Point(1, 2)]]);

    expect(() => polygon.toWkb()).not.toThrow();
    expect(polygon.toWkb().toString("hex")).toBe("010300000000000000");
    expect(polygon.toWkt()).toBe("POLYGON EMPTY");
    expect(polygon.toGeoJSON()).toStrictEqual({
      type: "Polygon",
      coordinates: [],
    });
    expect(polygon.toTwkb().toString("hex")).toBe("a310");
  });

  it("round-trips the empty polygon", () => {
    const polygon = new Polygon([], [[new Point(1, 2)]]);
    const reparsed = Geometry.parse(polygon.toWkb()) as Polygon;

    expect(reparsed.exteriorRing).toStrictEqual([]);
    expect(reparsed.interiorRings).toStrictEqual([]);
  });
});
