import {bench} from 'node:bench';

// Keep results observable without retaining an entire sample.
const results = new Array<unknown>(64);

/**
 * Measure a batch of synchronous calls and report individual operations.
 *
 * @param name Benchmark label.
 * @param fn Operation with prepared inputs.
 * @param iterations Calls per sample.
 */
export function measure(
  name: string,
  fn: () => unknown,
  iterations = 100000
): void {
  bench(name, b => {
    b.start();
    for (let i = 0; i < iterations; i++) {
      results[i % results.length] = fn();
    }
    b.end(iterations);
  });
}
