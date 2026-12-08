# Agent Instructions for geobyte

geobyte is a maintained TypeScript fork of [wkx](https://github.com/cschwarz/wkx):
a WKT/WKB/EWKT/EWKB/TWKB/GeoJSON parser and serializer. The TypeScript source
started from the Durcno port of wkx.

- Runtime: Node.js >= 26.13
- Language: TypeScript 7.1 beta
- Module format: ESM only
- Package manager: pnpm 12
- License: MIT (upstream wkx MIT notice is retained)
- Repository: `github.com/durcno/geobyte`

## Commands

| Command | Does |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm test` | Run the Vitest suite |
| `pnpm test:coverage` | Run tests with coverage thresholds |
| `pnpm tsclint` | Typecheck `src/` and config files |
| `pnpm tsclint-tests` | Typecheck `tests/` |
| `pnpm test-types` | Compile-time API checks in `type-tests/` |
| `pnpm lint` · `pnpm fix` | Biome lint · Biome auto fixes |
| `pnpm format` · `pnpm format-dry` | Format and write · check formatting only |
| `pnpm build` | Build `dist/index.mjs` and `dist/index.d.mts` with tsdown |
| `pnpm check` | The full local verification pipeline |

## Layout

```
src/
├── index.ts                # Public exports; imports parser for side effects
├── geometry.ts             # Base class, options, WKB/TWKB headers, GeoJSON CRS
├── parser.ts               # parse / parseTwkb / parseGeoJSON + internal statics
├── wktparser.ts            # WKT tokenizer, dimension inference, validation
├── binaryreader.ts         # Bounds-checked binary reads and varints
├── binarywriter.ts         # Binary writes and varints
├── zigzag.ts               # TWKB zig-zag encoding
├── point.ts
├── linestring.ts
├── polygon.ts
├── multipoint.ts
├── multilinestring.ts
├── multipolygon.ts
└── geometrycollection.ts

tests/
├── fixtures/               # Upstream wkx JSON fixtures (copied, attributed)
├── helpers/                # Fixture loader and geometry literal evaluator
├── compatibility/          # Fixture matrix and upstream behavior tests
├── regressions/            # One file per historical bug or fixed edge case
└── primitives/             # BinaryReader, BinaryWriter, WktParser tests

type-tests/                 # Compile-time public API assertions
skills/geobyte/SKILL.md     # Official agent usage skill
```

## Testing rules

- The compatibility suite is the contract. Every fixture case must parse and
  serialize across WKT, EWKT, WKB, WKB XDR, EWKB, EWKB XDR, EWKB without SRID,
  TWKB, and GeoJSON.
- Add a focused test in `tests/regressions/` for every bug fix or behavior
  change. Do not delete compatibility coverage to make a fix pass.
- Add or update `type-tests/` whenever a public signature changes.
- Prefer `toStrictEqual` for geometry objects so class fields and `undefined`
  properties are compared.
- Test fixtures are copied from upstream at `v0.5.0`; keep the attribution note
  in `tests/fixtures/README.md` when updating them.
- Fetch upstream wkx with `git fetch https://github.com/cschwarz/wkx.git` or a
  temporary clone when comparing behavior; do not add a checkout to this repo.

## Conventions

- ESM only; relative imports inside `src/`, `node:` prefix for builtins.
- Avoid `any` and `never` in public types. Use `unknown`, type guards, or
  explicit interfaces.
- `Geometry.parse` accepts `string | Uint8Array`; internal parse functions use
  `BinaryReader`/`WktParser`.
- WKT keywords are case-insensitive; whitespace is skipped everywhere.
- TWKB IDs are exposed as `ids?: number[]` on collection geometries.
- Keep WKB and TWKB wire formats compatible with wkx for valid inputs.
- Comments: brief and scannable. No history, ticket numbers, or dates in code
  comments. Document behavior in README instead.
- Do not describe a fix in a comment; encode it in a regression test.

## Intentional differences from wkx

- ESM-only, Node >= 26.13.
- Invalid WKT numbers and trailing input throw.
- Empty WKB points serialize as `POINT EMPTY`, `[]`, and empty TWKB.
- `toWkb()` always emits standard OGC WKB; `toEwkb()` emits SRID and EWKB flags.
- `toEwkb()` without an SRID writes SRID `0` and valid EWKB flags.
- `toEwkt()` without an SRID writes `SRID=0;`.
- Implicit Z WKT is inferred from the first coordinate.
- GeoJSON default SRID can be disabled or overridden.
- TWKB supports precision options and ID lists.

## Release

Releases use cngpac. Add a changenote with `pnpm exec cngpac change`, then
`pnpm exec cngpac prepare release --push`. The `version` workflow publishes to
npm with provenance and creates a GitHub release.

## Documentation

There is no documentation website. README is the user-facing reference; keep it
current when the public API changes.

## Skill

The official usage skill lives at `skills/geobyte/SKILL.md` and is installed with
`npx skills add https://github.com/durcno/geobyte --skill geobyte`. Update it whenever
public API, format behavior, options, or error messages change. Keep it
usage-focused; maintainer instructions stay in this file.
