import type { GeoJSON } from "geojson";
import {
  type GeoJSONWithCrs,
  Geometry,
  MultiPoint,
  Point,
  Types,
} from "../src/index";
import type { Equal, Expect } from "./utils";

const wkt = Geometry.parse("POINT(1 2)");
type ParseResult = Expect<Equal<typeof wkt, Geometry>>;

const wkb = Geometry.parse(
  Buffer.from("0101000000000000000000f03f0000000000000040", "hex"),
);
type ParseWkbResult = Expect<Equal<typeof wkb, Geometry>>;

const uint8Array = new Uint8Array(0);
Geometry.parse(uint8Array);
Geometry.parseTwkb(uint8Array);
Geometry.parseGeoJSON({ type: "Point", coordinates: [1, 2] });
Geometry.parseGeoJSON({ type: "Point", coordinates: [1, 2] }, { srid: false });
Geometry.parseGeoJSON({ type: "Point", coordinates: [1, 2] }, { srid: 3857 });

// @ts-expect-error: parse does not accept numbers
Geometry.parse(1);
// @ts-expect-error: parse does not accept ArrayBuffer
Geometry.parse(new ArrayBuffer(1));
// @ts-expect-error: parseTwkb does not accept strings
Geometry.parseTwkb("a100");
// @ts-expect-error: srid must be a number or false
Geometry.parseGeoJSON({ type: "Point", coordinates: [1, 2] }, { srid: "4326" });

Geometry.parseGeoJSON({
  // @ts-expect-error: parseGeoJSON only accepts geometry objects
  type: "Feature",
  properties: {},
  geometry: { type: "Point", coordinates: [1, 2] },
});

const point = new Point(1, 2);
const pointGeoJSON = point.toGeoJSON();
type PointGeoJSON = Expect<
  Equal<typeof pointGeoJSON, GeoJSONWithCrs<GeoJSON.Point>>
>;

const multiPoint = new MultiPoint([point]);
multiPoint.ids = [1, 2, 3, 4];

const wktType: "POINT" = Types.wkt.Point;
const wkbType: 1 = Types.wkb.Point;
const geoJSONType: "Point" = Types.geoJSON.Point;
