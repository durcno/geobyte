import { describe, expect, it } from "vitest";
import { BinaryReader } from "../../src/index";

describe("BinaryReader", () => {
  it("reads unsigned little-endian integers", () => {
    const reader = new BinaryReader(Buffer.from([0x01, 0x02, 0x03, 0x04]));

    expect(reader.readUInt8()).toBe(1);
    expect(reader.readUInt16()).toBe(0x0302);
    expect(reader.position).toBe(3);
  });

  it("reads unsigned big-endian integers", () => {
    const reader = new BinaryReader(
      Buffer.from([0x01, 0x02, 0x03, 0x04]),
      true,
    );

    expect(reader.readUInt16()).toBe(0x0102);
  });

  it("reads unsigned 32-bit integers", () => {
    expect(
      new BinaryReader(Buffer.from([0x01, 0x02, 0x03, 0x04])).readUInt32(),
    ).toBe(0x04030201);
    expect(
      new BinaryReader(
        Buffer.from([0x01, 0x02, 0x03, 0x04]),
        true,
      ).readUInt32(),
    ).toBe(0x01020304);
  });

  it("reads signed integers", () => {
    expect(new BinaryReader(Buffer.from([0xff])).readInt8()).toBe(-1);
    expect(new BinaryReader(Buffer.from([0xfe, 0xff])).readInt16()).toBe(-2);
    expect(
      new BinaryReader(Buffer.from([0xfe, 0xff, 0xff, 0xff])).readInt32(),
    ).toBe(-2);
    expect(
      new BinaryReader(Buffer.from([0xff, 0xff, 0xff, 0xfe]), true).readInt32(),
    ).toBe(-2);
  });

  it("reads floats and doubles", () => {
    const floatBuffer = Buffer.alloc(4);
    floatBuffer.writeFloatLE(1.5);

    const doubleBuffer = Buffer.alloc(8);
    doubleBuffer.writeDoubleBE(2.5);

    expect(new BinaryReader(floatBuffer).readFloat()).toBe(1.5);
    expect(new BinaryReader(doubleBuffer, true).readDouble()).toBe(2.5);
  });

  it("reads variable length integers", () => {
    expect(new BinaryReader(Buffer.from([0x01])).readVarInt()).toBe(1);
    expect(new BinaryReader(Buffer.from([0xac, 0x02])).readVarInt()).toBe(300);
    expect(
      new BinaryReader(
        Buffer.from([0x80, 0x80, 0x80, 0x80, 0x10]),
      ).readVarInt(),
    ).toBe(2 ** 32);
  });

  it("throws when reading past the end", () => {
    expect(() => new BinaryReader(Buffer.from([])).readUInt8()).toThrow(
      /Unexpected end of buffer/,
    );
    expect(() => new BinaryReader(Buffer.from([1])).readUInt32()).toThrow(
      /Unexpected end of buffer/,
    );
  });
});
