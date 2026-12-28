// Remove when @types/node includes the experimental benchmark runner.
declare module 'node:bench' {
  interface BenchContext {
    start(): void;
    end(operations: number): void;
  }

  export function bench(name: string, fn: (b: BenchContext) => void): void;
  export function suite(name: string, fn: () => void): void;
  export function before(fn: () => void): void;
  export function after(fn: () => void): void;
}
