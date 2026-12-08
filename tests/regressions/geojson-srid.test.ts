import { describe, expect, it } from "vitest";
import { Geometry, type GeometryCollection } from "../../src/index";
import { dimensionFixtures } from "../helpers/fixtures";

const pointGeoJSON = {
  type: "Point" as const,
  coordinates: [1, 2],
};

describe("GeoJSON SRID handling", () => {
  it("defaults to EPSG:4326", () => {
    expect(Geometry.parseGeoJSON(pointGeoJSON).srid).toBe(4326);
  });

  it("can disable the default SRID", () => {
    expect(Geometry.parseGeoJSON(pointGeoJSON, { srid: false }).srid).toBe(
      undefined,
    );
  });

  it("accepts a custom default SRID", () => {
    expect(Geometry.parseGeoJSON(pointGeoJSON, { srid: 3857 }).srid).toBe(3857);
  });

  it("parses short CRS names", () => {
    const geometry = Geometry.parseGeoJSON({
      ...pointGeoJSON,
      crs: {
        type: "name",
        properties: { name: "EPSG:4326" },
      },
    });

    expect(geometry.srid).toBe(4326);
  });

  it("parses long CRS names", () => {
    const geometry = Geometry.parseGeoJSON({
      ...pointGeoJSON,
      crs: {
        type: "name",
        properties: { name: "urn:ogc:def:crs:EPSG::4326" },
      },
    });

    expect(geometry.srid).toBe(4326);
  });

  it("rejects unsupported CRS names", () => {
    expect(() =>
      Geometry.parseGeoJSON({
        ...pointGeoJSON,
        crs: {
          type: "name",
          properties: { name: "TEST" },
        },
      }),
    ).toThrow(/Unsupported crs: TEST/);
  });

  it("serializes short and long CRS names", () => {
    const geometry = Geometry.parseGeoJSON(pointGeoJSON);

    expect(geometry.toGeoJSON({ shortCrs: true })).toStrictEqual({
      type: "Point",
      coordinates: [1, 2],
      crs: { type: "name", properties: { name: "EPSG:4326" } },
    });
    expect(geometry.toGeoJSON({ longCrs: true })).toStrictEqual({
      type: "Point",
      coordinates: [1, 2],
      crs: { type: "name", properties: { name: "urn:ogc:def:crs:EPSG::4326" } },
    });
  });

  it("does not add CRS without options", () => {
    expect(Geometry.parseGeoJSON(pointGeoJSON).toGeoJSON()).toStrictEqual({
      type: "Point",
      coordinates: [1, 2],
    });
  });

  it("sets the default SRID on the collection only", () => {
    const collection = Geometry.parseGeoJSON({
      type: "GeometryCollection",
      geometries: [pointGeoJSON],
    }) as GeometryCollection;

    expect(collection.srid).toBe(4326);
    expect(collection.geometries[0].srid).toBeUndefined();
  });

  it("rejects invalid coordinates", () => {
    expect(() =>
      Geometry.parseGeoJSON({ type: "Point", coordinates: [1] }),
    ).toThrow(/Invalid GeoJSON coordinates/);
    expect(() =>
      Geometry.parseGeoJSON({ type: "Point", coordinates: [NaN, 2] }),
    ).toThrow(/Invalid GeoJSON coordinates/);
    expect(() =>
      Geometry.parseGeoJSON({
        type: "Point",
        coordinates: ["1", "2"] as unknown as number[],
      }),
    ).toThrow(/Invalid GeoJSON coordinates/);
  });

  it("keeps an empty point empty", () => {
    expect(
      Geometry.parseGeoJSON({ type: "Point", coordinates: [] }).toWkt(),
    ).toBe("POINT EMPTY");
  });

  it("rejects unsupported GeoJSON objects", () => {
    expect(() =>
      Geometry.parseGeoJSON({
        type: "Feature",
        properties: {},
        geometry: pointGeoJSON,
      } as never),
    ).toThrow(/GeometryType Feature not supported/);
  });

  it("keeps the fixture GeoJSON round-trip stable", () => {
    const fixture = dimensionFixtures.ZM.point;

    expect(Geometry.parseGeoJSON(fixture.geoJSON).toGeoJSON()).toStrictEqual(
      fixture.geoJSON,
    );
  });

  it("preserves ZM positions from extended GeoJSON", () => {
    const geometry = Geometry.parseGeoJSON({
      type: "LineString",
      coordinates: [
        [1, 2, 3, 4],
        [5, 6, 7, 8],
      ],
    });

    expect(geometry.hasZ).toBe(true);
    expect(geometry.hasM).toBe(true);
    expect(geometry.toWkt()).toBe("LINESTRING ZM (1 2 3 4,5 6 7 8)");
    expect(geometry.toGeoJSON()).toStrictEqual({
      type: "LineString",
      coordinates: [
        [1, 2, 3],
        [5, 6, 7],
      ],
    });
  });
});
