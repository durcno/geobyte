import { readFileSync } from "node:fs";
import type { GeoJSON } from "geojson";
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

export interface FixtureCase {
  geometry: string;
  wkbGeometry?: string | null;
  geoJSONGeometry?: string | null;
  wkt: string;
  wkb: string;
  ewkb: string;
  wkbXdr: string;
  ewkbXdr: string;
  ewkbNoSrid: string;
  ewkbXdrNoSrid: string;
  twkb: string;
  geoJSON: GeoJSON.Geometry;
}

export type FixtureData = Record<string, FixtureCase>;
export type DimensionKey = "2D" | "Z" | "M" | "ZM";

const fixtureUrl = new URL("../fixtures/", import.meta.url);

function loadFixture<T>(name: string): T {
  return JSON.parse(readFileSync(new URL(name, fixtureUrl), "utf8")) as T;
}

export const dimensionFixtures: Record<DimensionKey, FixtureData> = {
  "2D": loadFixture<FixtureData>("testdata.json"),
  Z: loadFixture<FixtureData>("testdataZ.json"),
  M: loadFixture<FixtureData>("testdataM.json"),
  ZM: loadFixture<FixtureData>("testdataZM.json"),
};

export const issueFixtures =
  loadFixture<Record<string, { geometry: string; wkt: string }>>(
    "issuetestdata.json",
  );

const geometryClasses = {
  Geometry,
  Point,
  LineString,
  Polygon,
  MultiPoint,
  MultiLineString,
  MultiPolygon,
  GeometryCollection,
};

const staticFactoryPattern =
  /new (Point|LineString|Polygon|MultiPoint|MultiLineString|MultiPolygon|GeometryCollection)\.(Z|M|ZM)\(/g;

export function buildGeometry(expression: string): Geometry {
  const normalized = expression.replace(
    staticFactoryPattern,
    (_match, className: string, factory: string) => `${className}.${factory}(`,
  );

  const construct = new Function(
    ...Object.keys(geometryClasses),
    `"use strict"; return (${normalized});`,
  ) as (...args: unknown[]) => Geometry;

  return construct(...Object.values(geometryClasses));
}

export function expectedWkbGeometry(fixture: FixtureCase): Geometry {
  return buildGeometry(fixture.wkbGeometry ?? fixture.geometry);
}

export function expectedGeoJSONGeometry(fixture: FixtureCase): Geometry {
  return buildGeometry(fixture.geoJSONGeometry ?? fixture.geometry);
}

export function expectedGeometry(fixture: FixtureCase): Geometry {
  return buildGeometry(fixture.geometry);
}

export function fromHex(hex: string): Buffer {
  return Buffer.from(hex, "hex");
}

export function caseEntries(
  fixtures: FixtureData,
): Array<[string, FixtureCase]> {
  return Object.entries(fixtures);
}

export function allFixtureEntries(): Array<
  [DimensionKey, string, FixtureCase]
> {
  const entries: Array<[DimensionKey, string, FixtureCase]> = [];

  for (const dimension of Object.keys(dimensionFixtures) as DimensionKey[])
    for (const [caseName, fixture] of caseEntries(dimensionFixtures[dimension]))
      entries.push([dimension, caseName, fixture]);

  return entries;
}
