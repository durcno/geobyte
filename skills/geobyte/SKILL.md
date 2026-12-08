---
name: geobyte
description: geobyte usage guide for WKT, EWKT, WKB, EWKB, TWKB, and GeoJSON parsing and serialization in TypeScript. Read when converting between geometry formats, parsing PostGIS/MySQL geometry buffers, handling SRIDs or empty geometries, choosing TWKB precision or ID lists, or adding geobyte to a Node 26 ESM project.
---

# geobyte

[npm](https://www.npmjs.com/package/geobyte) · [GitHub](https://github.com/durcno/geobyte) · [wkx upstream](https://github.com/cschwarz/wkx)

geobyte is a TypeScript WKT/WKB/EWKT/EWKB/TWKB/GeoJSON parser and serializer. It is a
maintained fork of wkx with the same wire formats, full types, and fixes for
long-standing parsing bugs.

This is a usage map, not the full API reference. Read the section for the task,
then use the README and the exported types for exact signatures.

## Requirements

- Node.js **26.13** or newer.
- ESM only. There is no CommonJS build.
- Binary output is `Buffer`; binary input accepts `Buffer` or any `Uint8Array`.

```sh
pnpm add geobyte
```

## Choose the entry point

| Task | API |
| --- | --- |
| Parse WKT or EWKT | `Geometry.parse(string)` |
| Parse WKB or EWKB | `Geometry.parse(bufferOrView)` |
| Parse TWKB | `Geometry.parseTwkb(bufferOrView)` |
| Parse a GeoJSON geometry | `Geometry.parseGeoJSON(geometry, options?)` |
| Build a geometry | `new Point(...)`, `new LineString(...)`, etc.; `Point.Z/M/ZM` factories |
| Serialize a geometry | `toWkt`, `toEwkt`, `toWkb`, `toEwkb`, `toTwkb`, `toGeoJSON` |
| Work with raw binary | `BinaryReader`, `BinaryWriter`, `ZigZag` |
| Check numeric type codes | `Types.wkt`, `Types.wkb`, `Types.geoJSON` |

`Geometry.parse` and `Geometry.parseTwkb` return the abstract `Geometry`. Use
`instanceof` or a cast when you need a specific class:

```ts
import { Geometry, Point } from "geobyte";

const geometry = Geometry.parse("POINT(1 2)");

if (geometry instanceof Point) {
  console.log(geometry.x, geometry.y);
}
```

## Format support

Inputs:

- **WKT** and **EWKT**: case-insensitive keywords; 2D, Z, M, ZM, empty
  geometries, nested collections, and `SRID=...;` prefixes.
- **WKB** and **EWKB**: little- and big-endian, 2D/Z/M/ZM, EWKB with or without
  an SRID, and empty geometries.
- **TWKB**: precision, extended Z/M precision, bounding boxes, size attributes,
  ID lists, and empty geometries.
- **GeoJSON**: all seven geometry types, short and long CRS names, and 2D/Z/ZM
  positions.

Outputs: `toWkt`, `toEwkt`, `toWkb`, `toEwkb`, `toTwkb`, and `toGeoJSON`.
Every geometry supports every output.

## Key rules

- **`toWkb()` emits plain OGC WKB.** Use `toEwkb()` when you need SRID and EWKB
  flags. `toWkb()` ignores `geometry.srid`.
- **`toEwkb()` always writes a valid EWKB type.** If `srid` is unset it writes
  SRID `0`.
- **`toEwkt()` uses SRID `0` when `srid` is unset.** Do not rely on
  `SRID=undefined`.
- **GeoJSON accepts geometry objects only.** `Feature` and `FeatureCollection`
  are rejected; pass `feature.geometry`.
- **GeoJSON parsing defaults to SRID 4326.** Disable or override it with
  `Geometry.parseGeoJSON(value, { srid: false })` or `{ srid: 3857 }`.
- **GeoJSON output drops M.** GeoJSON positions carry X, Y, and optionally Z;
  M is not representable.
- **WKT parsing is strict.** Invalid numbers and trailing input throw. Catch
  errors when parsing untrusted input.
- **Implicit Z is supported.** Three coordinates without a `Z` marker are
  treated as Z; four are treated as ZM. Prefer explicit markers when writing.
- **`Uint8Array` views are accepted.** `ArrayBuffer` itself is not; wrap it with
  `new Uint8Array(buffer)`.
- **TWKB rounds coordinates.** XY precision is an integer from `-8` to `7`; Z
  and M precision are integers from `0` to `7`.
- **TWKB ID lists must match the sub-geometry count.** IDs live on collection
  geometries as `ids?: number[]`.
- **Empty WKB points round-trip as empty.** A parsed empty point serializes to
  `POINT EMPTY`, `[]`, and empty TWKB.

## Recipes

### PostGIS EWKB to GeoJSON and back

```ts
import { Geometry } from "geobyte";

const geometry = Geometry.parse(ewkbFromPostgis);

const geoJSON = geometry.toGeoJSON({ longCrs: true });
const ewkbForPostgis = geometry.toEwkb();
```

`parse` detects EWKB and its SRID automatically. Use `longCrs` or `shortCrs`
only when the GeoJSON should carry CRS metadata.

### WKT to WKB or TWKB

```ts
import { Geometry } from "geobyte";

const geometry = Geometry.parse("SRID=4326;LINESTRING(1 2,3 4)");

const wkb = geometry.toWkb();
const ewkb = geometry.toEwkb();
const twkb = geometry.toTwkb({ precision: 5 });
```

### MySQL geometry values with a 4-byte SRID prefix

MySQL stores a 4-byte SRID before the WKB payload. Skip it:

```ts
import { Geometry } from "geobyte";

const geometry = Geometry.parse(mysqlBuffer.subarray(4));
geometry.srid = mysqlBuffer.readUInt32LE(0);
```

`subarray` returns a view; geobyte accepts it directly without copying.

### GeoJSON from a Feature

```ts
import type { Feature, Point as GeoJSONPoint } from "geojson";
import { Geometry } from "geobyte";

const feature: Feature<GeoJSONPoint> = {
  type: "Feature",
  properties: {},
  geometry: { type: "Point", coordinates: [1, 2] },
};

const geometry = Geometry.parseGeoJSON(feature.geometry);
```

Do not pass the Feature object itself.

### TWKB precision and ID lists

```ts
import { Geometry, MultiPoint, Point } from "geobyte";

const point = new Point(1.239, 5.678);
const twkb = point.toTwkb({ precision: 2 });

console.log(Geometry.parseTwkb(twkb).toWkt()); // POINT(1.24 5.68)

const multiPoint = new MultiPoint(
  [new Point(1, 2), new Point(3, 4)],
  undefined,
  [101, 102],
);

const reparsed = Geometry.parseTwkb(multiPoint.toTwkb());

if (reparsed instanceof MultiPoint) {
  console.log(reparsed.ids); // [101, 102]
}
```

Precision is applied when writing. IDs are optional and only valid on
`MultiPoint`, `MultiLineString`, `MultiPolygon`, and `GeometryCollection`.

### Empty geometries

```ts
import { Geometry, Point } from "geobyte";

const empty = new Point();

console.log(empty.toWkt()); // POINT EMPTY
console.log(empty.toGeoJSON()); // { type: "Point", coordinates: [] }

const parsed = Geometry.parse(
  Buffer.from("0101000000000000000000f87f000000000000f87f", "hex"),
);

console.log(parsed.toWkt()); // POINT EMPTY
```

A point whose X and Y are both `NaN` is also treated as empty when serializing.

### Big-endian WKB

```ts
import { Geometry } from "geobyte";

// The byte-order marker is detected automatically.
const geometry = Geometry.parse(wkbXdrBuffer);
```

### SRID handling

```ts
import { Geometry } from "geobyte";

const geometry = Geometry.parse("SRID=4326;POINT(1 2)");

console.log(geometry.toEwkt()); // SRID=4326;POINT(1 2)
console.log(geometry.toGeoJSON({ shortCrs: true }));
```

If no SRID is set, `toEwkb()` writes `0` and `toEwkt()` writes `SRID=0;`.
GeoJSON parsing assigns `4326` by default.

## Geometry constructors

```ts
import {
  GeometryCollection,
  LineString,
  MultiLineString,
  MultiPoint,
  MultiPolygon,
  Point,
  Polygon,
} from "geobyte";

const point = new Point(1, 2);
const pointZ = Point.Z(1, 2, 3);
const pointM = Point.M(1, 2, 3);
const pointZM = Point.ZM(1, 2, 3, 4);

const lineString = new LineString([point, new Point(3, 4)]);
const polygon = new Polygon([
  new Point(0, 0),
  new Point(1, 0),
  new Point(1, 1),
  new Point(0, 0),
]);

const multiPoint = new MultiPoint([point, new Point(3, 4)]);
const multiLineString = new MultiLineString([lineString]);
const multiPolygon = new MultiPolygon([polygon]);
const collection = new GeometryCollection([point, lineString]);
```

The `Z`, `M`, and `ZM` factories are static functions, not constructors. Use
`Point.Z(1, 2, 3)`, not `new Point.Z(1, 2, 3)`.

## Output options

```ts
const geometry = Geometry.parse("SRID=4326;POINT Z (1 2 3)");

geometry.toGeoJSON(); // { type: "Point", coordinates: [1, 2, 3] }
geometry.toGeoJSON({ shortCrs: true }); // EPSG:4326 CRS block
geometry.toGeoJSON({ longCrs: true }); // urn:ogc:def:crs:EPSG::4326

geometry.toTwkb({
  precision: 5,
  zPrecision: 2,
  mPrecision: 2,
});
```

`toGeoJSON` includes CRS only when `shortCrs` or `longCrs` is passed.

## Common errors

| Error | Cause and fix |
| --- | --- |
| `first argument must be a string or Uint8Array` | Pass a WKT string, `Buffer`, or `Uint8Array`. Wrap an `ArrayBuffer` first. |
| `Expected geometry type` | The WKT does not start with a supported geometry keyword. |
| `Expected group start` / `Expected group end` | Parentheses are missing or misplaced. |
| `Expected coordinates` | A coordinate pair or triple is missing. |
| `Invalid coordinate value: ...` | A WKT number is empty, non-numeric, or not finite. |
| `Unexpected trailing characters` | Extra text follows a complete WKT geometry. |
| `Invalid WKB byte order` | The first WKB byte is not `0` or `1`. |
| `Unexpected end of buffer` | WKB, TWKB, or a varint is truncated. |
| `GeometryType N not supported` | The input uses an unsupported type code, including TIN. |
| `Unsupported crs: ...` | GeoJSON CRS is neither `EPSG:` nor `urn:ogc:def:crs:EPSG::`. |
| `Invalid GeoJSON coordinates` | A position is missing X/Y or contains non-finite values. |
| `TWKB ... precision must be an integer` | Precision is outside the supported range. |
| `TWKB id list length must match ...` | The number of IDs differs from the number of sub-geometries. |
| `VarInt exceeds the safe integer range` | Binary input encodes an integer above `Number.MAX_SAFE_INTEGER`. |
| `index out of range` | A fixed-size `BinaryWriter` ran out of space. |

## Agent verification

When changing or testing geobyte code, verify the round-trips that matter:

```ts
import { expect } from "vitest";
import { Geometry, Point } from "geobyte";

const geometry = Geometry.parse("SRID=4326;POINT Z (1 2 3)");

expect(Geometry.parse(geometry.toWkb()).toWkt()).toBe("POINT Z (1 2 3)");
expect(Geometry.parse(geometry.toEwkb()).toEwkt()).toBe(
  "SRID=4326;POINT Z (1 2 3)",
);
expect(Geometry.parseTwkb(geometry.toTwkb()).toWkt()).toBe(
  "POINT Z (1 2 3)",
);
```

Use `toStrictEqual` for geometry objects in tests; compare `toWkt()` or
`toString("hex")` for wire-format assertions. For large geometries, test both
WKT parsing and TWKB serialization.

## Not supported

- Node.js below 26.13, CommonJS, and browser bundles.
- TIN and Triangle geometry types.
- GeoJSON `Feature` and `FeatureCollection` inputs.
- `ArrayBuffer` directly; use `new Uint8Array(buffer)`.
