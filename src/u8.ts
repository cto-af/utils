import * as impl from './u8Impl.ts';

/**
 * Get a DataView over a buffer or the exact byte range of an existing view.
 * @template T Backing buffer type.
 * @param input Buffer, typed array, or DataView.
 * @returns A view sharing the input's memory.
 */
export function toDataView<T extends ArrayBufferLike>(
  input: T | ArrayBufferView<T>
): DataView<T> {
  if (input instanceof DataView) {
    return input as DataView<T>;
  }
  if (ArrayBuffer.isView(input)) {
    return new DataView(input.buffer, input.byteOffset, input.byteLength);
  }
  return new DataView(input);
}

let utf8Encoder: TextEncoder | undefined;
let utf8Decoder: TextDecoder | undefined;

/**
 * Encode a string as UTF-8, replacing unpaired surrogates with U+FFFD.
 * @param str String to encode.
 * @returns UTF-8 bytes.
 */
export function utf8ToU8(str: string): Uint8Array<ArrayBuffer> {
  utf8Encoder ??= new TextEncoder();
  return utf8Encoder.encode(str);
}

/**
 * Decode UTF-8, preserving a leading U+FEFF and replacing malformed
 * sequences with U+FFFD.
 * @param bytes UTF-8 bytes.
 * @returns Decoded string.
 */
export function u8toUtf8(bytes: Uint8Array): string {
  utf8Decoder ??= new TextDecoder('utf-8', {ignoreBOM: true});
  return utf8Decoder.decode(bytes);
}

/**
 * Convert hex string to bytes.
 *
 * @param str String.
 * @returns Buffer.
 */
const hexToU8: (s: string) => Uint8Array<ArrayBuffer> =
  (typeof Uint8Array.fromHex === 'function') ?
    /* c8 ignore next */ Uint8Array.fromHex :
    /* c8 ignore next */ impl.hexToU8;

/**
 * Convert bytes to hex string.
 * @param u8 Bytes.
 * @returns Hex.
 */
const u8toHex: (u8: Uint8Array) => string =
  typeof Uint8Array.prototype.toHex === 'function' ?
    /* c8 ignore next */ impl.u8toHexModern :
    /* c8 ignore next */ impl.u8toHex;

/**
 * Decode a Base64 string.
 * @param str Base64 string.
 * @returns Bytes.
 * @throws {SyntaxError} If the Base64 string is invalid.
 */
const base64toU8: (str: string) => Uint8Array<ArrayBuffer> =
  (typeof Uint8Array.fromBase64 === 'function') ?
    /* c8 ignore next */ Uint8Array.fromBase64 :
    /* c8 ignore next */ impl.base64toU8;

/**
 * Encode bytes as Base64.
 * @param u8 Bytes.
 * @returns Base64 string.
 */
const u8toBase64: (u8: Uint8Array) => string =
  typeof Uint8Array.prototype.toBase64 === 'function' ?
    /* c8 ignore next */ impl.u8toBase64Modern :
    /* c8 ignore next */ impl.u8toBase64;

/**
 * Decode a padded or unpadded Base64url string.
 * @param str Base64url string.
 * @returns Bytes.
 * @throws {SyntaxError} If the Base64 string is invalid.
 */
const base64urltoU8: (str: string) => Uint8Array<ArrayBuffer> =
  typeof Uint8Array.fromBase64 === 'function' ?
    /* c8 ignore next */ impl.base64urltoU8Modern :
    /* c8 ignore next */ impl.base64urltoU8;

/**
 * Encode bytes as unpadded Base64url.
 * @param u8 Bytes.
 * @returns Base64url string.
 */
const u8toBase64url: (u8: Uint8Array) => string =
  typeof Uint8Array.prototype.toBase64 === 'function' ?
    /* c8 ignore next */ impl.u8toBase64urlModern :
    /* c8 ignore next */ impl.u8toBase64url;

/**
 * Concatenate multiple Uint8Arrays into a single buffer.
 *
 * @param u8s Zero or more arrays to concatenate.
 * @returns Combined array.
 * @throws If some of the u8s aren't Uint8Arrays.
 * @private
 */
export function u8concat(u8s: Uint8Array[]): Uint8Array {
  const sz = u8s.reduce((t, v) => t + v.length, 0);
  const ret = new Uint8Array(sz);
  let len = 0;
  for (const u8 of u8s) {
    if (!(u8 instanceof Uint8Array)) {
      throw new TypeError(`Invalid array: ${u8}`);
    }
    ret.set(u8, len);
    len += u8.length;
  }
  return ret;
}

/**
 * Convert bigendian bytes to a bigint.
 *
 * @param buf Buffer to convert.
 * @returns BigInt version of buf.
 */
const u8toUBigInt = (typeof Uint8Array.prototype.toHex === 'function') ?
  /* c8 ignore next */ impl.u8toUBigIntHex :
  /* c8 ignore next */ impl.u8toUBigIntDV;

/**
 * Encode an unsigned bigint as big-endian bytes.
 *
 * @param value Nonnegative integer to encode.
 * @returns Minimal big-endian bytes, with zero encoded as a single zero byte.
 * @throws {RangeError} If the value is negative.
 */
export function uBigIntToU8(value: bigint): Uint8Array<ArrayBuffer> {
  if (value < 0n) {
    throw new RangeError('Expected an unsigned bigint');
  }
  const hex = value.toString(16);
  return hexToU8(hex.length % 2 ? `0${hex}` : hex);
}

/**
 * Compare byte arrays lexicographically. A prefix sorts before its extension.
 *
 * @param a First array.
 * @param b Second array.
 * @returns -1 if a precedes b, 1 if a follows b, or 0 for equal byte sequences.
 */
export function u8compare(a: Uint8Array, b: Uint8Array): number {
  if (a === b) {
    return 0;
  }
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) {
    const diff = a[i] - b[i];
    if (diff !== 0) {
      return Math.sign(diff);
    }
  }
  return Math.sign(a.length - b.length);
}

/**
 * Compare two byte arrays, stopping at the first difference.
 *
 * @param a First array.
 * @param b Second array.
 * @returns Whether both arrays contain the same bytes in the same order.
 */
export function u8equal(a: Uint8Array, b: Uint8Array): boolean {
  if (a === b) {
    return true;
  }
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

export {
  base64toU8,
  base64urltoU8,
  hexToU8,
  u8toBase64,
  u8toBase64url,
  u8toHex,
  u8toUBigInt,
};
