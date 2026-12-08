import { describe, expect, it } from "vitest";
import { BinaryReader, Geometry } from "../../src/index";
import { dimensionFixtures, fromHex } from "../helpers/fixtures";

const representativeCases = [
  "emptyPoint",
  "emptyLineString",
  "emptyPolygon",
  "emptyMultiPoint",
  "emptyGeometryCollection",
  "point",
  "lineString",
  "polygon",
  "multiPointWithOnePoint",
  "multiLineStringWithOneLineString",
  "multiPolygonWithOnePolygon",
  "geometryCollectionWithPointAndLineString",
] as const;

describe("truncated buffers", () => {
  for (const caseName of representativeCases) {
    it(`rejects a truncated WKB for ${caseName}`, () => {
      const wkb = fromHex(dimensionFixtures["2D"][caseName].wkb);

      expect(() => Geometry.parse(wkb.subarray(0, wkb.length - 1))).toThrow(
        /Unexpected end of buffer|index out of range/,
      );
    });
  }

  it("rejects an empty buffer", () => {
    expect(() => Geometry.parse(Buffer.alloc(0))).toThrow(
      /Unexpected end of buffer/,
    );
  });

  it("rejects a buffer with only a byte order marker", () => {
    expect(() => Geometry.parse(Buffer.from([1]))).toThrow(
      /Unexpected end of buffer/,
    );
  });

  it("rejects an invalid WKB byte order", () => {
    expect(() =>
      Geometry.parse(Buffer.from([2, 1, 0, 0, 0, 0, 0, 0, 0])),
    ).toThrow(/Invalid WKB byte order/);
  });

  it("rejects truncated TWKB metadata", () => {
    expect(() => Geometry.parseTwkb(Buffer.from([0xa1]))).toThrow(
      /Unexpected end of buffer/,
    );
  });

  it("rejects a truncated TWKB varint", () => {
    const twkb = fromHex(dimensionFixtures["2D"].point.twkb);

    expect(() => Geometry.parseTwkb(twkb.subarray(0, twkb.length - 1))).toThrow(
      /Unexpected end of buffer/,
    );
  });
});

describe("BinaryReader bounds", () => {
  it("throws for truncated varints", () => {
    expect(() => new BinaryReader(Buffer.from([0x80])).readVarInt()).toThrow(
      /Unexpected end of buffer/,
    );
  });

  it("throws when a varint exceeds the safe integer range", () => {
    expect(() =>
      new BinaryReader(
        Buffer.from([
          0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x01,
        ]),
      ).readVarInt(),
    ).toThrow(/safe integer/);
  });

  it("reports remaining bytes", () => {
    const reader = new BinaryReader(Buffer.from([1, 2, 3]));

    expect(reader.remaining).toBe(3);
    reader.readUInt8();
    expect(reader.remaining).toBe(2);
  });
});
