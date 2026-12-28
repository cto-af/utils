# @cto.af/utils

Small, reusable TypeScript utilities for browsers and Node.js. Keep
protocol-specific behavior in the consuming package. Check `git status` and
preserve existing work, including staged changes. Whenever you edit
`.gitignore`, sort its entries while preserving order-dependent rules.

## Runtime requirements

- Everything in `src/` must work in a browser without runtime dependencies,
  Node polyfills, or bundler shims. Do not import Node modules or use
  `Buffer`, even as a performance optimization.
- Guard access to optional globals. For example, `isCI()` must work when
  `process` is absent. Node APIs are fine in tests, benchmarks, and tooling.
- Prefer native methods where available. Check capabilities at runtime with
  `typeof ... === 'function'`. TypeScript's ESNext declarations do not
  guarantee runtime support. Keep browser-compatible fallbacks for newer
  features such as typed-array codecs and `Promise.withResolvers`.
- Keep the package's Node.js minimum (currently 22) independent of the
  newer runtime needed to run benchmarks.

## Source and API conventions

- `src/index.ts` exports general utilities from `@cto.af/utils`.
  `src/u8.ts` exports byte utilities from `@cto.af/utils/u8`.
  Keep alternate byte implementations in `src/u8Impl.ts`, which is internal.
- Use ESM and explicit `.ts` extensions in relative source imports.
  TypeScript rewrites them to `.js` in `lib/`. Tests and benchmarks import
  the compiled JavaScript. Treat `lib/`, `coverage/`, and `docs/` as generated.
- Follow `eslint.config.js` and nearby code. Use two spaces, single quotes,
  semicolons, and descriptive TypeDoc comments for public APIs.
- Preserve the spelling of existing conversion functions. Respect
  `byteOffset` and `byteLength` when working with views. Never read unrelated
  bytes from the backing buffer.
- `uBigIntToU8` encodes unsigned big-endian integers in the minimum number
  of bytes. Zero is one zero byte. Reject negative values and keep the API
  free of length or padding options. `u8toUBigInt` decodes empty input as zero.
- Base64url output is unpadded. Accept padded and unpadded input. Preserve
  the existing decoder's accepted inputs and error behavior when optimizing.
- `u8equal` checks identity first and stops at the first difference.
  It is unsuitable for constant-time comparisons.

## Development and verification

Use the pnpm version pinned in `package.json`. Run commands from this
repository root unless noted otherwise.

- `pnpm install --frozen-lockfile` installs locked dependencies.
- `pnpm run ts` runs `tsc -b` using the root project references. Shared
  options live in `tsconfig.base.json`. The source project emits JavaScript
  and declarations into `lib/`. The test and benchmark projects reference
  the source project and use `noEmit`. All three projects store incremental
  build metadata in `.build/`. Rebuild before running a focused test such
  as `node --test test/u8.test.ts`.
- Tests use native type stripping (Node 22.18+ on the 22.x line). Use only
  erasable syntax.
- `pnpm test` builds, type-checks tests, runs the Node test suite with coverage, and rebuilds.
  `pnpm run test:all` exercises Node 22, 24, and 26.
- `pnpm run lint` includes TypeScript tests and benchmarks.
- `pnpm run docs` generates TypeDoc documentation. `pnpm run build` runs
  tests, lint, documentation generation, and benchmarks.

Add regression tests for fixes. Exercise the public API and test native and
fallback implementations against shared expectations, even on runtimes
that normally select the native path. Use `node:test` context mocks for
automatic cleanup where possible. Byte helpers should cover empty inputs,
nonzero view offsets, boundaries, and invalid inputs as applicable. Preserve
the current full coverage. For browser-sensitive changes, verify behavior
without Node globals. Distinguish a Node smoke check from a browser run.

## Benchmarks

Run `pnpm run benchmark` on Node.js 26.9+ with experimental `node:bench`.
Node strips types directly from the suites. Use erasable syntax and add cases
in `benchmarks/*.bench.ts` with `measure` or `measureBytes` from `@cto.af/bench`.
Use the published `@cto.af/bench/reporter` for results and comparisons. Prepare
inputs outside timed loops. Compare native and fallback paths on identical
data at 32 bytes, 1 KiB, and 16 KiB where applicable. Check correctness
before comparing rates. Report the runtime and input size with results.

## Dependency maintenance

Use the globally installed `sweep` CLI directly. Run `sweep scan` or
`sweep next` from `~/maint`. Run `sweep update`, `sweep pr`, or
`sweep release` from the target repository root without a repository argument.

For TypeDoc advisories GHSA-c859-jr93-m5j4 and GHSA-g3hv-75wg-m249, check
for a compatible upstream fix first (TypeStrong/typedoc PR #3177). If still
on affected TypeDoc 0.28.20, follow the tested workaround in
`~/maint/@cto.af/ncurc`. Keep advisories enabled. Verify minimatch
safety and compatibility, merge the scoped override and patch settings in
`pnpm-workspace.yaml`, and update the lockfile. Verify a frozen install,
`pnpm run docs`, and `pnpm audit`. Remove the workaround once fixed upstream.
