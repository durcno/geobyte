import { describe, expect, it } from "vitest";
import {
  Geometry,
  GeometryCollection,
  LineString,
  MultiLineString,
  MultiPoint,
  MultiPolygon,
  Point,
  Polygon,
} from "../../src/index";

const issueBuffer = Buffer.from(
  "pgQC9gGQBwEF5PK8Aqi6ygTyCa8C5AOKB4sKjgLJA+cGAQUAAPIJrwLkA4oHiwqOAskD5wY=",
  "base64",
);

describe("TWKB id lists", () => {
  it("parses a PostGIS geometry array with ids", () => {
    const geometry = Geometry.parseTwkb(issueBuffer);

    expect(geometry).toBeInstanceOf(MultiPolygon);

    const multiPolygon = geometry as MultiPolygon;

    expect(multiPolygon.ids).toStrictEqual([123, 456]);
    expect(multiPolygon.polygons).toHaveLength(2);
    expect(multiPolygon.polygons[0].exteriorRing).toHaveLength(5);
    expect(multiPolygon.polygons[1].exteriorRing).toHaveLength(5);
    expect(multiPolygon.polygons[0].exteriorRing[0].x).toBeCloseTo(25.96018, 5);
    expect(multiPolygon.polygons[0].exteriorRing[0].y).toBeCloseTo(48.04244, 5);
  });

  it("round-trips ids through TWKB", () => {
    const multiPolygon = Geometry.parseTwkb(issueBuffer) as MultiPolygon;
    const reparsed = Geometry.parseTwkb(multiPolygon.toTwkb()) as MultiPolygon;

    expect(reparsed.ids).toStrictEqual([123, 456]);
    expect(reparsed.polygons).toHaveLength(2);
    expect(reparsed.polygons[0].exteriorRing).toHaveLength(5);
    expect(reparsed.polygons[0].exteriorRing[0].x).toBeCloseTo(25.96018, 5);
  });

  it("round-trips ids on every collection type", () => {
    const ids = [-5, 7];
    const ring = [
      new Point(1, 2),
      new Point(3, 4),
      new Point(5, 6),
      new Point(1, 2),
    ];

    const multiPoint = new MultiPoint(
      [new Point(1, 2), new Point(3, 4)],
      undefined,
      ids,
    );
    const multiLineString = new MultiLineString(
      [
        new LineString([new Point(1, 2), new Point(3, 4)]),
        new LineString([new Point(5, 6), new Point(7, 8)]),
      ],
      undefined,
      ids,
    );
    const multiPolygon = new MultiPolygon(
      [new Polygon([...ring]), new Polygon([...ring])],
      undefined,
      ids,
    );
    const collection = new GeometryCollection(
      [new Point(1, 2), new Point(3, 4)],
      undefined,
      ids,
    );

    expect(
      (Geometry.parseTwkb(multiPoint.toTwkb()) as MultiPoint).ids,
    ).toStrictEqual(ids);
    expect(
      (Geometry.parseTwkb(multiLineString.toTwkb()) as MultiLineString).ids,
    ).toStrictEqual(ids);
    expect(
      (Geometry.parseTwkb(multiPolygon.toTwkb()) as MultiPolygon).ids,
    ).toStrictEqual(ids);
    expect(
      (Geometry.parseTwkb(collection.toTwkb()) as GeometryCollection).ids,
    ).toStrictEqual(ids);
  });

  it("rejects an id list that does not match the sub-geometry count", () => {
    const multiPoint = new MultiPoint([new Point(1, 2)], undefined, [1, 2]);

    expect(() => multiPoint.toTwkb()).toThrow(/id list length/);
  });
});
