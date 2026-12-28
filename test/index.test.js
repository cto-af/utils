import {
  AssertionError,
  asError,
  assertDisjoint,
  errCode,
  hasOwn,
  isBigEndian,
  isCI,
  isErrno,
  nameSet,
  promiseWithResolvers,
  select,
} from '../lib/index.js';
import assert from 'node:assert/strict';
import {endianness} from 'node:os';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

test('asError preserves existing errors', () => {
  const error = new TypeError('invalid input');
  assert.equal(asError(error), error);
});

test('asError preserves cross-realm errors', {
  skip: typeof Error.isError !== 'function',
}, () => {
  const error = runInNewContext('new TypeError("invalid input")');
  assert.equal(error instanceof Error, false);
  assert.equal(asError(error), error);
});

test('asError falls back to instanceof', t => {
  if (typeof Error.isError === 'function') {
    t.mock.method(Error, 'isError');
    delete Error.isError;
  }
  const error = new Error('local');
  assert.equal(asError(error), error);
  assert.equal(asError('failed').message, 'failed');
});

test('asError wraps thrown values and preserves the cause', () => {
  for (const value of ['failed', 0, false, undefined, null, Symbol('x'), {}]) {
    const error = asError(value);
    assert(error instanceof Error);
    assert.equal(error.message, String(value));
    assert.equal(error.cause, value);
  }
});

test('asError handles values that cannot be converted to strings', () => {
  const value = Object.create(null);
  const error = asError(value);
  assert.equal(error.message, 'Unknown error');
  assert.equal(error.cause, value);
});

test('hasOwn works with null prototypes and undefined values', () => {
  const obj = Object.create(null);
  obj.key = undefined;
  assert.equal(hasOwn(obj, 'key'), true);
  assert.equal(hasOwn(obj, 'missing'), false);
  assert.equal(hasOwn(obj, 'toString'), false);
});

test('hasOwn ignores inherited properties and shadowed methods', () => {
  const key = Symbol('key');
  const obj = {hasOwnProperty: false, [key]: 0};
  assert.equal(hasOwn(obj, 'hasOwnProperty'), true);
  assert.equal(hasOwn(obj, 'toString'), false);
  assert.equal(hasOwn(obj, key), true);
  assert.equal(hasOwn([false], 0), true);
});

test('isErrno', () => {
  const e = new Error('test');
  e.errno = -2;
  e.code = 'ENOENT';
  assert(isErrno(e));

  assert.equal(errCode(null), false);
  assert(errCode(e, -2));
  assert(errCode(e, 'ENOENT'));
  assert.throws(() => errCode(e, null));
});

test('isCI', () => {
  const CI = isCI();
  assert.equal(typeof CI, 'boolean');

  assert.equal(isCI({CI: true}), true);
  assert.equal(isCI({CI: false}), false);
  assert.equal(isCI({}), CI);

  const p = process;
  const {env} = process;
  process.env = {};
  assert.equal(isCI(), false);
  process.env = env;
  delete globalThis.process;
  assert.equal(isCI(), false);
  globalThis.process = p;
});

async function checkResolvers() {
  const p = promiseWithResolvers();
  const r = promiseWithResolvers();
  p.resolve(-1);
  assert.equal(await p.promise, -1);

  r.reject(new Error('foo'));
  await assert.rejects(r.promise, /foo/);
}

test('promiseWithResolvers', checkResolvers);

test('promiseWithResolvers fallback', t => {
  t.mock.method(Promise, 'withResolvers');
  delete Promise.withResolvers;
  return checkResolvers();
});

test('nameSet', () => {
  const s = nameSet({a: 1, b: 2});
  assert.deepEqual(s, new Set(['a', 'b']));
});

test('assert', () => {
  const a = new AssertionError('bad', 'good', 'msgfoo');
  assert.equal(a.message, 'msgfoo');
  assert.equal(a.toString(), 'AssertionError [ERR_ASSERTION]: msgfoo');
  const b = new AssertionError('bad', 'good');
  assert.equal(b.message, 'The expression evaluated to a falsy value:\n\n  assert(bad)\n');
});

test('assertDisjoint', () => {
  assert.throws(
    () => assertDisjoint(new Set(['a', 'c']), ['a', 'b']),
    AssertionError
  );
  assert.doesNotThrow(
    () => assertDisjoint(new Set(['a', 'c']), {b: 1, d: 2})
  );
  assert.throws(() => assertDisjoint(null));
});

test('select', () => {
  const opts = {
    one: 1,
    two: 2,
    three: 3,
  };
  const res = select(opts, ['one'], ['two']);
  assert.deepEqual(res, [
    Object.assign(Object.create(null), {one: 1}),
    Object.assign(Object.create(null), {two: 2}),
    Object.assign(Object.create(null), {three: 3}),
  ]);

  const defaults = {one: 2, two: 3, four: 5};
  const [optOne, others] = select(opts, defaults);
  assert.deepEqual(
    optOne,
    Object.assign(Object.create(null), {one: 1, two: 2, four: 5})
  );
  assert.deepEqual(others, Object.assign(Object.create(null), {three: 3}));

  assert.deepEqual(select(null), [{__proto__: null}]);
  assert.deepEqual(select({}), [{__proto__: null}]);
  assert.deepEqual(select({a: 1}), [{a: 1, __proto__: null}]);
  assert.deepEqual(select({a: 1}, new Set(['a'])), [{a: 1, __proto__: null}, {__proto__: null}]);
  assert.deepEqual(
    select({a: 1, b: 1}, {b: 2, c: 3}),
    [{b: 1, c: 3, __proto__: null}, {a: 1, __proto__: null}]
  );
  assert.throws(() => select({a: 1}, null), /Invalid set/);
  assert.throws(() => select({a: 1}, 'foo'));
});

test('isBigEndian matches the host byte order', () => {
  assert.equal(isBigEndian(), endianness() === 'BE');
});
