import { Buffer } from "node:buffer";

export class BinaryReader {
  buffer: Buffer;
  position: number;
  isBigEndian: boolean;

  constructor(buffer: Uint8Array, isBigEndian: boolean = false) {
    this.buffer = Buffer.isBuffer(buffer)
      ? buffer
      : Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    this.position = 0;
    this.isBigEndian = isBigEndian;
  }

  get remaining(): number {
    return this.buffer.length - this.position;
  }

  private _read(
    readLE: (offset: number) => number,
    readBE: (offset: number) => number,
    size: number,
  ): number {
    this._ensureRemaining(size);

    let value: number;

    if (this.isBigEndian) value = readBE.call(this.buffer, this.position);
    else value = readLE.call(this.buffer, this.position);

    this.position += size;

    return value;
  }

  private _ensureRemaining(size: number): void {
    if (size < 0 || this.position + size > this.buffer.length)
      throw new RangeError("Unexpected end of buffer");
  }

  readUInt8(): number {
    return this._read(
      Buffer.prototype.readUInt8,
      Buffer.prototype.readUInt8,
      1,
    );
  }

  readUInt16(): number {
    return this._read(
      Buffer.prototype.readUInt16LE,
      Buffer.prototype.readUInt16BE,
      2,
    );
  }

  readUInt32(): number {
    return this._read(
      Buffer.prototype.readUInt32LE,
      Buffer.prototype.readUInt32BE,
      4,
    );
  }

  readInt8(): number {
    return this._read(Buffer.prototype.readInt8, Buffer.prototype.readInt8, 1);
  }

  readInt16(): number {
    return this._read(
      Buffer.prototype.readInt16LE,
      Buffer.prototype.readInt16BE,
      2,
    );
  }

  readInt32(): number {
    return this._read(
      Buffer.prototype.readInt32LE,
      Buffer.prototype.readInt32BE,
      4,
    );
  }

  readFloat(): number {
    return this._read(
      Buffer.prototype.readFloatLE,
      Buffer.prototype.readFloatBE,
      4,
    );
  }

  readDouble(): number {
    return this._read(
      Buffer.prototype.readDoubleLE,
      Buffer.prototype.readDoubleBE,
      8,
    );
  }

  readVarInt(): number {
    let result = 0;
    let multiplier = 1;
    let bytesRead = 0;

    while (true) {
      this._ensureRemaining(1);

      const nextByte = this.buffer[this.position++];
      result += (nextByte & 0x7f) * multiplier;
      bytesRead++;

      if (nextByte < 0x80) break;
      if (bytesRead > 8)
        throw new RangeError("VarInt exceeds the safe integer range");

      multiplier *= 128;
    }

    if (!Number.isSafeInteger(result))
      throw new RangeError("VarInt exceeds the safe integer range");

    return result;
  }
}
