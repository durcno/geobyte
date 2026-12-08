import { describe, expect, it } from "vitest";
import { Geometry } from "../../src/index";
import {
  allFixtureEntries,
  buildGeometry,
  expectedGeoJSONGeometry,
  expectedGeometry,
  expectedWkbGeometry,
  fromHex,
  issueFixtures,
} from "../helpers/fixtures";

const fixtureEntries = allFixtureEntries();

describe("upstream fixture compatibility", () => {
  for (const [dimension, caseName, fixture] of fixtureEntries) {
    describe(`${dimension} / ${caseName}`, () => {
      it("parses WKT", () => {
        expect(Geometry.parse(fixture.wkt)).toStrictEqual(
          expectedGeometry(fixture),
        );
      });

      it("parses EWKT", () => {
        const expected = expectedGeometry(fixture);
        expected.srid = 4326;

        expect(Geometry.parse(`SRID=4326;${fixture.wkt}`)).toStrictEqual(
          expected,
        );
      });

      it("parses WKB", () => {
        const expected = expectedWkbGeometry(fixture);
        expected.srid = undefined;

        expect(Geometry.parse(fromHex(fixture.wkb))).toStrictEqual(expected);
      });

      it("parses WKB XDR", () => {
        const expected = expectedWkbGeometry(fixture);
        expected.srid = undefined;

        expect(Geometry.parse(fromHex(fixture.wkbXdr))).toStrictEqual(expected);
      });

      it("parses EWKB", () => {
        const expected = expectedWkbGeometry(fixture);
        expected.srid = 4326;

        expect(Geometry.parse(fromHex(fixture.ewkb))).toStrictEqual(expected);
      });

      it("parses EWKB XDR", () => {
        const expected = expectedWkbGeometry(fixture);
        expected.srid = 4326;

        expect(Geometry.parse(fromHex(fixture.ewkbXdr))).toStrictEqual(
          expected,
        );
      });

      it("parses EWKB without SRID", () => {
        const expected = expectedWkbGeometry(fixture);
        expected.srid = undefined;

        expect(Geometry.parse(fromHex(fixture.ewkbNoSrid))).toStrictEqual(
          expected,
        );
      });

      it("parses EWKB XDR without SRID", () => {
        const expected = expectedWkbGeometry(fixture);
        expected.srid = undefined;

        expect(Geometry.parse(fromHex(fixture.ewkbXdrNoSrid))).toStrictEqual(
          expected,
        );
      });

      it("parses TWKB", () => {
        const expected = expectedGeometry(fixture);
        expected.srid = undefined;

        expect(Geometry.parseTwkb(fromHex(fixture.twkb))).toStrictEqual(
          expected,
        );
      });

      it("parses GeoJSON", () => {
        const expected = expectedGeoJSONGeometry(fixture);
        expected.srid = 4326;

        expect(Geometry.parseGeoJSON(fixture.geoJSON)).toStrictEqual(expected);
      });

      it("serializes WKT", () => {
        expect(expectedGeometry(fixture).toWkt()).toBe(fixture.wkt);
      });

      it("serializes WKB", () => {
        expect(expectedWkbGeometry(fixture).toWkb().toString("hex")).toBe(
          fixture.wkb,
        );
      });

      it("serializes EWKT", () => {
        const geometry = expectedGeometry(fixture);
        geometry.srid = 4326;

        expect(geometry.toEwkt()).toBe(`SRID=4326;${fixture.wkt}`);
      });

      it("serializes EWKB", () => {
        const geometry = expectedWkbGeometry(fixture);
        geometry.srid = 4326;

        expect(geometry.toEwkb().toString("hex")).toBe(fixture.ewkb);
      });

      it("serializes TWKB", () => {
        expect(expectedWkbGeometry(fixture).toTwkb().toString("hex")).toBe(
          fixture.twkb,
        );
      });

      it("serializes GeoJSON", () => {
        expect(expectedGeoJSONGeometry(fixture).toGeoJSON()).toStrictEqual(
          fixture.geoJSON,
        );
      });

      it("round-trips WKB to WKT", () => {
        expect(Geometry.parse(fromHex(fixture.wkb)).toWkt()).toBe(fixture.wkt);
      });

      it("round-trips WKB to GeoJSON", () => {
        expect(Geometry.parse(fromHex(fixture.wkb)).toGeoJSON()).toStrictEqual(
          fixture.geoJSON,
        );
      });

      it("round-trips WKB to TWKB", () => {
        const geometry = Geometry.parse(fromHex(fixture.wkb));

        expect(geometry.toTwkb().toString("hex")).toBe(fixture.twkb);
      });

      it("round-trips WKB XDR to WKB", () => {
        expect(
          Geometry.parse(fromHex(fixture.wkbXdr)).toWkb().toString("hex"),
        ).toBe(fixture.wkb);
      });

      it("round-trips EWKB XDR to EWKB", () => {
        expect(
          Geometry.parse(fromHex(fixture.ewkbXdr)).toEwkb().toString("hex"),
        ).toBe(fixture.ewkb);
      });

      it("normalizes EWKB to WKB", () => {
        expect(
          Geometry.parse(fromHex(fixture.ewkb)).toWkb().toString("hex"),
        ).toBe(fixture.wkb);
      });

      it("normalizes GeoJSON to WKB", () => {
        expect(
          Geometry.parseGeoJSON(fixture.geoJSON).toWkb().toString("hex"),
        ).toBe(expectedGeoJSONGeometry(fixture).toWkb().toString("hex"));
      });

      it("round-trips TWKB to WKB", () => {
        expect(
          Geometry.parseTwkb(fromHex(fixture.twkb)).toWkb().toString("hex"),
        ).toBe(fixture.wkb);
      });

      it("round-trips TWKB to WKT", () => {
        expect(Geometry.parseTwkb(fromHex(fixture.twkb)).toWkt()).toBe(
          fixture.wkt,
        );
      });

      it("round-trips GeoJSON to WKT", () => {
        expect(
          Geometry.parseGeoJSON(fixture.geoJSON, { srid: false }).toWkt(),
        ).toBe(expectedGeoJSONGeometry(fixture).toWkt());
      });

      it("round-trips GeoJSON to GeoJSON", () => {
        expect(
          Geometry.parseGeoJSON(fixture.geoJSON).toGeoJSON(),
        ).toStrictEqual(fixture.geoJSON);
      });

      it("serializes WKT to WKB", () => {
        expect(Geometry.parse(fixture.wkt).toWkb().toString("hex")).toBe(
          fixture.wkb,
        );
      });

      it("serializes WKT to TWKB", () => {
        expect(Geometry.parse(fixture.wkt).toTwkb().toString("hex")).toBe(
          fixture.twkb,
        );
      });

      it("serializes WKT to GeoJSON", () => {
        expect(Geometry.parse(fixture.wkt).toGeoJSON()).toStrictEqual(
          fixture.geoJSON,
        );
      });
    });
  }
});

describe("upstream issue fixtures", () => {
  it("parses the large polygon without overflowing the stack", () => {
    expect(buildGeometry(issueFixtures["#31"].geometry).toWkt()).toBe(
      issueFixtures["#31"].wkt,
    );
    expect(Geometry.parse(issueFixtures["#31"].wkt).toWkt()).toBe(
      issueFixtures["#31"].wkt,
    );
  });
});
