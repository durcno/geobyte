import { describe, expect, it } from "vitest";
import { WktParser } from "../../src/index";

describe("WktParser", () => {
  it("matches geometry types and dimensions", () => {
    const parser = new WktParser("POINT Z (1 2 3)");

    expect(parser.matchType()).toBe("POINT");
    expect(parser.matchDimension()).toStrictEqual({ hasZ: true, hasM: false });
    parser.expectGroupStart();
    expect(parser.matchCoordinate({ hasZ: true, hasM: false })).toStrictEqual(
      expect.objectContaining({ x: 1, y: 2, z: 3 }),
    );
    parser.expectGroupEnd();
    expect(parser.isAtEnd()).toBe(true);
  });

  it("matches case-insensitively", () => {
    const parser = new WktParser("pointzm(1 2 3 4)");

    expect(parser.matchType()).toBe("POINT");
    expect(parser.matchDimension()).toStrictEqual({ hasZ: true, hasM: true });
  });

  it("skips all whitespace", () => {
    const parser = new WktParser(" \n\t POINT");

    expect(parser.match(["POINT"])).toBe("POINT");
    expect(parser.isAtEnd()).toBe(true);
  });

  it("matches SRID prefixes", () => {
    const parser = new WktParser("srid=4326;POINT(1 2)");

    expect(parser.matchRegex([/^SRID=(\d+);/i])?.[1]).toBe("4326");
    expect(parser.matchType()).toBe("POINT");
  });

  it("peeks the coordinate dimension without consuming input", () => {
    const parser = new WktParser("POINT(1 2 3)");

    parser.matchType();
    expect(parser.position).toBe(5);
    expect(parser.peekCoordinateDimension()).toBe(3);
    expect(parser.position).toBe(5);
  });

  it("peeks through nested group starts", () => {
    const parser = new WktParser("POLYGON((1 2 3,4 5 6,1 2 3))");

    parser.matchType();
    expect(parser.peekCoordinateDimension()).toBe(3);
  });

  it("returns zero for non-coordinate starts", () => {
    const parser = new WktParser("EMPTY");

    expect(parser.peekCoordinateDimension()).toBe(0);
    expect(parser.position).toBe(0);
  });

  it("parses coordinate lists with and without brackets", () => {
    const parser = new WktParser("(1 2),(3 4)");

    expect(parser.matchCoordinates({ hasZ: false, hasM: false })).toStrictEqual(
      [
        expect.objectContaining({ x: 1, y: 2 }),
        expect.objectContaining({ x: 3, y: 4 }),
      ],
    );
    expect(parser.isAtEnd()).toBe(true);
  });

  it("rejects invalid coordinate values", () => {
    const parser = new WktParser("1 nope");

    expect(() => parser.matchCoordinate({ hasZ: false, hasM: false })).toThrow(
      /Invalid coordinate value/,
    );
  });

  it("rejects missing coordinate values", () => {
    const parser = new WktParser("1");

    expect(() => parser.matchCoordinate({ hasZ: false, hasM: false })).toThrow(
      /Expected coordinates/,
    );
  });
});
