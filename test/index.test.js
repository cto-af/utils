import {
  AssertionError,
  assertDisjoint,
  errCode,
  isBigEndian,
  isCI,
  isErrno,
  nameSet,
  promiseWithResolvers,
  select,
} from '../lib/index.js';
import assert from 'node:assert/strict';
import {endianness} from 'node:os';
import test from 'node:test';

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
