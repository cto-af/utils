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
package and runs the experimental `node:bench` runner. Each result reports
operations per second after four warmup samples and ten measured samples.

The byte benchmarks use the same prepared inputs for each implementation
at 32 bytes, 1 KiB, and 16 KiB. Compare rates at the same input size.
