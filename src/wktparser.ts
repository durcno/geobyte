import { Point } from "./point";
import { Types } from "./types";

export interface WktDimension {
  hasZ: boolean;
  hasM: boolean;
}

export interface WktParseOptions {
  srid?: number;
  hasZ: boolean;
  hasM: boolean;
}

const NUMBER_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const NUMBER_START_PATTERN = /[+\-\d.]/;

function isWhitespace(character: string): boolean {
  return /\s/.test(character);
}

function parseCoordinateToken(token: string): number {
  if (!NUMBER_PATTERN.test(token))
    throw new Error("Invalid coordinate value: " + token);

  const value = Number(token);

  if (!Number.isFinite(value))
    throw new Error("Invalid coordinate value: " + token);

  return value;
}

export class WktParser {
  value: string;
  position: number;

  constructor(value: string) {
    this.value = value;
    this.position = 0;
  }

  private _startsWith(token: string): boolean {
    if (this.position + token.length > this.value.length) return false;

    return (
      this.value
        .substring(this.position, this.position + token.length)
        .toUpperCase() === token.toUpperCase()
    );
  }

  match(tokens: string[]): string | null {
    this.skipWhitespaces();

    for (let i = 0; i < tokens.length; i++) {
      if (this._startsWith(tokens[i])) {
        this.position += tokens[i].length;
        return tokens[i];
      }
    }

    return null;
  }

  matchRegex(tokens: RegExp[]): RegExpMatchArray | null {
    this.skipWhitespaces();

    for (let i = 0; i < tokens.length; i++) {
      const match = this.value.substring(this.position).match(tokens[i]);

      if (match) {
        this.position += match[0].length;
        return match;
      }
    }

    return null;
  }

  isMatch(tokens: string[]): boolean {
    this.skipWhitespaces();

    for (let i = 0; i < tokens.length; i++) {
      if (this._startsWith(tokens[i])) {
        this.position += tokens[i].length;
        return true;
      }
    }

    return false;
  }

  matchType(): string {
    const geometryType = this.match([
      Types.wkt.Point,
      Types.wkt.LineString,
      Types.wkt.Polygon,
      Types.wkt.MultiPoint,
      Types.wkt.MultiLineString,
      Types.wkt.MultiPolygon,
      Types.wkt.GeometryCollection,
    ]);

    if (!geometryType) throw new Error("Expected geometry type");

    return geometryType;
  }

  matchDimension(): WktDimension {
    const dimension = this.match(["ZM", "Z", "M"]);

    switch (dimension) {
      case "ZM":
        return { hasZ: true, hasM: true };
      case "Z":
        return { hasZ: true, hasM: false };
      case "M":
        return { hasZ: false, hasM: true };
      default:
        return { hasZ: false, hasM: false };
    }
  }

  expectGroupStart(): void {
    if (!this.isMatch(["("])) throw new Error("Expected group start");
  }

  expectGroupEnd(): void {
    if (!this.isMatch([")"])) throw new Error("Expected group end");
  }

  matchCoordinate(options: WktParseOptions): Point {
    let match: RegExpMatchArray | null;

    if (options.hasZ && options.hasM)
      match = this.matchRegex([/^(\S*)\s+(\S*)\s+(\S*)\s+([^\s,)]*)/]);
    else if (options.hasZ || options.hasM)
      match = this.matchRegex([/^(\S*)\s+(\S*)\s+([^\s,)]*)/]);
    else match = this.matchRegex([/^(\S*)\s+([^\s,)]*)/]);

    if (!match) throw new Error("Expected coordinates");

    if (options.hasZ && options.hasM)
      return new Point(
        parseCoordinateToken(match[1]),
        parseCoordinateToken(match[2]),
        parseCoordinateToken(match[3]),
        parseCoordinateToken(match[4]),
      );

    if (options.hasZ)
      return new Point(
        parseCoordinateToken(match[1]),
        parseCoordinateToken(match[2]),
        parseCoordinateToken(match[3]),
      );

    if (options.hasM)
      return new Point(
        parseCoordinateToken(match[1]),
        parseCoordinateToken(match[2]),
        undefined,
        parseCoordinateToken(match[3]),
      );

    return new Point(
      parseCoordinateToken(match[1]),
      parseCoordinateToken(match[2]),
    );
  }

  matchCoordinates(options: WktParseOptions): Point[] {
    const coordinates: Point[] = [];

    do {
      const startsWithBracket = this.isMatch(["("]);

      coordinates.push(this.matchCoordinate(options));

      if (startsWithBracket) this.expectGroupEnd();
    } while (this.isMatch([","]));

    return coordinates;
  }

  isAtEnd(): boolean {
    this.skipWhitespaces();

    return this.position >= this.value.length;
  }

  peekCoordinateDimension(): number {
    const start = this.position;
    let position = this.position;
    const length = this.value.length;

    while (
      position < length &&
      (isWhitespace(this.value[position]) || this.value[position] === "(")
    )
      position++;

    if (
      position >= length ||
      !NUMBER_START_PATTERN.test(this.value[position])
    ) {
      this.position = start;
      return 0;
    }

    let count = 0;

    while (position < length && count < 4) {
      while (position < length && isWhitespace(this.value[position]))
        position++;

      if (
        position >= length ||
        this.value[position] === "," ||
        this.value[position] === ")"
      )
        break;

      const tokenStart = position;

      while (
        position < length &&
        !isWhitespace(this.value[position]) &&
        this.value[position] !== "," &&
        this.value[position] !== ")"
      )
        position++;

      if (position === tokenStart) break;

      count++;
    }

    this.position = start;

    return count;
  }

  skipWhitespaces(): void {
    while (
      this.position < this.value.length &&
      isWhitespace(this.value[this.position])
    )
      this.position++;
  }
}
