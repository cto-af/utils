import * as impl from '../lib/u8Impl.js';
import {
  base64toU8,
  base64urltoU8,
  hexToU8,
  toDataView,
  u8compare,
  u8concat,
  u8equal,
  u8toBase64,
  u8toBase64url,
  u8toHex,
  u8toUBigInt,
  u8toUtf8,
  uBigIntToU8,
  utf8ToU8,
} from '../lib/u8.js';
import assert from 'node:assert/strict';
import test from 'node:test';

test('u8compare orders unsigned bytes lexicographically', () => {
  const bytes = Uint8Array.of(9, 0, 255, 1, 0, 254);
  const ordered = [
    new Uint8Array(),
    bytes.subarray(1, 2),
    bytes.subarray(4),
    bytes.subarray(1, 3),
    bytes.subarray(3, 4),
  ];
  for (const [i, a] of ordered.entries()) {
    assert.equal(u8compare(a, a), 0);
    assert.equal(u8compare(a, a.slice()), 0);
    for (const b of ordered.slice(i + 1)) {
      assert.equal(u8compare(a, b), -1);
      assert.equal(u8compare(b, a), 1);
    }
  }
  assert.deepEqual([...ordered].reverse().sort(u8compare), ordered);
});

test('u8equal compares only the bytes within each view', () => {
  const bytes = Uint8Array.of(0, 255, 0, 255);
  assert.equal(u8equal(new Uint8Array(), new Uint8Array()), true);
  assert.equal(u8equal(bytes, bytes), true);
  assert.equal(u8equal(bytes, bytes.slice()), true);
  assert.equal(u8equal(bytes.subarray(0, 2), bytes.subarray(2)), true);
  assert.equal(u8equal(bytes.subarray(0, 2), bytes.subarray(1, 3)), false);
  assert.equal(u8equal(bytes, bytes.subarray(0, 3)), false);
  assert.equal(u8equal(bytes, Uint8Array.of(0, 255, 0, 1)), false);
});

test('u8', async () => {
  await test('u8toHex', () => {
    const res = u8toHex(new Uint8Array([0, 1, 2, 0xff]));
    assert.equal(res, '000102ff');
  });

  await test('u8toHex impl', () => {
    const res = impl.u8toHex(new Uint8Array([0, 1, 2, 0xff]));
    assert.equal(res, '000102ff');
  });

  await test('hexToU8', () => {
    const res = hexToU8('000102ff');
    assert.deepEqual(res, new Uint8Array([0, 1, 2, 0xff]));
  });

  await test('hexToU8 impl', () => {
    const res = impl.hexToU8('000102ff');
    assert.deepEqual(res, new Uint8Array([0, 1, 2, 0xff]));
  });
});

for (const [name, encode, decode] of [
  ['Base64', u8toBase64, base64toU8],
  ['Base64 fallback', impl.u8toBase64, impl.base64toU8],
] as const) {
  test(name, () => {
    const bytes = new Uint8Array([0, 1, 2, 0xff]);
    for (const [len, encoded] of ['', 'AA==', 'AAE=', 'AAEC', 'AAEC/w=='].entries()) {
      const view = bytes.subarray(0, len);
      assert.equal(encode(view), encoded);
      assert.deepEqual(decode(encoded), view);
    }
    assert.deepEqual(decode('AAEC /w'), bytes);
    assert.throws(() => decode('!'), SyntaxError);
  });
}

for (const [name, encode, decode] of [
  ['Base64url', u8toBase64url, base64urltoU8],
  ['Base64url fallback', impl.u8toBase64url, impl.base64urltoU8],
] as const) {
  test(name, () => {
    const bytes = new Uint8Array([0xfb, 0xff, 0xff]);
    for (const [len, encoded] of ['', '-w', '-_8', '-___'].entries()) {
      const view = bytes.subarray(0, len);
      assert.equal(encode(view), encoded);
      assert.deepEqual(decode(encoded), view);
    }
    assert.deepEqual(decode('-_8='), bytes.subarray(0, 2));
    assert.throws(() => decode('!'), SyntaxError);
    assert.deepEqual(decode('+_//'), bytes);
    assert.deepEqual(decode('-/ _/'), bytes);
  });
}

test('fallback encoders handle all byte values and partial groups', () => {
  const bytes = Uint8Array.from({length: 259}, (_, i) => i);
  for (const start of [1, 2, 3]) {
    const view = bytes.subarray(start);
    const expected = btoa(String.fromCharCode(...view));
    assert.equal(impl.u8toBase64(view), expected);
    const url = expected.replaceAll('+', '-').replaceAll('/', '_')
      .replaceAll('=', '');
    assert.equal(impl.u8toBase64url(view), url);
    assert.deepEqual(impl.base64urltoU8(url), view);
  }
});
test('u8concat returns an empty Uint8Array for no inputs', () => {
  assert.deepEqual(u8concat([]), new Uint8Array());
});

test('u8concat copies a single input', () => {
  const input = Uint8Array.of(1, 2);
  const result = u8concat([input]);
  assert.deepEqual(result, input);
  result[0] = 3;
  assert.equal(input[0], 1);
});

test('u8concat preserves view boundaries and order across empty arrays', () => {
  const bytes = Uint8Array.of(0, 1, 2, 0xff);
  const result = u8concat([
    bytes.subarray(2),
    new Uint8Array(),
    bytes.subarray(0, 2),
  ]);
  assert.deepEqual(result, Uint8Array.of(2, 0xff, 0, 1));
});

test('u8concat rejects non-Uint8Array inputs', () => {
  // @ts-expect-error Exercise invalid input from JavaScript.
  assert.throws(() => u8concat([Uint8Array.of(1), [2]]), TypeError);
  // @ts-expect-error Exercise invalid input from JavaScript.
  assert.throws(() => u8concat([new Uint16Array(2)]), TypeError);
});

for (const [name, convert] of [
  ['u8toUBigInt', u8toUBigInt],
  ['u8toUBigIntDV', impl.u8toUBigIntDV],
  ['u8toUBigIntHex', impl.u8toUBigIntHex],
] as const) {
  const skip = convert === impl.u8toUBigIntHex && typeof Uint8Array.prototype.toHex !== 'function';
  test(name, {skip}, () => {
    assert.equal(convert(new Uint8Array()), 0n);
    assert.equal(convert(Uint8Array.of(0xff)), 255n);
    assert.equal(convert(Uint8Array.of(0, 1, 2)), 0x0102n);

    // Exercise complete 64-bit chunks and trailing bytes at a nonzero offset.
    const bytes = Uint8Array.of(
      0xaa,
      0x80,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      0xbb
    );
    assert.equal(convert(bytes.subarray(1, 9)), 0x8001020304050607n);
    assert.equal(convert(bytes.subarray(1, 10)), 0x800102030405060708n);
    const expected = 0x800102030405060708090a0b0c0d0e0fn;
    assert.equal(convert(bytes.subarray(1, 17)), expected);
  });
}

test('uBigIntToU8 uses minimal unsigned big-endian bytes', () => {
  assert.deepEqual(uBigIntToU8(0n), Uint8Array.of(0));
  assert.deepEqual(uBigIntToU8(255n), Uint8Array.of(255));
  assert.deepEqual(uBigIntToU8(256n), Uint8Array.of(1, 0));
  const value = 0x123456789abcdef012345n;
  assert.equal(u8toUBigInt(uBigIntToU8(value)), value);
});

test('uBigIntToU8 rejects negative values', () => {
  assert.throws(() => uBigIntToU8(-1n), RangeError);
});

test('UTF-8 handles empty strings and multibyte characters', () => {
  assert.deepEqual(utf8ToU8(''), new Uint8Array());
  assert.equal(u8toUtf8(new Uint8Array()), '');
  const text = 'Aé€😀';
  const bytes = Uint8Array.of(
    0xff,
    0x41,
    0xc3,
    0xa9,
    0xe2,
    0x82,
    0xac,
    0xf0,
    0x9f,
    0x98,
    0x80,
    0xff
  );
  const view = bytes.subarray(1, -1);
  assert.deepEqual(utf8ToU8(text), view);
  assert.equal(u8toUtf8(view), text);
  assert.equal(u8toUtf8(utf8ToU8('\uFEFFabc')), '\uFEFFabc');
});

test('UTF-8 replaces malformed input without carrying state between calls', () => {
  assert.deepEqual(utf8ToU8('\uD800'), Uint8Array.of(0xef, 0xbf, 0xbd));
  assert.equal(u8toUtf8(Uint8Array.of(0xc3)), '\uFFFD');
  assert.equal(u8toUtf8(Uint8Array.of(0xa9)), '\uFFFD');
});

test('toDataView shares the entire buffer and reuses a DataView', () => {
  const buffer = new ArrayBuffer(8);
  const view = toDataView(buffer);
  assert(view instanceof DataView);
  assert.equal(view.buffer, buffer);
  assert.equal(view.byteLength, 8);
  assert.equal(toDataView(view), view);
  assert.equal(toDataView(new ArrayBuffer(0)).byteLength, 0);
});

test('toDataView preserves the byte range of a typed array', () => {
  const bytes = new Uint8Array(8);
  const words = new Uint16Array(bytes.buffer, 2, 2);
  const view = toDataView(words);
  assert.equal(view.byteOffset, 2);
  assert.equal(view.byteLength, 4);
  view.setUint8(3, 255);
  assert.equal(bytes[5], 255);
  assert.throws(() => view.getUint8(4), RangeError);
  assert.equal(toDataView(bytes.subarray(3, 3)).byteLength, 0);
});
