import { describe, expect, it } from "vitest";
import { BinaryReader, BinaryWriter } from "../../src/index";

describe("BinaryWriter", () => {
  it("writes unsigned integers", () => {
    const writer = new BinaryWriter(7);

    writer.writeUInt8(1);
    writer.writeUInt16LE(0x0302);
    writer.writeUInt32LE(0x07060504);

    expect(writer.buffer.toString("hex")).toBe("01020304050607");
    expect(writer.position).toBe(7);
  });

  it("writes big-endian integers", () => {
    const writer = new BinaryWriter(7);

    writer.writeUInt8(1);
    writer.writeUInt16BE(0x0203);
    writer.writeUInt32BE(0x04050607);

    expect(writer.buffer.toString("hex")).toBe("01020304050607");
  });

  it("writes signed integers", () => {
    const writer = new BinaryWriter(7);

    writer.writeInt8(-1);
    writer.writeInt16LE(-2);
    writer.writeInt32LE(-3);

    expect(writer.buffer.toString("hex")).toBe("fffefffdffffff");
  });

  it("writes floats and doubles", () => {
    const writer = new BinaryWriter(12);

    writer.writeFloatLE(1.5);
    writer.writeDoubleLE(2.5);

    expect(new BinaryReader(writer.buffer).readFloat()).toBe(1.5);
    expect(new BinaryReader(writer.buffer.subarray(4)).readDouble()).toBe(2.5);
  });

  it("writes buffers", () => {
    const writer = new BinaryWriter(4);

    writer.writeBuffer(Buffer.from([1, 2]));
    writer.writeBuffer(Buffer.from([3, 4]));

    expect(writer.buffer.toString("hex")).toBe("01020304");
  });

  it("resizes when allowed", () => {
    const writer = new BinaryWriter(1, true);

    writer.writeUInt16LE(1);

    expect(writer.buffer.length).toBe(2);
    expect(writer.position).toBe(2);
  });

  it("returns only the written bytes", () => {
    const writer = new BinaryWriter(0, true);

    writer.writeUInt32LE(1);
    writer.writeUInt32LE(2);

    expect(writer.buffer.length).toBeGreaterThanOrEqual(8);
    expect(writer.toBuffer().toString("hex")).toBe("0100000002000000");
  });

  it("throws when the buffer is too small", () => {
    const writer = new BinaryWriter(1);

    expect(() => writer.writeUInt16LE(1)).toThrow(/index out of range/);
  });

  it("writes variable length integers", () => {
    const cases: Array<[number, string]> = [
      [1, "01"],
      [300, "ac02"],
      [2 ** 31, "8080808008"],
      [2 ** 32, "8080808010"],
      [Number.MAX_SAFE_INTEGER, "ffffffffffffff0f"],
    ];

    for (const [value, hex] of cases) {
      const writer = new BinaryWriter(16);

      expect(writer.writeVarInt(value)).toBe(hex.length / 2);
      expect(writer.buffer.subarray(0, writer.position).toString("hex")).toBe(
        hex,
      );
      expect(new BinaryReader(writer.buffer).readVarInt()).toBe(value);
    }
  });

  it("rejects invalid variable length integers", () => {
    const writer = new BinaryWriter(8);

    expect(() => writer.writeVarInt(-1)).toThrow(RangeError);
    expect(() => writer.writeVarInt(1.5)).toThrow(RangeError);
    expect(() => writer.writeVarInt(Number.MAX_SAFE_INTEGER + 1)).toThrow(
      RangeError,
    );
  });
});
