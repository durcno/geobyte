import { describe, expect, it } from "vitest";
import { Geometry, Point } from "../../src/index";

describe("TWKB compatibility", () => {
  it("parses a point with a size attribute", () => {
    expect(Geometry.parseTwkb(Buffer.from("0102020204", "hex"))).toStrictEqual(
      new Point(1, 2),
    );
  });

  it("parses a point with a bounding box", () => {
    expect(
      Geometry.parseTwkb(Buffer.from("0101020004000204", "hex")),
    ).toStrictEqual(new Point(1, 2));
  });

  it("parses a point with extended precision", () => {
    expect(
      Geometry.parseTwkb(Buffer.from("01080302040608", "hex")),
    ).toStrictEqual(new Point(1, 2, 3, 4));
  });

  it("parses a point with extended precision and a bounding box", () => {
    expect(
      Geometry.parseTwkb(Buffer.from("010903020004000600080002040608", "hex")),
    ).toStrictEqual(new Point(1, 2, 3, 4));
  });

  it("serializes a small point", () => {
    expect(new Point(1, 2).toTwkb().toString("hex")).toBe("a100c09a0c80b518");
  });

  it("serializes a large point", () => {
    expect(new Point(10000, 20000).toTwkb().toString("hex")).toBe(
      "a10080a8d6b90780d0acf30e",
    );
  });
});
