import { describe, expect, it } from "vitest";
import { Geometry, LineString, MultiPolygon, Point } from "../../src/index";

describe("large WKT inputs", () => {
  it("parses a MultiPolygon with 150000 coordinates", () => {
    const count = 150000;
    const coordinates: string[] = [];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * Math.PI;
      const x = -159.69 + Math.cos(angle) * 0.01;
      const y = 68.27 + Math.sin(angle) * 0.01;
      coordinates.push(`${x} ${y}`);
    }

    coordinates.push(coordinates[0]);

    const wkt = `MULTIPOLYGON(((${coordinates.join(",")})))`;
    const geometry = Geometry.parse(wkt) as MultiPolygon;

    expect(geometry).toBeInstanceOf(MultiPolygon);
    expect(geometry.polygons).toHaveLength(1);
    expect(geometry.polygons[0].exteriorRing).toHaveLength(count + 1);
  });

  it("parses a LineString with 150000 points", () => {
    const count = 150000;
    const coordinates: string[] = [];

    for (let i = 0; i < count; i++) coordinates.push(`${i} ${i + 1}`);

    const geometry = Geometry.parse(
      `LINESTRING(${coordinates.join(",")})`,
    ) as LineString;

    expect(geometry.points).toHaveLength(count);
  });

  it("serializes and parses a large TWKB line string", () => {
    const count = 10000;
    const points: Point[] = [];

    for (let i = 0; i < count; i++) points.push(new Point(i, i + 1));

    const lineString = new LineString(points);
    const reparsed = Geometry.parseTwkb(lineString.toTwkb()) as LineString;

    expect(reparsed.points).toHaveLength(count);
    expect(reparsed.points[count - 1].x).toBe(count - 1);
    expect(reparsed.points[count - 1].y).toBe(count);
  });
});
