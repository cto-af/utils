import * as utils from '../lib/index.js';
import {after, before, suite} from 'node:bench';
import {measure} from '@cto.af/bench';

const error = Object.assign(new Error('missing'), {code: 'ENOENT', errno: -2});
const options = {width: 100, height: 200, color: 'red', alpha: 1};
const defaults = {width: 0, height: 0};
const keys = Object.keys(defaults) as (keyof typeof defaults)[];
const names = utils.nameSet(defaults);
const other = ['color', 'alpha'];

measure('assert', () => utils.assert(options));
measure('AssertionError', () => new utils.AssertionError(false, true), 1000);
measure('asError existing error', () => utils.asError(error));
measure('asError string', () => utils.asError('missing'), 1000);
const dictionary = Object.assign(Object.create(null), options);
measure('hasOwn object', () => utils.hasOwn(options, 'width'));
measure('hasOwn null prototype', () => utils.hasOwn(dictionary, 'width'));
measure('isErrno', () => utils.isErrno(error));
measure('errCode string', () => utils.errCode(error, 'ENOENT'));
measure('errCode number', () => utils.errCode(error, -2));
measure('isCI', () => utils.isCI(), 10000);
measure('isBigEndian', utils.isBigEndian);
measure('nameSet', () => utils.nameSet(defaults));
measure('assertDisjoint', () => utils.assertDisjoint(names, other), 10000);
measure('select defaults', () => utils.select(options, defaults), 10000);
measure('select array', () => utils.select(options, keys), 10000);
measure('select set', () => utils.select(options, names), 10000);
measure('promiseWithResolvers native', utils.promiseWithResolvers);

suite('fallback', () => {
  const descriptor = Object.getOwnPropertyDescriptor(Promise, 'withResolvers');
  if (!descriptor) {
    throw new Error('Expected native Promise.withResolvers');
  }
  before(() => {
    Reflect.deleteProperty(Promise, 'withResolvers');
  });
  after(() => {
    Object.defineProperty(Promise, 'withResolvers', descriptor);
  });
  measure('promiseWithResolvers fallback', utils.promiseWithResolvers);
});
