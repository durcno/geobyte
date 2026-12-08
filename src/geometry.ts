import type { Buffer } from "node:buffer";
import type * as GeoJSON from "geojson";
import type { BinaryReader } from "./binaryreader";
import { BinaryWriter } from "./binarywriter";
import type { WktParseOptions, WktParser } from "./wktparser";
import { ZigZag } from "./zigzag";

export interface GeoJSONOptions {
  shortCrs?: boolean;
  longCrs?: boolean;
}

export interface GeoJSONCrs {
  type: string;
  properties: {
    name: string;
  };
}

export type GeoJSONWithCrs<T> = T & { crs?: GeoJSONCrs };

export type GeoJSONInput = GeoJSONWithCrs<GeoJSON.Geometry>;

export interface GeoJSONParseOptions {
  srid?: number | false;
}

export interface TwkbPrecision {
  xy: number;
  z: number;
  m: number;
  xyFactor: number;
  zFactor: number;
  mFactor: number;
}

export interface WkbOptions {
  srid?: number;
  hasZ?: boolean;
  hasM?: boolean;
  hasSrid?: boolean;
  isEwkb?: boolean;
}

export interface TwkbOptions {
  precision?: number;
  precisionFactor?: number;
  zPrecision?: number;
  zPrecisionFactor?: number;
  mPrecision?: number;
  mPrecisionFactor?: number;
  hasBoundingBox?: number;
  hasSizeAttribute?: number;
  hasIdList?: number;
  hasExtendedPrecision?: number;
  isEmpty?: number;
  hasZ?: boolean;
  hasM?: boolean;
}

export interface TwkbWriteOptions {
  precision?: number;
  zPrecision?: number;
  mPrecision?: number;
}

export abstract class Geometry {
  srid?: number;
  hasZ: boolean = false;
  hasM: boolean = false;

  static parse: (value: string | Uint8Array, options?: WkbOptions) => Geometry;
  static parseTwkb: (value: Uint8Array) => Geometry;
  static parseGeoJSON: (
    value: GeoJSONInput,
    options?: GeoJSONParseOptions,
  ) => Geometry;

  static _parseWkt: (value: WktParser, options: WktParseOptions) => Geometry;
  static _parseWktGeometry: (value: WktParser) => Geometry;
  static _parseWkb: (value: BinaryReader, options: WkbOptions) => Geometry;
  static _parseTwkbGeometry: (value: BinaryReader) => Geometry;
  static _parseGeoJSONGeometry: (
    value: GeoJSON.Geometry,
    isSubGeometry?: boolean,
  ) => Geometry;

  abstract toWkt(): string;
  abstract toWkb(parentOptions?: WkbOptions): Buffer;
  abstract toTwkb(options?: TwkbWriteOptions): Buffer;
  abstract _getWkbSize(): number;

  toEwkt(): string {
    return "SRID=" + (this.srid ?? 0) + ";" + this.toWkt();
  }

  toEwkb(): Buffer {
    const ewkb = new BinaryWriter(this._getWkbSize() + 4);
    const wkb = this.toWkb({ isEwkb: true });

    ewkb.writeInt8(1);
    ewkb.writeUInt32LE(
      (wkb.slice(1, 5).readUInt32LE(0) | 0x20000000) >>> 0,
      true,
    );
    ewkb.writeUInt32LE(this.srid ?? 0);

    ewkb.writeBuffer(wkb.slice(5));

    return ewkb.buffer;
  }

  _getWktType(wktType: string, isEmpty: boolean): string {
    let wkt = wktType;

    if (this.hasZ && this.hasM) wkt += " ZM ";
    else if (this.hasZ) wkt += " Z ";
    else if (this.hasM) wkt += " M ";

    if (isEmpty && !this.hasZ && !this.hasM) wkt += " ";

    if (isEmpty) wkt += "EMPTY";

    return wkt;
  }

  _getWktCoordinate(point: {
    x: number;
    y: number;
    z?: number;
    m?: number;
  }): string {
    let coordinates = point.x + " " + point.y;

    if (this.hasZ) coordinates += " " + point.z;
    if (this.hasM) coordinates += " " + point.m;

    return coordinates;
  }

  _writeWkbType(
    wkb: BinaryWriter,
    geometryType: number,
    parentOptions?: WkbOptions,
  ): void {
    if (parentOptions?.isEwkb !== true) {
      let dimensionType = 0;

      if (this.hasZ && this.hasM) dimensionType += 3000;
      else if (this.hasZ) dimensionType += 1000;
      else if (this.hasM) dimensionType += 2000;

      wkb.writeUInt32LE((dimensionType + geometryType) >>> 0, true);
    } else {
      let dimensionType = geometryType;

      if (this.hasZ) dimensionType |= 0x80000000;
      if (this.hasM) dimensionType |= 0x40000000;

      wkb.writeUInt32LE(dimensionType >>> 0, true);
    }
  }

  static getTwkbPrecision(
    xyPrecision: number,
    zPrecision: number,
    mPrecision: number,
  ): TwkbPrecision {
    if (!Number.isInteger(xyPrecision) || xyPrecision < -8 || xyPrecision > 7)
      throw new RangeError("TWKB xy precision must be an integer from -8 to 7");
    if (!Number.isInteger(zPrecision) || zPrecision < 0 || zPrecision > 7)
      throw new RangeError("TWKB z precision must be an integer from 0 to 7");
    if (!Number.isInteger(mPrecision) || mPrecision < 0 || mPrecision > 7)
      throw new RangeError("TWKB m precision must be an integer from 0 to 7");

    return {
      xy: xyPrecision,
      z: zPrecision,
      m: mPrecision,
      xyFactor: 10 ** xyPrecision,
      zFactor: 10 ** zPrecision,
      mFactor: 10 ** mPrecision,
    };
  }

  _writeTwkbHeader(
    twkb: BinaryWriter,
    geometryType: number,
    precision: TwkbPrecision,
    isEmpty: boolean,
    hasIdList: boolean = false,
  ): void {
    const type = (ZigZag.encode(precision.xy) << 4) + geometryType;
    let metadataHeader = (this.hasZ || this.hasM ? 1 : 0) << 3;
    metadataHeader += (hasIdList ? 1 : 0) << 2;
    metadataHeader += (isEmpty ? 1 : 0) << 4;

    twkb.writeUInt8(type);
    twkb.writeUInt8(metadataHeader);

    if (this.hasZ || this.hasM) {
      let extendedPrecision = 0;
      if (this.hasZ) extendedPrecision |= 0x1;
      if (this.hasM) extendedPrecision |= 0x2;
      extendedPrecision |= (precision.z & 0x7) << 2;
      extendedPrecision |= (precision.m & 0x7) << 5;

      twkb.writeUInt8(extendedPrecision);
    }
  }

  toGeoJSON(options?: GeoJSONOptions): GeoJSONWithCrs<GeoJSON.GeoJsonObject> {
    const geoJSON = {} as GeoJSONWithCrs<GeoJSON.GeoJsonObject>;

    if (this.srid) {
      if (options) {
        if (options.shortCrs) {
          geoJSON.crs = {
            type: "name",
            properties: {
              name: "EPSG:" + this.srid,
            },
          };
        } else if (options.longCrs) {
          geoJSON.crs = {
            type: "name",
            properties: {
              name: "urn:ogc:def:crs:EPSG::" + this.srid,
            },
          };
        }
      }
    }

    return geoJSON;
  }
}
