import {asError, errCode, isCI} from '../lib/index.js';
import {readFile, rename, writeFile} from 'node:fs/promises';
import {inspect} from 'node:util';

interface Interval {
  lower: number;
  upper: number;
}

interface Summary {
  mean: number;
  median: number;
  confidenceInterval: Interval;
  medianConfidenceInterval: Interval;
}

interface EventData {
  name?: string;
  error?: unknown;
}

type BenchEvent = {
  type: 'bench:complete';
  data: EventData & {name: string; summary?: Summary};
} | {
  type: 'bench:summary';
  data: {
    success: boolean;
    counts: {completed: number; failed: number; skipped: number};
  };
} | {
  type: 'bench:plan' | 'bench:start' | 'bench:sample' | 'bench:diagnostic' | 'bench:fail';
  data: EventData;
};

const rates = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumSignificantDigits: 3,
});

/**
 * Format a table with right-aligned numeric columns.
 * @param rows Header followed by results.
 * @returns Terminal output.
 */
function table(rows: string[][]): string {
  const widths = rows[0].map((_, i) => {
    const lengths = rows.map(row => row[i].length);
    return Math.max(...lengths);
  });
  const lines = rows.map(row => row.map((cell, i) => (i ? cell.padStart(widths[i]) : cell.padEnd(widths[i]))).join(' │ '));
  lines.splice(1, 0, widths.map(width => '─'.repeat(width)).join('─┼─'));
  return `\n${lines.join('\n')}\n`;
}

const resultsFile = new URL('./results.json', import.meta.url);

/**
 * Compare matching benchmarks before replacing the local snapshot.
 * @param results Summaries keyed by full benchmark name and size.
 * @returns Changes in median operations per second.
 */
async function compareAndSave(results: Map<string, Summary>): Promise<string> {
  let previous: {results: {[name: string]: Summary}} | null = null;
  try {
    previous = JSON.parse(await readFile(resultsFile, 'utf8'));
  } catch (error) {
    if (!errCode(error, 'ENOENT')) {
      throw error;
    }
  }

  const rows = [['Benchmark', 'Previous', 'Current', 'Change']];
  for (const [name, current] of results) {
    const last = previous?.results[name];
    if (!last) {
      continue;
    }
    // Require a 1.25x gap even at the closest confidence bounds.
    const a = last.medianConfidenceInterval;
    const b = current.medianConfidenceInterval;
    if ((b.lower > a.upper * 1.25) || (a.lower > b.upper * 1.25)) {
      const delta = ((current.median / last.median) - 1) * 100;
      rows.push([
        name,
        rates.format(last.median),
        rates.format(current.median),
        `${delta > 0 ? '+' : ''}${delta.toFixed(1)}%`,
      ]);
    }
  }

  const snapshot = {
    timestamp: new Date().toISOString(),
    node: process.version,
    results: Object.fromEntries(results),
  };
  const temp = new URL(`./results.json.${process.pid}.tmp`, import.meta.url);
  await writeFile(temp, `${JSON.stringify(snapshot, null, 2)}\n`);
  await rename(temp, resultsFile);
  if (!previous) {
    return 'Saved initial baseline in benchmarks/results.json.\n';
  }
  return rows.length > 1 ?
    `\nSubstantial changes in median ops/s (+ faster, - slower)\n${table(rows)}` :
    'No substantial changes since the previous run.\n';
}

/**
 * Group byte operations by input size and keep implementations adjacent.
 * @param source Node benchmark events.
 * @yields Formatted results and diagnostics.
 */
export default async function *report(
  source: AsyncIterable<BenchEvent>
): AsyncGenerator<string> {
  const results = new Map<string, Summary>();
  const general = [['Utility', 'Mean', 'Median', '95% CI']];
  const bytes = new Map<string, Map<number, string>>();
  const sizes = new Set<number>();
  for await (const {type, data} of source) {
    if (type === 'bench:complete' && data.summary) {
      results.set(data.name, data.summary);
      const {mean, median, confidenceInterval} = data.summary;
      const margin = 100 * (confidenceInterval.upper - mean) / mean;
      const ci = `±${margin.toFixed(1)}%`;
      const match = /^(?<name>.*) \((?<size>\d+) B\)$/u.exec(data.name);
      if (match?.groups) {
        const {name} = match.groups;
        const size = Number(match.groups.size);
        sizes.add(size);
        const row = bytes.get(name) ?? new Map<number, string>();
        bytes.set(name, row);
        row.set(size, `${rates.format(mean)} ${ci.padStart(6)}`);
      } else {
        general.push([data.name, rates.format(mean), rates.format(median), ci]);
      }
    } else if (type === 'bench:summary') {
      yield '\nOperations per second (higher is better)\n';
      if (general.length > 1) {
        yield table(general);
      }
      if (bytes.size) {
        const columns = [...sizes].sort((a, b) => a - b);
        const labels = columns.map(n => (n % 1024 ? `${n} B` : `${n / 1024} KiB`));
        const rows = [['Byte utility', ...labels]];
        for (const [name, values] of bytes) {
          rows.push([name, ...columns.map(n => values.get(n) ?? '—')]);
        }
        yield '\nMean rate ± 95% confidence interval\n';
        yield table(rows);
      }
      const {completed, failed, skipped} = data.counts;
      yield `\n${completed} completed, ${failed} failed, ${skipped} skipped\n`;
      if (!isCI() && data.success && completed && !skipped) {
        try {
          yield await compareAndSave(results);
        } catch (error) {
          yield `Could not update benchmarks/results.json: ${asError(error).message}\n`;
        }
      }
    } else if (data.error || type === 'bench:diagnostic') {
      yield `${data.name ?? type} ${inspect(data.error ?? data)}\n`;
    }
  }
}
