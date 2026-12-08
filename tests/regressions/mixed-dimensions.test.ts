import { describe, expect, it } from "vitest";
import { Geometry, MultiPoint, Point } from "../../src/index";

describe("mixed-dimension WKB serialization", () => {
  it("sizes each MultiPoint child from its own dimensions", () => {
    const multiPoint = new MultiPoint([Point.Z(1, 2, 3), new Point(4, 5)]);
    const reparsed = Geometry.parse(multiPoint.toWkb()) as MultiPoint;

    expect(reparsed.points).toHaveLength(2);
    expect(reparsed.points[0]).toStrictEqual(Point.Z(1, 2, 3));
    expect(reparsed.points[1]).toStrictEqual(new Point(4, 5));
  });
});
