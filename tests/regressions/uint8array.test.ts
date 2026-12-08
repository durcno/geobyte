import { describe, expect, it } from "vitest";
import { BinaryReader, Geometry } from "../../src/index";
import {
  dimensionFixtures,
  expectedWkbGeometry,
  fromHex,
} from "../helpers/fixtures";

describe("Uint8Array input", () => {
  const fixture = dimensionFixtures["2D"].point;
  const wkb = fromHex(fixture.wkb);
  const expected = expectedWkbGeometry(fixture);
  expected.srid = undefined;

  it("parses a plain Uint8Array", () => {
    expect(Geometry.parse(new Uint8Array(wkb))).toStrictEqual(expected);
  });

  it("parses a Buffer subarray", () => {
    const backing = Buffer.alloc(4 + wkb.length + 4);
    wkb.copy(backing, 4);

    expect(Geometry.parse(backing.subarray(4, 4 + wkb.length))).toStrictEqual(
      expected,
    );
  });

  it("parses a Uint8Array view with an offset", () => {
    const backing = Buffer.alloc(4 + wkb.length + 4);
    wkb.copy(backing, 4);

    const view = new Uint8Array(
      backing.buffer,
      backing.byteOffset + 4,
      wkb.length,
    );

    expect(Geometry.parse(view)).toStrictEqual(expected);
  });

  it("parses TWKB from a Uint8Array view", () => {
    const twkb = fromHex(fixture.twkb);
    const backing = Buffer.alloc(3 + twkb.length);
    twkb.copy(backing, 3);

    const view = new Uint8Array(
      backing.buffer,
      backing.byteOffset + 3,
      twkb.length,
    );

    expect(Geometry.parseTwkb(view)).toStrictEqual(
      expectedWkbGeometry(fixture),
    );
  });

  it("preserves the view in BinaryReader", () => {
    const backing = Buffer.alloc(4 + wkb.length);
    wkb.copy(backing, 4);

    const reader = new BinaryReader(
      new Uint8Array(backing.buffer, backing.byteOffset + 4, wkb.length),
    );

    expect(reader.buffer.length).toBe(wkb.length);
    expect(reader.readInt8()).toBe(1);
  });

  it("rejects non-view inputs", () => {
    expect(() =>
      Geometry.parse(new ArrayBuffer(1) as unknown as Uint8Array),
    ).toThrow(/string or Uint8Array/);
  });
});
