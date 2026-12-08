# geobyte

A WKT/WKB/EWKT/EWKB/TWKB/GeoJSON parser and serializer for TypeScript.

geobyte is a maintained fork of [wkx](https://github.com/cschwarz/wkx). It keeps the
wkx API and wire formats, adds complete TypeScript types, and fixes long-standing
parsing and serialization bugs. The TypeScript source started from the
[Durcno](https://github.com/durcno/durcno) port of wkx.

## Features

- Parses **WKT**, **EWKT**, **WKB**, **EWKB** (little- and big-endian), **TWKB**, and **GeoJSON**.
- Serializes all seven OGC geometry types to every supported format.
- Supports 2D, Z, M, and ZM coordinates, empty geometries, nested collections, and SRIDs.
- Full TypeScript types for every parser and serializer.
- Strict WKT validation: invalid numbers and trailing input throw instead of producing `NaN` or partial results.
- TWKB precision control, ID lists, and correct handling of large coordinates.
- Optional GeoJSON default SRID.

## Requirements

- Node.js **26.13** or newer.
- ESM. geobyte does not provide a CommonJS build.

## SKILL

geobyte ships with an official **Agent Skill**.

```sh
npx skills add https://github.com/durcno/geobyte --skill geobyte
```

## Install

```sh
pnpm add geobyte
```

```sh
npm install geobyte
```

## Usage

```ts
import { Geometry, Point } from "geobyte";

// WKT and EWKT
const point = Geometry.parse("SRID=4326;POINT Z (1 2 3)");
console.log(point.toWkt()); // POINT Z (1 2 3)
console.log(point.toGeoJSON()); // { type: "Point", coordinates: [1, 2, 3] }

// WKB and EWKB
const wkb = point.toWkb();
const ewkb = point.toEwkb();
console.log(Geometry.parse(wkb).toWkt());
console.log(Geometry.parse(ewkb).toEwkt());

// TWKB
const twkb = point.toTwkb({ precision: 5, zPrecision: 2 });
console.log(Geometry.parseTwkb(twkb).toWkt());

// GeoJSON
const geoJSONPoint = Geometry.parseGeoJSON({
  type: "Point",
  coordinates: [1, 2],
});
console.log(geoJSONPoint.toWkb());
```

### Building geometries

```ts
import { LineString, Point, Polygon } from "geobyte";

const polygon = new Polygon([
  new Point(0, 0),
  new Point(4, 0),
  new Point(4, 4),
  new Point(0, 4),
  new Point(0, 0),
]);

const withHole = new Polygon(
  polygon.exteriorRing,
  [
    [
      new Point(1, 1),
      new Point(2, 1),
      new Point(2, 2),
      new Point(1, 1),
    ],
  ],
);

const lineString = new LineString([
  new Point(0, 0),
  new Point(1, 1),
]);
```

### GeoJSON SRID

`parseGeoJSON` accepts GeoJSON geometry objects; `Feature` and
`FeatureCollection` inputs are not supported. It assigns `srid = 4326` by
default, matching wkx; disable or override it with the second argument:

```ts
Geometry.parseGeoJSON({ type: "Point", coordinates: [1, 2] }); // srid 4326
Geometry.parseGeoJSON({ type: "Point", coordinates: [1, 2] }, { srid: false }); // no srid
Geometry.parseGeoJSON({ type: "Point", coordinates: [1, 2] }, { srid: 3857 }); // srid 3857
```

Serialize CRS information with `toGeoJSON({ shortCrs: true })` or
`toGeoJSON({ longCrs: true })`.

### TWKB precision and IDs

```ts
const point = new Point(1.239, 5.678);

point.toTwkb({ precision: 2 }); // rounds to 1.24, 5.68
point.toTwkb({ zPrecision: 2, mPrecision: 2 });

const multiPoint = new MultiPoint(
  [new Point(1, 2), new Point(3, 4)],
  undefined,
  [101, 102],
);

Geometry.parseTwkb(multiPoint.toTwkb()); // keeps ids [101, 102]
```

TWKB precision must be an integer: XY from `-8` to `7`, Z and M from `0` to `7`.

### Binary input

`Geometry.parse`, `Geometry.parseTwkb`, and `BinaryReader` accept any
`Uint8Array`, including `Buffer` subarrays and views with byte offsets:

```ts
const view = new Uint8Array(backing.buffer, offset, length);
const geometry = Geometry.parse(view);
```

## API

| Export | Description |
| --- | --- |
| `Geometry` | Entry point with `parse`, `parseTwkb`, and `parseGeoJSON` |
| `Point`, `LineString`, `Polygon`, `MultiPoint`, `MultiLineString`, `MultiPolygon`, `GeometryCollection` | Geometry classes |
| `BinaryReader`, `BinaryWriter` | Binary primitives |
| `WktParser` | WKT tokenizer |
| `ZigZag` | TWKB zig-zag encoding |
| `Types` | WKT, WKB, and GeoJSON type constants |
| `GeoJSONOptions`, `GeoJSONParseOptions`, `GeoJSONCrs` | GeoJSON options and CRS types |
| `TwkbOptions`, `TwkbWriteOptions`, `TwkbPrecision` | TWKB options |
| `WkbOptions` | WKB/EWKB options |

Every geometry supports `toWkt()`, `toEwkt()`, `toWkb()`, `toEwkb()`,
`toTwkb()`, and `toGeoJSON()`.

## Compatibility and fixes

geobyte intentionally changes a few wkx behaviors:

- Invalid WKT numbers, unsupported values, and trailing input now throw.
- Parsed empty WKB points serialize as `POINT EMPTY`, `[]`, and empty TWKB.
- `toWkb()` always emits standard OGC WKB; use `toEwkb()` for SRID and EWKB flags.
- `toEwkb()` without an SRID writes SRID `0` and a valid EWKB type.
- `toEwkt()` without an SRID writes `SRID=0;`.
- 3D WKT without a `Z` marker is inferred from the first coordinate, as produced by some PostGIS clients.
- WKT keywords are case-insensitive and all whitespace is accepted.

Fixed upstream issues include implicit-Z WKT (#37), strict number parsing (#47),
large WKT stack overflows (#57), `Uint8Array` inputs (#34), TWKB ID lists (#30),
TWKB precision (#33), GeoJSON SRID options (#39), and Buffer deprecation (#40).

TIN geometries and browser bundles are intentionally not included.

## Development

```sh
pnpm install
pnpm test             # Vitest suite
pnpm test:coverage    # coverage thresholds
pnpm tsclint          # source types
pnpm tsclint-tests    # test types
pnpm test-types       # compile-time API checks
pnpm lint
pnpm format
pnpm build
```

Test fixtures are copied from upstream wkx `v0.5.0` into `tests/fixtures` with
attribution, so the suite is self-contained.

## License

MIT. geobyte is derived from wkx, Copyright (c) 2013 Christian Schwarz, and from
the Durcno TypeScript port. See [LICENSE](LICENSE).
