export class AssertionError extends Error {
  public constructor(actual: unknown, expected: unknown, message?: string) {
    let generatedMessage = false;
    if (!message) {
      message = `The expression evaluated to a falsy value:\n\n  assert(${actual})\n`;
      generatedMessage = true;
    }
    super(message);
    Object.assign(this, {
      code: 'ERR_ASSERTION',
      actual,
      expected,
      operator: '==',
      generatedMessage,
    });
  }

  public toString(): string {
    return `AssertionError [ERR_ASSERTION]: ${this.message}`;
  }
}

/**
 * Very simplified assert, which will work in the browser.
 *
 * @param value Any value that should be truthy.
 * @param message Optional message.
 * @throws {AssertionError} If value is falsy.
 */
export function assert(value: unknown, message?: string): asserts value {
  if (value) {
    return;
  }
  throw new AssertionError(value, true, message);
}

export type Pretty<T> = {
  [K in keyof T]: T[K];
} & {};

/**
 * Normalize a thrown value without losing the original error or stack.
 * @param value Caught value.
 * @returns The original Error or a new Error with the value as its cause.
 */
export function asError(value: unknown): Error {
  try {
    if (typeof Error.isError === 'function') {
      if (Error.isError(value)) {
        return value;
      }
    } else if (value instanceof Error) {
      return value;
    }
    return new Error(String(value), {cause: value});
  } catch {
    // A proxy or custom coercion method can throw during inspection.
    return new Error('Unknown error', {cause: value});
  }
}

/**
 * Check for an own property, including on objects with a null prototype.
 * @param obj Object to inspect.
 * @param key Property key.
 * @returns Whether the property belongs directly to the object.
 */
export function hasOwn<K extends PropertyKey>(
  obj: object,
  key: K
): obj is {[P in K]: unknown} {
  return Object.hasOwn(obj, key);
}

export interface ErrnoException extends Error {
  errno?: number | undefined;
  code?: string | undefined;
  path?: string | undefined;
  syscall?: string | undefined;
}

/**
 * Is the object an ErrnoException?
 *
 * @param e Object to check.
 * @returns Type assertion.
 */
export function isErrno(e: unknown): e is ErrnoException {
  return (e instanceof Error) && hasOwn(e, 'code');
}

/**
 * Does the error contain a specific code?
 *
 * @param e Exception to check.
 * @param code Code such as 'ENOENT' or -2.
 * @returns True if code matches.
 * @throws {TypeError} On invalid code type.
 */
export function errCode(e: unknown, code: string | number): boolean {
  if (!isErrno(e)) {
    return false;
  }
  switch (typeof code) {
    case 'string':
      return e.code === code;
    case 'number':
      return e.errno === code;
  }
  throw new TypeError(`Invalid code: ${JSON.stringify(code)}`);
}

export interface CiOptions {
  CI?: boolean;
}

/**
 * Is the current environment CI-like.
 *
 * @param opts Override the environment determination, for testing.
 * @returns True if in CI.
 */
export function isCI(opts?: CiOptions): boolean {
  // Override for testing, so we don't have to much with process.env
  if (opts && ('CI' in opts)) {
    return Boolean(opts.CI);
  }

  if (typeof process === 'undefined') {
    return false;
  }
  const {env} = process as unknown as {env: {[key: string]: string}};

  return Boolean(
    // Travis CI, CircleCI, Cirrus CI, Gitlab CI, Appveyor, CodeShip, dsari,
    // GitHub Actions
    env.CI ||
    env.CONTINUOUS_INTEGRATION || // Travis CI, Cirrus CI
    env.BUILD_NUMBER || // Jenkins, TeamCity
    env.RUN_ID || // TaskCluster, dsari
    false
  );
}

export interface PromiseWithResolvers<T> {
  promise: Promise<T>;
  resolve(value: T | PromiseLike<T>): void;
  reject(reason?: any): void;
}

/**
 * Use Promise.withResolvers when available, with a fallback for older runtimes.
 *
 * @template T Return type for resolve.
 * @returns An object containing a new Promise object and two functions to
 *   resolve or reject it, corresponding to the two parameters passed to the
 *   executor of the Promise() constructor.
 */
export function promiseWithResolvers<T>(): PromiseWithResolvers<T> {
  if (typeof Promise.withResolvers === 'function') {
    return Promise.withResolvers<T>();
  }

  // The Promise constructor runs the executor synchronously.
  let resolve!: PromiseWithResolvers<T>['resolve'];
  let reject!: PromiseWithResolvers<T>['reject'];
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return {promise, resolve, reject};
}

/**
 * Get the names of the keys of an options type, from the defaults.
 *
 * @template T Options type.
 * @param defaults Default values for the options.
 * @returns List of keys of the given object.
 */
export function nameSet<T extends object>(defaults: T): Set<keyof T> {
  return new Set<keyof T>(Object.keys(defaults) as (keyof T)[]);
}

/**
 * Assert that none of the given sets of strings share a value.
 * Useful for validating inputs to select.
 *
 * @param sets Sets to check.
 * @throws {AssertionError} If sets are the wrong type.
 */
export function assertDisjoint(
  ...sets: (Set<string> | string[] | object)[]
): void {
  const seen = new Set<string>();
  for (const s of sets) {
    let it: Iterable<string> | null = null;
    if (Array.isArray(s)) {
      it = s;
    } else if (s instanceof Set) {
      it = s;
    } else if ((typeof s === 'object') && s) {
      it = Object.keys(s);
    } else {
      throw new Error('Invalid set');
    }
    for (const i of it) {
      assert(!seen.has(i), i);
      seen.add(i);
    }
  }
}

/**
 * Select with a defaults object, a list of keys, or a set of keys.  The
 * set of keys might perform better, but we can't extract types from it.
 *
 * @template T Options object, where most properties are optional.
 */
export type Selector<T extends object> =
  Partial<T> |
  (keyof T)[] |
  Set<keyof T>;

/**
 * A defaults object extracts a required subset of T.
 * A list of keys extracts a partial subset of T with those possible keys.
 * A Set extracts a full partial of T.
 *
 * @template T Options object, where most properties are optional.
 * @template U Selector.
 */
export type Selected<T extends object, U extends Selector<T>> =
  U extends Partial<T> ? U :
    U extends (keyof T)[] ?
      Pretty<Partial<Pick<T, U[number]>>> :
      Partial<T>;

/**
 * The keys that were selected.
 *
 * @template T Options object, where most properties are optional.
 * @template U Selector.
 */
export type SelectedKeys<T extends object, U extends Selector<T>> =
  U extends Partial<T> ? keyof U :
    U extends (keyof T)[] ?
      U[number] :
      never;

/**
 * Select some properties from an object into multiple other objects.
 * All unselected fields will be contained in a final object for the
 * "leftovers", meaning there will always be at least one element in the
 * result array.  If the first selector is a set of defaults, the type from
 * that object will be copied to the first element of the result array
 * and subtracted from the rest of the results.
 *
 * @template T Composed options object.
 * @template U May be a Required<Partial<T>> type.
 * @param obj The source object.
 * @param defaultsU Defaults object or field names.
 * @returns One object for each of args,
 *   plus an extra one for everything that was left over.
 */
export function select<T extends object, U extends Selector<T>>(
  obj: T,
  defaultsU: U
): [Selected<T, U>, Pretty<Omit<T, SelectedKeys<T, U>>>];
export function select<
  T extends object,
  U extends Selector<T>,
  V extends Selector<T>
>(obj: T, defaultsU: U, defaultsV: V): [
  Selected<T, U>,
  Selected<T, V>,
  Pretty<Omit<T, SelectedKeys<T, U> | SelectedKeys<T, V>>>,
];
export function select<
  T extends object,
  U extends Selector<T>,
  V extends Selector<T>,
  W extends Selector<T>
>(obj: T, defaultsU: U, defaultsV: V, defaultsW: W): [
  Selected<T, U>,
  Selected<T, V>,
  Selected<T, W>,
  Pretty<Omit<
    T,
    SelectedKeys<T, U> |
    SelectedKeys<T, V> |
    SelectedKeys<T, W>
  >>,
];
export function select<T>(
  obj: T,
  ...defaults: (object | string[] | Set<keyof T>)[]
): object[] {
  const sets: Set<keyof T>[] = [];
  const res: Partial<T>[] = defaults.map(a => {
    const ret = Object.create(null);
    if (a instanceof Set) {
      sets.push(a);
      return ret;
    }
    if (Array.isArray(a)) {
      sets.push(new Set(a));
      return ret;
    }
    if (!a || (typeof a !== 'object')) {
      throw new Error(`Invalid set: ${a}`);
    }
    sets.push(nameSet(a));
    return Object.assign(ret, a);
  });
  const leftovers: Partial<T> = Object.create(null);
  res.push(leftovers);

  if (!obj) {
    return res;
  }

  for (const [k, v] of Object.entries(obj)) {
    let found = false;
    sets.forEach((s: Set<keyof T>, i: number) => {
      if (!found && s.has(k as keyof T)) {
        found = true;
        res[i][k as keyof T] = v as T[keyof T];
      }
    });
    if (!found) {
      leftovers[k as keyof T] = v as T[keyof T];
    }
  }
  return res;
}

/**
 * Is the current system big-endian?  Tested for, rather than using a node
 * built-in.
 *
 * @returns True if system is big-endian.
 */
export function isBigEndian(): boolean {
  const array = new Uint8Array(4);
  const view = new Uint32Array(array.buffer);
  return !((view[0] = 1) & array[0]);
}
