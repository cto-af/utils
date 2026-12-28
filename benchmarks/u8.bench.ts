import * as impl from '../lib/u8Impl.js';
import * as u8 from '../lib/u8.js';
import {measureBytes} from '@cto.af/bench';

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

  const view = new DataView(bytes.buffer);
  measureBytes('toDataView buffer', size, () => u8.toDataView(bytes.buffer), 100000);
  measureBytes('toDataView typed array', size, () => u8.toDataView(bytes), 100000);
  measureBytes('toDataView DataView', size, () => u8.toDataView(view), 100000);
  measureBytes('utf8ToU8', size, () => u8.utf8ToU8(text));
  measureBytes('u8toUtf8', size, () => u8.u8toUtf8(utf8));
  measureBytes('hexToU8 native', size, () => u8.hexToU8(hex));
  measureBytes('hexToU8 fallback', size, () => impl.hexToU8(hex));
  measureBytes('u8toHex native', size, () => u8.u8toHex(bytes));
  measureBytes('u8toHex fallback', size, () => impl.u8toHex(bytes));
  measureBytes('base64toU8 native', size, () => u8.base64toU8(base64));
  measureBytes('base64toU8 fallback', size, () => impl.base64toU8(base64));
  measureBytes('u8toBase64 native', size, () => u8.u8toBase64(bytes));
  measureBytes('u8toBase64 fallback', size, () => impl.u8toBase64(bytes));
  measureBytes('base64urltoU8 native', size, () => u8.base64urltoU8(base64url));
  measureBytes('base64urltoU8 fallback', size, () => impl.base64urltoU8(base64url));
  measureBytes('u8toBase64url native', size, () => u8.u8toBase64url(bytes));
  measureBytes('u8toBase64url fallback', size, () => impl.u8toBase64url(bytes));
  measureBytes('u8toUBigInt native hex', size, () => u8.u8toUBigInt(bytes));
  measureBytes('u8toUBigInt DataView', size, () => impl.u8toUBigIntDV(bytes));
  measureBytes('uBigIntToU8', size, () => u8.uBigIntToU8(value));
  measureBytes('u8concat four chunks', size, () => u8.u8concat(chunks));
  measureBytes('u8compare same reference', size, () => u8.u8compare(bytes, bytes), 100000);
  measureBytes('u8compare equal copies', size, () => u8.u8compare(bytes, copy));
  measureBytes('u8compare first byte differs', size, () => u8.u8compare(bytes, first), 100000);
  measureBytes('u8compare last byte differs', size, () => u8.u8compare(bytes, different));
  measureBytes('u8equal same reference', size, () => u8.u8equal(bytes, bytes), 100000);
  measureBytes('u8equal equal copies', size, () => u8.u8equal(bytes, copy));
  measureBytes('u8equal last byte differs', size, () => u8.u8equal(bytes, different));
}
