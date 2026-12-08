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
import { Types } from "./types";
import type { WktParseOptions, WktParser } from "./wktparser";
import { ZigZag } from "./zigzag";

export class GeometryCollection extends Geometry {
  geometries: Geometry[];
  ids?: number[];

  constructor(geometries?: Geometry[], srid?: number, ids?: number[]) {
    super();

    this.geometries = geometries || [];
    this.ids = ids;
    this.srid = srid;

    if (this.geometries.length > 0) {
      this.hasZ = this.geometries[0].hasZ;
      this.hasM = this.geometries[0].hasM;
    }
  }

  static Z(
    geometries?: Geometry[],
    srid?: number,
    ids?: number[],
  ): GeometryCollection {
    const geometryCollection = new GeometryCollection(geometries, srid, ids);
    geometryCollection.hasZ = true;
    return geometryCollection;
  }

  static M(
    geometries?: Geometry[],
    srid?: number,
    ids?: number[],
  ): GeometryCollection {
    const geometryCollection = new GeometryCollection(geometries, srid, ids);
    geometryCollection.hasM = true;
    return geometryCollection;
  }

  static ZM(
    geometries?: Geometry[],
    srid?: number,
    ids?: number[],
  ): GeometryCollection {
    const geometryCollection = new GeometryCollection(geometries, srid, ids);
    geometryCollection.hasZ = true;
    geometryCollection.hasM = true;
    return geometryCollection;
  }

  static _parseWkt(
    value: WktParser,
    options: WktParseOptions,
  ): GeometryCollection {
    const geometryCollection = new GeometryCollection();
    geometryCollection.srid = options.srid;
    geometryCollection.hasZ = options.hasZ;
    geometryCollection.hasM = options.hasM;

    if (value.isMatch(["EMPTY"])) return geometryCollection;

    value.expectGroupStart();

    do {
      geometryCollection.geometries.push(Geometry._parseWktGeometry(value));
    } while (value.isMatch([","]));

    value.expectGroupEnd();

    if (
      !options.hasZ &&
      !options.hasM &&
      geometryCollection.geometries.length
    ) {
      const hasZ = geometryCollection.geometries[0].hasZ;
      const hasM = geometryCollection.geometries[0].hasM;

      if (
        geometryCollection.geometries.every(
          (geometry) => geometry.hasZ === hasZ && geometry.hasM === hasM,
        )
      ) {
        geometryCollection.hasZ = hasZ;
        geometryCollection.hasM = hasM;
      }
    }

    return geometryCollection;
  }

  static _parseWkb(
    value: BinaryReader,
    options: WkbOptions,
  ): GeometryCollection {
    const geometryCollection = new GeometryCollection();
    geometryCollection.srid = options.srid;
    geometryCollection.hasZ = options.hasZ || false;
    geometryCollection.hasM = options.hasM || false;

    const geometryCount = value.readUInt32();

    for (let i = 0; i < geometryCount; i++)
      geometryCollection.geometries.push(Geometry._parseWkb(value, options));

    return geometryCollection;
  }

  static _parseTwkb(
    value: BinaryReader,
    options: TwkbOptions,
  ): GeometryCollection {
    const geometryCollection = new GeometryCollection();
    geometryCollection.hasZ = options.hasZ || false;
    geometryCollection.hasM = options.hasM || false;

    if (options.isEmpty) return geometryCollection;

    const geometryCount = value.readVarInt();

    if (options.hasIdList) {
      geometryCollection.ids = [];

      for (let i = 0; i < geometryCount; i++)
        geometryCollection.ids.push(ZigZag.decode(value.readVarInt()));
    }

    for (let i = 0; i < geometryCount; i++)
      geometryCollection.geometries.push(Geometry._parseTwkbGeometry(value));

    return geometryCollection;
  }

  static _parseGeoJSON(value: GeoJSON.GeometryCollection): GeometryCollection {
    const geometryCollection = new GeometryCollection();

    for (let i = 0; i < value.geometries.length; i++)
      geometryCollection.geometries.push(
        Geometry._parseGeoJSONGeometry(value.geometries[i], true),
      );

    if (geometryCollection.geometries.length > 0) {
      geometryCollection.hasZ = geometryCollection.geometries[0].hasZ;
      geometryCollection.hasM = geometryCollection.geometries[0].hasM;
    }

    return geometryCollection;
  }

  toWkt(): string {
    if (this.geometries.length === 0)
      return this._getWktType(Types.wkt.GeometryCollection, true);

    let wkt = this._getWktType(Types.wkt.GeometryCollection, false) + "(";

    for (let i = 0; i < this.geometries.length; i++)
      wkt += this.geometries[i].toWkt() + ",";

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

    this._writeWkbType(wkb, Types.wkb.GeometryCollection, parentOptions);
    wkb.writeUInt32LE(this.geometries.length);

    for (let i = 0; i < this.geometries.length; i++)
      wkb.writeBuffer(this.geometries[i].toWkb(childOptions));

    return wkb.buffer;
  }

  toTwkb(options?: TwkbWriteOptions): Buffer {
    const twkb = new BinaryWriter(0, true);

    const precision = Geometry.getTwkbPrecision(
      options?.precision ?? 5,
      options?.zPrecision ?? 0,
      options?.mPrecision ?? 0,
    );
    const isEmpty = this.geometries.length === 0;
    const hasIdList = !!this.ids && this.ids.length > 0;

    if (hasIdList && this.ids!.length !== this.geometries.length)
      throw new Error("TWKB id list length must match the geometry count");

    this._writeTwkbHeader(
      twkb,
      Types.wkb.GeometryCollection,
      precision,
      isEmpty,
      hasIdList,
    );

    if (this.geometries.length > 0) {
      twkb.writeVarInt(this.geometries.length);

      if (hasIdList)
        for (let i = 0; i < this.ids!.length; i++)
          twkb.writeVarInt(ZigZag.encode(this.ids![i]));

      for (let i = 0; i < this.geometries.length; i++)
        twkb.writeBuffer(this.geometries[i].toTwkb(options));
    }

    return twkb.toBuffer();
  }

  _getWkbSize(): number {
    let size = 1 + 4 + 4;

    for (let i = 0; i < this.geometries.length; i++)
      size += this.geometries[i]._getWkbSize();

    return size;
  }

  toGeoJSON(
    options?: GeoJSONOptions,
  ): GeoJSONWithCrs<GeoJSON.GeometryCollection> {
    const geoJSON = super.toGeoJSON(
      options,
    ) as GeoJSONWithCrs<GeoJSON.GeometryCollection>;
    geoJSON.type = Types.geoJSON.GeometryCollection as "GeometryCollection";
    geoJSON.geometries = [];

    for (let i = 0; i < this.geometries.length; i++)
      geoJSON.geometries.push(
        this.geometries[i].toGeoJSON() as GeoJSON.Geometry,
      );

    return geoJSON;
  }
}
