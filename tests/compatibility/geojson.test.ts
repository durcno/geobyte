import { describe, expect, it } from "vitest";
import { Geometry, Point } from "../../src/index";

describe("GeoJSON CRS", () => {
  it("includes a short CRS when parsing", () => {
    const point = new Point(1, 2);
    point.srid = 4326;

    expect(
      Geometry.parseGeoJSON({
        type: "Point",
        crs: {
          type: "name",
          properties: { name: "EPSG:4326" },
        },
        coordinates: [1, 2],
      }),
    ).toStrictEqual(point);
  });

  it("includes a long CRS when parsing", () => {
    const point = new Point(1, 2);
    point.srid = 4326;

    expect(
      Geometry.parseGeoJSON({
        type: "Point",
        crs: {
          type: "name",
          properties: { name: "urn:ogc:def:crs:EPSG::4326" },
        },
        coordinates: [1, 2],
      }),
    ).toStrictEqual(point);
  });

  it("includes a short CRS when serializing", () => {
    const point = new Point(1, 2);
    point.srid = 4326;

    expect(point.toGeoJSON({ shortCrs: true })).toStrictEqual({
      type: "Point",
      crs: {
        type: "name",
        properties: { name: "EPSG:4326" },
      },
      coordinates: [1, 2],
    });
  });

  it("includes a long CRS when serializing", () => {
    const point = new Point(1, 2);
    point.srid = 4326;

    expect(point.toGeoJSON({ longCrs: true })).toStrictEqual({
      type: "Point",
      crs: {
        type: "name",
        properties: { name: "urn:ogc:def:crs:EPSG::4326" },
      },
      coordinates: [1, 2],
    });
  });

  it("omits CRS without options", () => {
    const point = new Point(1, 2);
    point.srid = 4326;

    expect(point.toGeoJSON()).toStrictEqual({
      type: "Point",
      coordinates: [1, 2],
    });
  });

  it("omits CRS with empty options", () => {
    const point = new Point(1, 2);
    point.srid = 4326;

    expect(point.toGeoJSON({})).toStrictEqual({
      type: "Point",
      coordinates: [1, 2],
    });
  });
});
