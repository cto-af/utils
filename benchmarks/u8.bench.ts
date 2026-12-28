import * as impl from '../lib/u8Impl.js';
import * as u8 from '../lib/u8.js';
import {measure} from './measure.ts';

const url = {alphabet: 'base64url', omitPadding: true} as const;

for (const size of [32, 1024, 16384]) {
  const bytes = Uint8Array.from({length: size}, (_, i) => (i * 73) + 255);
  const text = 'abé😀'.repeat(size / 8);
  const utf8 = u8.utf8ToU8(text);
  const hex = bytes.toHex();
  const base64 = bytes.toBase64();
  const base64url = bytes.toBase64(url);
  const value = u8.u8toUBigInt(bytes);
  const chunks = Array.from({length: 4}, (_, i) => {
    const start = i * size / 4;
    return bytes.subarray(start, start + (size / 4));
  });
  const copy = bytes.slice();
  const first = bytes.slice();
  first[0] = 0;
  const different = bytes.slice();
  different[size - 1] = 0;

  // Bound the work for slower conversions on large inputs.
  const run = (name: string, fn: () => unknown, count = 1048576 / size): void => measure(`${name} (${size} B)`, fn, count);

  const view = new DataView(bytes.buffer);
  run('toDataView buffer', () => u8.toDataView(bytes.buffer), 100000);
  run('toDataView typed array', () => u8.toDataView(bytes), 100000);
  run('toDataView DataView', () => u8.toDataView(view), 100000);
  run('utf8ToU8', () => u8.utf8ToU8(text));
  run('u8toUtf8', () => u8.u8toUtf8(utf8));
  run('hexToU8 native', () => u8.hexToU8(hex));
  run('hexToU8 fallback', () => impl.hexToU8(hex));
  run('u8toHex native', () => u8.u8toHex(bytes));
  run('u8toHex fallback', () => impl.u8toHex(bytes));
  run('base64toU8 native', () => u8.base64toU8(base64));
  run('base64toU8 fallback', () => impl.base64toU8(base64));
  run('u8toBase64 native', () => u8.u8toBase64(bytes));
  run('u8toBase64 fallback', () => impl.u8toBase64(bytes));
  run('base64urltoU8 native', () => u8.base64urltoU8(base64url));
  run('base64urltoU8 fallback', () => impl.base64urltoU8(base64url));
  run('u8toBase64url native', () => u8.u8toBase64url(bytes));
  run('u8toBase64url fallback', () => impl.u8toBase64url(bytes));
  run('u8toUBigInt native hex', () => u8.u8toUBigInt(bytes));
  run('u8toUBigInt DataView', () => impl.u8toUBigIntDV(bytes));
  run('uBigIntToU8', () => u8.uBigIntToU8(value));
  run('u8concat four chunks', () => u8.u8concat(chunks));
  run('u8compare same reference', () => u8.u8compare(bytes, bytes), 100000);
  run('u8compare equal copies', () => u8.u8compare(bytes, copy));
  run('u8compare first byte differs', () => u8.u8compare(bytes, first), 100000);
  run('u8compare last byte differs', () => u8.u8compare(bytes, different));
  run('u8equal same reference', () => u8.u8equal(bytes, bytes), 100000);
  run('u8equal equal copies', () => u8.u8equal(bytes, copy));
  run('u8equal last byte differs', () => u8.u8equal(bytes, different));
}
