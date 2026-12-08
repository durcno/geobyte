import type { Buffer } from "node:buffer";
import type * as GeoJSON from "geojson";
import type { BinaryReader } from "./binaryreader";
import { BinaryWriter } from "./binarywriter";
import {
  type GeoJSONOptions,
  type GeoJSONWithCrs,
  Geometry,
  type TwkbOptions,
  type TwkbWriteOptions,
  type WkbOptions,
} from "./geometry";
import { LineString } from "./linestring";
import { Point } from "./point";
import { Types } from "./types";
import type { WktParseOptions, WktParser } from "./wktparser";
import { ZigZag } from "./zigzag";

export class MultiLineString extends Geometry {
  lineStrings: LineString[];
  ids?: number[];

  constructor(lineStrings?: LineString[], srid?: number, ids?: number[]) {
    super();

    this.lineStrings = lineStrings || [];
    this.ids = ids;
    this.srid = srid;

    if (this.lineStrings.length > 0) {
      this.hasZ = this.lineStrings[0].hasZ;
      this.hasM = this.lineStrings[0].hasM;
    }
  }

  static Z(
    lineStrings?: LineString[],
    srid?: number,
    ids?: number[],
  ): MultiLineString {
    const multiLineString = new MultiLineString(lineStrings, srid, ids);
    multiLineString.hasZ = true;
    return multiLineString;
  }

  static M(
    lineStrings?: LineString[],
    srid?: number,
    ids?: number[],
  ): MultiLineString {
    const multiLineString = new MultiLineString(lineStrings, srid, ids);
    multiLineString.hasM = true;
    return multiLineString;
  }

  static ZM(
    lineStrings?: LineString[],
    srid?: number,
    ids?: number[],
  ): MultiLineString {
    const multiLineString = new MultiLineString(lineStrings, srid, ids);
    multiLineString.hasZ = true;
    multiLineString.hasM = true;
    return multiLineString;
  }

  static _parseWkt(
    value: WktParser,
    options: WktParseOptions,
  ): MultiLineString {
    const multiLineString = new MultiLineString();
    multiLineString.srid = options.srid;
    multiLineString.hasZ = options.hasZ;
    multiLineString.hasM = options.hasM;

    if (value.isMatch(["EMPTY"])) return multiLineString;

    value.expectGroupStart();

    do {
      value.expectGroupStart();
      multiLineString.lineStrings.push(
        new LineString(value.matchCoordinates(options)),
      );
      value.expectGroupEnd();
    } while (value.isMatch([","]));

    value.expectGroupEnd();

    return multiLineString;
  }

  static _parseWkb(value: BinaryReader, options: WkbOptions): MultiLineString {
    const multiLineString = new MultiLineString();
    multiLineString.srid = options.srid;
    multiLineString.hasZ = options.hasZ || false;
    multiLineString.hasM = options.hasM || false;

    const lineStringCount = value.readUInt32();

    for (let i = 0; i < lineStringCount; i++)
      multiLineString.lineStrings.push(
        Geometry._parseWkb(value, options) as LineString,
      );

    return multiLineString;
  }

  static _parseTwkb(
    value: BinaryReader,
    options: TwkbOptions,
  ): MultiLineString {
    const multiLineString = new MultiLineString();
    multiLineString.hasZ = options.hasZ || false;
    multiLineString.hasM = options.hasM || false;

    if (options.isEmpty) return multiLineString;

    const previousPoint = new Point(
      0,
      0,
      options.hasZ ? 0 : undefined,
      options.hasM ? 0 : undefined,
    );
    const lineStringCount = value.readVarInt();

    if (options.hasIdList) {
      multiLineString.ids = [];

      for (let i = 0; i < lineStringCount; i++)
        multiLineString.ids.push(ZigZag.decode(value.readVarInt()));
    }

    for (let i = 0; i < lineStringCount; i++) {
      const lineString = new LineString();
      lineString.hasZ = options.hasZ || false;
      lineString.hasM = options.hasM || false;

      const pointCount = value.readVarInt();

      for (let j = 0; j < pointCount; j++)
        lineString.points.push(
          Point._readTwkbPoint(value, options, previousPoint),
        );

      multiLineString.lineStrings.push(lineString);
    }

    return multiLineString;
  }

  static _parseGeoJSON(value: GeoJSON.MultiLineString): MultiLineString {
    const multiLineString = new MultiLineString();

    if (value.coordinates.length > 0 && value.coordinates[0].length > 0) {
      multiLineString.hasZ = value.coordinates[0][0].length > 2;
      multiLineString.hasM = value.coordinates[0][0].length > 3;
    }

    for (let i = 0; i < value.coordinates.length; i++)
      multiLineString.lineStrings.push(
        LineString._parseGeoJSON({
          type: "LineString",
          coordinates: value.coordinates[i],
        }),
      );

    return multiLineString;
  }

  toWkt(): string {
    if (this.lineStrings.length === 0)
      return this._getWktType(Types.wkt.MultiLineString, true);

    let wkt = this._getWktType(Types.wkt.MultiLineString, false) + "(";

    for (let i = 0; i < this.lineStrings.length; i++)
      wkt += this.lineStrings[i]._toInnerWkt() + ",";

    wkt = wkt.slice(0, -1);
    wkt += ")";

    return wkt;
  }

  toWkb(parentOptions?: WkbOptions): Buffer {
    const wkb = new BinaryWriter(this._getWkbSize());
    const childOptions = {
      ...parentOptions,
      srid: this.srid ?? parentOptions?.srid,
    };

    wkb.writeInt8(1);

    this._writeWkbType(wkb, Types.wkb.MultiLineString, parentOptions);
    wkb.writeUInt32LE(this.lineStrings.length);

    for (let i = 0; i < this.lineStrings.length; i++)
      wkb.writeBuffer(this.lineStrings[i].toWkb(childOptions));

    return wkb.buffer;
  }

  toTwkb(options?: TwkbWriteOptions): Buffer {
    const twkb = new BinaryWriter(0, true);

    const precision = Geometry.getTwkbPrecision(
      options?.precision ?? 5,
      options?.zPrecision ?? 0,
      options?.mPrecision ?? 0,
    );
    const isEmpty = this.lineStrings.length === 0;
    const hasIdList = !!this.ids && this.ids.length > 0;

    if (hasIdList && this.ids!.length !== this.lineStrings.length)
      throw new Error("TWKB id list length must match the line string count");

    this._writeTwkbHeader(
      twkb,
      Types.wkb.MultiLineString,
      precision,
      isEmpty,
      hasIdList,
    );

    if (this.lineStrings.length > 0) {
      twkb.writeVarInt(this.lineStrings.length);

      if (hasIdList)
        for (let i = 0; i < this.ids!.length; i++)
          twkb.writeVarInt(ZigZag.encode(this.ids![i]));

      const previousPoint = new Point(0, 0, 0, 0);
      for (let i = 0; i < this.lineStrings.length; i++) {
        twkb.writeVarInt(this.lineStrings[i].points.length);

        for (let j = 0; j < this.lineStrings[i].points.length; j++)
          this.lineStrings[i].points[j]._writeTwkbPoint(
            twkb,
            precision,
            previousPoint,
          );
      }
    }

    return twkb.toBuffer();
  }

  _getWkbSize(): number {
    let size = 1 + 4 + 4;

    for (let i = 0; i < this.lineStrings.length; i++)
      size += this.lineStrings[i]._getWkbSize();

    return size;
  }

  toGeoJSON(options?: GeoJSONOptions): GeoJSONWithCrs<GeoJSON.MultiLineString> {
    const geoJSON = super.toGeoJSON(
      options,
    ) as GeoJSONWithCrs<GeoJSON.MultiLineString>;
    geoJSON.type = Types.geoJSON.MultiLineString as "MultiLineString";
    geoJSON.coordinates = [];

    for (let i = 0; i < this.lineStrings.length; i++)
      geoJSON.coordinates.push(this.lineStrings[i].toGeoJSON().coordinates);

    return geoJSON;
  }
}
