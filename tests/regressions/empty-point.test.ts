import { describe, expect, it } from "vitest";
import { Geometry, Point } from "../../src/index";
import {
  type DimensionKey,
  dimensionFixtures,
  fromHex,
} from "../helpers/fixtures";

const dimensions: DimensionKey[] = ["2D", "Z", "M", "ZM"];

describe("empty point conversions", () => {
  for (const dimension of dimensions) {
    const fixture = dimensionFixtures[dimension].emptyPoint;

    describe(dimension, () => {
      it("serializes parsed WKB to WKT", () => {
        expect(Geometry.parse(fromHex(fixture.wkb)).toWkt()).toBe(fixture.wkt);
      });

      it("serializes parsed WKB to GeoJSON", () => {
        expect(Geometry.parse(fromHex(fixture.wkb)).toGeoJSON()).toStrictEqual(
          fixture.geoJSON,
        );
      });

      it("serializes parsed WKB to TWKB", () => {
        expect(
          Geometry.parse(fromHex(fixture.wkb)).toTwkb().toString("hex"),
        ).toBe(fixture.twkb);
      });

      it("serializes parsed EWKB to EWKT", () => {
        expect(Geometry.parse(fromHex(fixture.ewkb)).toEwkt()).toBe(
          `SRID=4326;${fixture.wkt}`,
        );
      });

      it("serializes parsed EWKB to EWKB", () => {
        expect(
          Geometry.parse(fromHex(fixture.ewkb)).toEwkb().toString("hex"),
        ).toBe(fixture.ewkb);
      });

      it("serializes NaN coordinates as an empty point", () => {
        const point = new Point(NaN, NaN);

        expect(point.toWkt()).toBe("POINT EMPTY");
        expect(point.toGeoJSON()).toStrictEqual({
          type: "Point",
          coordinates: [],
        });
        expect(point.toTwkb().toString("hex")).toBe("a110");
      });
    });
  }
});
