import { describe, expect, it } from "vitest";
import {
  Geometry,
  type GeometryCollection,
  LineString,
  type Point,
  type Polygon,
} from "../../src/index";

const issueLineString =
  "LINESTRING(18.6233900000 -33.8963590000 0, 18.6234010000 -33.8966330000 0, 18.6234090000 -33.8967650000 0, 18.6234420000 -33.8973360000 0, 18.6234490000 -33.8974650000 0, 18.6234790000 -33.8980180000 0, 18.6234860000 -33.8981470000 0, 18.6235040000 -33.8985640000 0)";

describe("implicit Z WKT", () => {
  it("parses a three-dimensional line string without a Z marker", () => {
    const geometry = Geometry.parse(issueLineString) as LineString;

    expect(geometry).toBeInstanceOf(LineString);
    expect(geometry.hasZ).toBe(true);
    expect(geometry.hasM).toBe(false);
    expect(geometry.points).toHaveLength(8);
    expect(geometry.points[0].z).toBe(0);
    expect(geometry.toWkt()).toMatch(
      /^LINESTRING Z \(18\.62339 -33\.896359 0,/,
    );
    expect(geometry.points.every((point) => point.z === 0)).toBe(true);
  });

  it("parses a three-dimensional point without a Z marker", () => {
    const point = Geometry.parse("POINT(1 2 3)") as Point;

    expect(point.hasZ).toBe(true);
    expect(point.hasM).toBe(false);
    expect(point.toWkt()).toBe("POINT Z (1 2 3)");
  });

  it("parses a three-dimensional polygon without a Z marker", () => {
    const polygon = Geometry.parse("POLYGON((1 2 3,4 5 6,1 2 3))") as Polygon;

    expect(polygon.hasZ).toBe(true);
    expect(polygon.toWkt()).toBe("POLYGON Z ((1 2 3,4 5 6,1 2 3))");
  });

  it("parses four-dimensional coordinates as ZM", () => {
    const point = Geometry.parse("POINT(1 2 3 4)") as Point;

    expect(point.hasZ).toBe(true);
    expect(point.hasM).toBe(true);
    expect(point.toWkt()).toBe("POINT ZM (1 2 3 4)");
  });

  it("propagates the inferred dimension to geometry collections", () => {
    const collection = Geometry.parse(
      "GEOMETRYCOLLECTION(POINT(1 2 3))",
    ) as GeometryCollection;

    expect(collection.hasZ).toBe(true);
    expect(collection.geometries[0].hasZ).toBe(true);
    expect(collection.toWkt()).toBe("GEOMETRYCOLLECTION Z (POINT Z (1 2 3))");
  });

  it("keeps explicit dimensions when they are present", () => {
    const point = Geometry.parse("POINT Z (1 2 3)") as Point;

    expect(point.hasZ).toBe(true);
    expect(point.toWkt()).toBe("POINT Z (1 2 3)");
  });

  it("fails when coordinates have inconsistent dimensions", () => {
    expect(() => Geometry.parse("LINESTRING(1 2 3,4 5)")).toThrow(
      /Expected coordinates/,
    );
  });
});
