function assertSafeInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value))
    throw new RangeError(`${name} must be a safe integer`);
}

export function encode(value: number): number {
  assertSafeInteger(value, "ZigZag value");
  const encoded = value < 0 ? -2 * value - 1 : 2 * value;
  assertSafeInteger(encoded, "ZigZag encoded value");
  return encoded;
}

export function decode(value: number): number {
  assertSafeInteger(value, "ZigZag value");
  if (value < 0) throw new RangeError("ZigZag value must not be negative");
  return value % 2 === 0 ? value / 2 : -(value + 1) / 2;
}

export const ZigZag = { encode, decode };
