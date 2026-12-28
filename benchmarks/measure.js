import {bench} from 'node:bench';

// Keep results observable without retaining an entire sample.
const results = new Array(64);

/**
 * Measure a batch of synchronous calls and report individual operations.
 *
 * @param {string} name Benchmark label.
 * @param {() => unknown} fn Operation with prepared inputs.
 * @param {number} iterations Calls per sample.
 */
export function measure(name, fn, iterations = 100000) {
  bench(name, b => {
    b.start();
    for (let i = 0; i < iterations; i++) {
      results[i % results.length] = fn();
    }
    b.end(iterations);
  });
}
