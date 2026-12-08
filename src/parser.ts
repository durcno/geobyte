import type * as GeoJSON from "geojson";
import { BinaryReader } from "./binaryreader";
import {
  type GeoJSONCrs,
  type GeoJSONInput,
  type GeoJSONParseOptions,
  Geometry,
  type TwkbOptions,
  type WkbOptions,
} from "./geometry";
import { GeometryCollection } from "./geometrycollection";
import { LineString } from "./linestring";
import { MultiLineString } from "./multilinestring";
import { MultiPoint } from "./multipoint";
import { MultiPolygon } from "./multipolygon";
import { Point } from "./point";
import { Polygon } from "./polygon";
import { Types } from "./types";
import { WktParser } from "./wktparser";
import { ZigZag } from "./zigzag";

function parse(
  value: string | Uint8Array | WktParser | BinaryReader,
  options?: WkbOptions,
): Geometry {
  if (typeof value === "string" || value instanceof WktParser)
    return parseWkt(value);
  if (value instanceof Uint8Array || value instanceof BinaryReader)
    return parseWkb(value, options);

  throw new Error("first argument must be a string or Uint8Array");
}

function parseWkt(value: string | WktParser): Geometry {
  const wktParser = value instanceof WktParser ? value : new WktParser(value);
  let srid: number | undefined;

  const match = wktParser.matchRegex([/^SRID=(\d+);/i]);
  if (match) srid = parseInt(match[1], 10);

  const geometryType = wktParser.matchType();
  const dimension = wktParser.matchDimension();

  if (!dimension.hasZ && !dimension.hasM) {
    const coordinateDimension = wktParser.peekCoordinateDimension();

    if (coordinateDimension === 3) dimension.hasZ = true;
    else if (coordinateDimension === 4) {
      dimension.hasZ = true;
      dimension.hasM = true;
    }
  }

  const options = {
    srid: srid,
    hasZ: dimension.hasZ,
    hasM: dimension.hasM,
  };

  let geometry: Geometry;

  switch (geometryType) {
    case Types.wkt.Point:
      geometry = Point._parseWkt(wktParser, options);
      break;
    case Types.wkt.LineString:
      geometry = LineString._parseWkt(wktParser, options);
      break;
    case Types.wkt.Polygon:
      geometry = Polygon._parseWkt(wktParser, options);
      break;
    case Types.wkt.MultiPoint:
      geometry = MultiPoint._parseWkt(wktParser, options);
      break;
    case Types.wkt.MultiLineString:
      geometry = MultiLineString._parseWkt(wktParser, options);
      break;
    case Types.wkt.MultiPolygon:
      geometry = MultiPolygon._parseWkt(wktParser, options);
      break;
    case Types.wkt.GeometryCollection:
      geometry = GeometryCollection._parseWkt(wktParser, options);
      break;
    default:
      throw new Error("GeometryType " + geometryType + " not supported");
  }

  if (typeof value === "string") {
    wktParser.skipWhitespaces();

    if (!wktParser.isAtEnd()) throw new Error("Unexpected trailing characters");
  }

  return geometry;
}

function parseWkb(
  value: Uint8Array | BinaryReader,
  parentOptions?: WkbOptions,
): Geometry {
  const binaryReader =
    value instanceof BinaryReader ? value : new BinaryReader(value);
  const options: WkbOptions = {};

  const byteOrder = binaryReader.readInt8();

  if (byteOrder !== 0 && byteOrder !== 1)
    throw new Error("Invalid WKB byte order");

  binaryReader.isBigEndian = byteOrder === 0;

  const wkbType = binaryReader.readUInt32();

  options.hasSrid = (wkbType & 0x20000000) === 0x20000000;
  options.isEwkb =
    !!(wkbType & 0x20000000) ||
    !!(wkbType & 0x40000000) ||
    !!(wkbType & 0x80000000);

  if (options.hasSrid) options.srid = binaryReader.readUInt32();

  options.hasZ = false;
  options.hasM = false;

  let geometryType: number;

  if (!options.isEwkb && !parentOptions?.isEwkb) {
    if (wkbType >= 1000 && wkbType < 2000) {
      options.hasZ = true;
      geometryType = wkbType - 1000;
    } else if (wkbType >= 2000 && wkbType < 3000) {
      options.hasM = true;
      geometryType = wkbType - 2000;
    } else if (wkbType >= 3000 && wkbType < 4000) {
      options.hasZ = true;
      options.hasM = true;
      geometryType = wkbType - 3000;
    } else {
      geometryType = wkbType;
    }
  } else {
    if (wkbType & 0x80000000) options.hasZ = true;
    if (wkbType & 0x40000000) options.hasM = true;

    geometryType = wkbType & 0xf;
  }

  switch (geometryType) {
    case Types.wkb.Point:
      return Point._parseWkb(binaryReader, options);
    case Types.wkb.LineString:
      return LineString._parseWkb(binaryReader, options);
    case Types.wkb.Polygon:
      return Polygon._parseWkb(binaryReader, options);
    case Types.wkb.MultiPoint:
      return MultiPoint._parseWkb(binaryReader, options);
    case Types.wkb.MultiLineString:
      return MultiLineString._parseWkb(binaryReader, options);
    case Types.wkb.MultiPolygon:
      return MultiPolygon._parseWkb(binaryReader, options);
    case Types.wkb.GeometryCollection:
      return GeometryCollection._parseWkb(binaryReader, options);
    default:
      throw new Error("GeometryType " + geometryType + " not supported");
  }
}

function parseTwkb(value: Uint8Array | BinaryReader): Geometry {
  const binaryReader =
    value instanceof BinaryReader ? value : new BinaryReader(value);
  const options: TwkbOptions = {};

  const type = binaryReader.readUInt8();
  const metadataHeader = binaryReader.readUInt8();

  const geometryType = type & 0x0f;
  options.precision = ZigZag.decode(type >> 4);
  options.precisionFactor = 10 ** options.precision;

  options.hasBoundingBox = (metadataHeader >> 0) & 1;
  options.hasSizeAttribute = (metadataHeader >> 1) & 1;
  options.hasIdList = (metadataHeader >> 2) & 1;
  options.hasExtendedPrecision = (metadataHeader >> 3) & 1;
  options.isEmpty = (metadataHeader >> 4) & 1;

  if (options.hasExtendedPrecision) {
    const extendedPrecision = binaryReader.readUInt8();
    options.hasZ = (extendedPrecision & 0x01) === 0x01;
    options.hasM = (extendedPrecision & 0x02) === 0x02;

    options.zPrecision = (extendedPrecision & 0x1c) >> 2;
    options.zPrecisionFactor = 10 ** options.zPrecision;

    options.mPrecision = (extendedPrecision & 0xe0) >> 5;
    options.mPrecisionFactor = 10 ** options.mPrecision;
  } else {
    options.hasZ = false;
    options.hasM = false;
  }

  if (options.hasSizeAttribute) binaryReader.readVarInt();
  if (options.hasBoundingBox) {
    let dimensions = 2;

    if (options.hasZ) dimensions++;
    if (options.hasM) dimensions++;

    for (let i = 0; i < dimensions; i++) {
      binaryReader.readVarInt();
      binaryReader.readVarInt();
    }
  }

  switch (geometryType) {
    case Types.wkb.Point:
      return Point._parseTwkb(binaryReader, options);
    case Types.wkb.LineString:
      return LineString._parseTwkb(binaryReader, options);
    case Types.wkb.Polygon:
      return Polygon._parseTwkb(binaryReader, options);
    case Types.wkb.MultiPoint:
      return MultiPoint._parseTwkb(binaryReader, options);
    case Types.wkb.MultiLineString:
      return MultiLineString._parseTwkb(binaryReader, options);
    case Types.wkb.MultiPolygon:
      return MultiPolygon._parseTwkb(binaryReader, options);
    case Types.wkb.GeometryCollection:
      return GeometryCollection._parseTwkb(binaryReader, options);
    default:
      throw new Error("GeometryType " + geometryType + " not supported");
  }
}

function parseGeoJSON(
  value: GeoJSONInput,
  options?: GeoJSONParseOptions,
): Geometry {
  return parseGeoJSONInternal(value as GeoJSON.Geometry, false, options);
}

function parseGeoJSONInternal(
  value: GeoJSON.Geometry,
  isSubGeometry: boolean = false,
  options?: GeoJSONParseOptions,
): Geometry {
  let geometry: Geometry;
  const geometryType = value.type;

  switch (geometryType) {
    case Types.geoJSON.Point:
      geometry = Point._parseGeoJSON(value as GeoJSON.Point);
      break;
    case Types.geoJSON.LineString:
      geometry = LineString._parseGeoJSON(value as GeoJSON.LineString);
      break;
    case Types.geoJSON.Polygon:
      geometry = Polygon._parseGeoJSON(value as GeoJSON.Polygon);
      break;
    case Types.geoJSON.MultiPoint:
      geometry = MultiPoint._parseGeoJSON(value as GeoJSON.MultiPoint);
      break;
    case Types.geoJSON.MultiLineString:
      geometry = MultiLineString._parseGeoJSON(
        value as GeoJSON.MultiLineString,
      );
      break;
    case Types.geoJSON.MultiPolygon:
      geometry = MultiPolygon._parseGeoJSON(value as GeoJSON.MultiPolygon);
      break;
    case Types.geoJSON.GeometryCollection:
      geometry = GeometryCollection._parseGeoJSON(
        value as GeoJSON.GeometryCollection,
      );
      break;
    default:
      throw new Error("GeometryType " + geometryType + " not supported");
  }

  const valueWithCrs = value as GeoJSON.Geometry & { crs?: GeoJSONCrs };
  const crsName = valueWithCrs.crs?.properties?.name;

  if (valueWithCrs.crs?.type === "name" && crsName) {
    if (crsName.indexOf("EPSG:") === 0)
      geometry.srid = parseInt(crsName.substring(5), 10);
    else if (crsName.indexOf("urn:ogc:def:crs:EPSG::") === 0)
      geometry.srid = parseInt(crsName.substring(22), 10);
    else throw new Error("Unsupported crs: " + crsName);
  } else if (!isSubGeometry) {
    if (options?.srid === false) geometry.srid = undefined;
    else geometry.srid = options?.srid ?? 4326;
  }

  return geometry;
}

Geometry.parse = parse;
Geometry.parseTwkb = parseTwkb;
Geometry.parseGeoJSON = parseGeoJSON;
Geometry._parseWkt = parseWkt;
Geometry._parseWktGeometry = parseWkt;
Geometry._parseWkb = parseWkb;
Geometry._parseTwkbGeometry = parseTwkb;
Geometry._parseGeoJSONGeometry = parseGeoJSONInternal;

export {
  parse,
  parseGeoJSON,
  parseGeoJSONInternal,
  parseTwkb,
  parseWkb,
  parseWkt,
};
