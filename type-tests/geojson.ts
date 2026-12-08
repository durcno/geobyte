import type { GeoJSON } from "geojson";
import {
  type GeoJSONWithCrs,
  GeometryCollection,
  LineString,
  MultiLineString,
  MultiPoint,
  MultiPolygon,
  Point,
  Polygon,
} from "../src/index";
import type { Equal, Expect } from "./utils";

const point = new Point(1, 2).toGeoJSON();
type PointResult = Expect<Equal<typeof point, GeoJSONWithCrs<GeoJSON.Point>>>;

const lineString = new LineString([new Point(1, 2)]).toGeoJSON();
type LineStringResult = Expect<
  Equal<typeof lineString, GeoJSONWithCrs<GeoJSON.LineString>>
>;

const polygon = new Polygon([new Point(1, 2)]).toGeoJSON();
type PolygonResult = Expect<
  Equal<typeof polygon, GeoJSONWithCrs<GeoJSON.Polygon>>
>;

const multiPoint = new MultiPoint([new Point(1, 2)]).toGeoJSON();
type MultiPointResult = Expect<
  Equal<typeof multiPoint, GeoJSONWithCrs<GeoJSON.MultiPoint>>
>;

const multiLineString = new MultiLineString([
  new LineString([new Point(1, 2)]),
]).toGeoJSON();
type MultiLineStringResult = Expect<
  Equal<typeof multiLineString, GeoJSONWithCrs<GeoJSON.MultiLineString>>
>;

const multiPolygon = new MultiPolygon([
  new Polygon([new Point(1, 2)]),
]).toGeoJSON();
type MultiPolygonResult = Expect<
  Equal<typeof multiPolygon, GeoJSONWithCrs<GeoJSON.MultiPolygon>>
>;

const collection = new GeometryCollection([new Point(1, 2)]).toGeoJSON();
type CollectionResult = Expect<
  Equal<typeof collection, GeoJSONWithCrs<GeoJSON.GeometryCollection>>
>;

const crs = point.crs;
type CrsResult = Expect<
  Equal<typeof crs, GeoJSONWithCrs<GeoJSON.Point>["crs"]>
>;
