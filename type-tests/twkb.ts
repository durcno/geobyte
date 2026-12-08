import {
  Geometry,
  GeometryCollection,
  LineString,
  MultiLineString,
  MultiPoint,
  MultiPolygon,
  Point,
  Polygon,
} from "../src/index";
import type { Equal, Expect } from "./utils";

const zPoint = Point.Z(1, 2, 3);
type ZPointResult = Expect<Equal<typeof zPoint, Point>>;

const mPoint = Point.M(1, 2, 3);
type MPointResult = Expect<Equal<typeof mPoint, Point>>;

const zmPoint = Point.ZM(1, 2, 3, 4);
type ZMPointResult = Expect<Equal<typeof zmPoint, Point>>;

const twkb = new Point(1, 2).toTwkb({ precision: 2 });
type TwkbResult = Expect<Equal<typeof twkb, Buffer>>;

new Point(1, 2).toTwkb({ zPrecision: 2, mPrecision: 2 });
new Point(1, 2).toTwkb();

// @ts-expect-error: precision must be a number
new Point(1, 2).toTwkb({ precision: "2" });

const multiPoint = new MultiPoint([new Point(1, 2)], undefined, [1, 2]);
const multiLineString = new MultiLineString([], undefined, [1, 2]);
const multiPolygon = new MultiPolygon([], undefined, [1, 2]);
const collection = new GeometryCollection([], undefined, [1, 2]);

const ids: number[] | undefined = multiPoint.ids;
const lineIds: number[] | undefined = multiLineString.ids;
const polygonIds: number[] | undefined = multiPolygon.ids;
const collectionIds: number[] | undefined = collection.ids;

const polygon = new Polygon();
const lineString = new LineString();

Geometry.parse("POINT(1 2)");
Geometry.parseTwkb(new Uint8Array());
