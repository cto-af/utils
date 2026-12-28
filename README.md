# @cto.af/utils

Small utils useful across all of my projects.

## Installation

```sh
npm install @cto.af/utils
```

## API

Full [API documentation](http://cto-af.github.io/utils/) is available.

---
[![Build Status](https://github.com/cto-af/utils/workflows/Tests/badge.svg)](https://github.com/cto-af/utils/actions?query=workflow%3ATests)
[![codecov](https://codecov.io/github/cto-af/utils/graph/badge.svg?token=qWFnmopDdG)](https://codecov.io/github/cto-af/utils)

## Benchmarks

Run `pnpm run benchmark` with Node.js 26.9 or later. The script builds the
package and type-checks the benchmarks. The experimental `node:bench` runner
executes the TypeScript files using native type stripping. The suites use
`@cto.af/bench` for measurement and reporting. Each result reports
operations per second after four warmup samples and ten measured samples.

The byte benchmarks use the same prepared inputs for each implementation
at 32 bytes, 1 KiB, and 16 KiB. Compare rates at the same input size.

The reporter groups byte operations by input size and shows native and
fallback implementations on adjacent rows. Rates are operations per second
(K = thousand, M = million). The ± percentage gives the half-width of the
95% confidence interval relative to the mean.

Outside CI, each successful run without skipped cases saves the summaries
in `benchmarks/results.json` (the shared baseline). The first run establishes
a baseline. Later runs compare matching names and sizes before replacing
that file. Failed or filtered runs leave the baseline intact.

The change table compares median operations per second. To reduce noise,
the faster median's lower confidence bound must exceed 1.25 times the
slower median's upper bound. Positive percentages indicate speedups and
negative percentages indicate slowdowns. These notices do not fail the build.
