import { describe, expect, it } from "vitest";
import { Geometry } from "../../src/index";

describe("invalid inputs", () => {
  it("rejects non-string, non-binary parse inputs", () => {
    expect(() => Geometry.parse(1 as unknown as string)).toThrow(
      /string or Uint8Array/,
    );
    expect(() => Geometry.parse({} as unknown as string)).toThrow(
      /string or Uint8Array/,
    );
  });

  it("rejects unsupported WKB geometry types", () => {
    expect(() =>
      Geometry.parse(Buffer.from("010800000000000000", "hex")),
    ).toThrow(/GeometryType 8 not supported/);
  });

  it("rejects unsupported TWKB geometry types", () => {
    expect(() =>
      Geometry.parseTwkb(Buffer.from("a800c09a0c80b518", "hex")),
    ).toThrow(/GeometryType 8 not supported/);
  });

  it("rejects unsupported GeoJSON types", () => {
    expect(() => Geometry.parseGeoJSON({ type: "TEST" } as never)).toThrow(
      /GeometryType TEST not supported/,
    );
  });

  it("rejects unsupported WKT types", () => {
    expect(() => Geometry.parse("TEST(1 2)")).toThrow(/Expected geometry type/);
  });
});
