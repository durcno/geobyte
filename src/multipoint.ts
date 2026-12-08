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
import { Point } from "./point";
import { Types } from "./types";
import type { WktParseOptions, WktParser } from "./wktparser";
import { ZigZag } from "./zigzag";

export class MultiPoint extends Geometry {
  points: Point[];
  ids?: number[];

  constructor(points?: Point[], srid?: number, ids?: number[]) {
    super();

    this.points = points || [];
    this.ids = ids;
    this.srid = srid;

    if (this.points.length > 0) {
      this.hasZ = this.points[0].hasZ;
      this.hasM = this.points[0].hasM;
    }
  }

  static Z(points?: Point[], srid?: number, ids?: number[]): MultiPoint {
    const multiPoint = new MultiPoint(points, srid, ids);
    multiPoint.hasZ = true;
    return multiPoint;
  }

  static M(points?: Point[], srid?: number, ids?: number[]): MultiPoint {
    const multiPoint = new MultiPoint(points, srid, ids);
    multiPoint.hasM = true;
    return multiPoint;
  }

  static ZM(points?: Point[], srid?: number, ids?: number[]): MultiPoint {
    const multiPoint = new MultiPoint(points, srid, ids);
    multiPoint.hasZ = true;
    multiPoint.hasM = true;
    return multiPoint;
  }

  static _parseWkt(value: WktParser, options: WktParseOptions): MultiPoint {
    const multiPoint = new MultiPoint();
    multiPoint.srid = options.srid;
    multiPoint.hasZ = options.hasZ;
    multiPoint.hasM = options.hasM;

    if (value.isMatch(["EMPTY"])) return multiPoint;

    value.expectGroupStart();
    multiPoint.points = multiPoint.points.concat(
      value.matchCoordinates(options),
    );
    value.expectGroupEnd();

    return multiPoint;
  }

  static _parseWkb(value: BinaryReader, options: WkbOptions): MultiPoint {
    const multiPoint = new MultiPoint();
    multiPoint.srid = options.srid;
    multiPoint.hasZ = options.hasZ || false;
    multiPoint.hasM = options.hasM || false;

    const pointCount = value.readUInt32();

    for (let i = 0; i < pointCount; i++)
      multiPoint.points.push(Geometry._parseWkb(value, options) as Point);

    return multiPoint;
  }

  static _parseTwkb(value: BinaryReader, options: TwkbOptions): MultiPoint {
    const multiPoint = new MultiPoint();
    multiPoint.hasZ = options.hasZ || false;
    multiPoint.hasM = options.hasM || false;

    if (options.isEmpty) return multiPoint;

    const previousPoint = new Point(
      0,
      0,
      options.hasZ ? 0 : undefined,
      options.hasM ? 0 : undefined,
    );
    const pointCount = value.readVarInt();

    if (options.hasIdList) {
      multiPoint.ids = [];

      for (let i = 0; i < pointCount; i++)
        multiPoint.ids.push(ZigZag.decode(value.readVarInt()));
    }

    for (let i = 0; i < pointCount; i++)
      multiPoint.points.push(
        Point._readTwkbPoint(value, options, previousPoint),
      );

    return multiPoint;
  }

  static _parseGeoJSON(value: GeoJSON.MultiPoint): MultiPoint {
    const multiPoint = new MultiPoint();

    if (value.coordinates.length > 0) {
      multiPoint.hasZ = value.coordinates[0].length > 2;
      multiPoint.hasM = value.coordinates[0].length > 3;
    }

    for (let i = 0; i < value.coordinates.length; i++)
      multiPoint.points.push(
        Point._parseGeoJSON({
          type: "Point",
          coordinates: value.coordinates[i],
        }),
      );

    return multiPoint;
  }

  toWkt(): string {
    if (this.points.length === 0)
      return this._getWktType(Types.wkt.MultiPoint, true);

    let wkt = this._getWktType(Types.wkt.MultiPoint, false) + "(";

    for (let i = 0; i < this.points.length; i++)
      wkt +=
        this._getWktCoordinate(
          this.points[i] as { x: number; y: number; z?: number; m?: number },
        ) + ",";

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

    this._writeWkbType(wkb, Types.wkb.MultiPoint, parentOptions);
    wkb.writeUInt32LE(this.points.length);

    for (let i = 0; i < this.points.length; i++)
      wkb.writeBuffer(this.points[i].toWkb(childOptions));

    return wkb.buffer;
  }

  toTwkb(options?: TwkbWriteOptions): Buffer {
    const twkb = new BinaryWriter(0, true);

    const precision = Geometry.getTwkbPrecision(
      options?.precision ?? 5,
      options?.zPrecision ?? 0,
      options?.mPrecision ?? 0,
    );
    const isEmpty = this.points.length === 0;
    const hasIdList = !!this.ids && this.ids.length > 0;

    if (hasIdList && this.ids!.length !== this.points.length)
      throw new Error("TWKB id list length must match the point count");

    this._writeTwkbHeader(
      twkb,
      Types.wkb.MultiPoint,
      precision,
      isEmpty,
      hasIdList,
    );

    if (this.points.length > 0) {
      twkb.writeVarInt(this.points.length);

      if (hasIdList)
        for (let i = 0; i < this.ids!.length; i++)
          twkb.writeVarInt(ZigZag.encode(this.ids![i]));

      const previousPoint = new Point(0, 0, 0, 0);
      for (let i = 0; i < this.points.length; i++)
        this.points[i]._writeTwkbPoint(twkb, precision, previousPoint);
    }

    return twkb.toBuffer();
  }

  _getWkbSize(): number {
    let size = 1 + 4 + 4;

    for (let i = 0; i < this.points.length; i++)
      size += this.points[i]._getWkbSize();

    return size;
  }

  toGeoJSON(options?: GeoJSONOptions): GeoJSONWithCrs<GeoJSON.MultiPoint> {
    const geoJSON = super.toGeoJSON(
      options,
    ) as GeoJSONWithCrs<GeoJSON.MultiPoint>;
    geoJSON.type = Types.geoJSON.MultiPoint as "MultiPoint";
    geoJSON.coordinates = [];

    for (let i = 0; i < this.points.length; i++)
      geoJSON.coordinates.push(this.points[i].toGeoJSON().coordinates);

    return geoJSON;
  }
}
