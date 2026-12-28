/**
 * Convert hex string to bytes.
 *
 * @param str String.
 * @returns Buffer.
 */
export function hexToU8(str: string): Uint8Array<ArrayBuffer> {
  str = str.replace(/\s/g, '');
  let len = Math.ceil(str.length / 2);
  const res = new Uint8Array(len);
  len--;
  for (let end = str.length, start = end - 2;
    end >= 0;
    end = start, start -= 2, len--
  ) {
    res[len] = parseInt(str.substring(start, end), 16);
  }

  return res;
}

/**
 * Convert bytes to hex string.
 * @param u8 Bytes.
 * @returns Hex.
 */
export function u8toHex(u8: Uint8Array): string {
  return u8.reduce((t, v) => t + v.toString(16).padStart(2, '0'), '');
}

/**
 * Convert bytes to hex string.
 * @param u8 Bytes.
 * @returns Hex.
 */
export function u8toHexModern(u8: Uint8Array): string {
  return u8.toHex();
}

/**
 * Decode a Base64 string.
 * @param str Base64 string.
 * @returns Bytes.
 * @throws {SyntaxError} If the Base64 string is invalid.
 */
export function base64toU8(str: string): Uint8Array<ArrayBuffer> {
  let binary: string;
  try {
    binary = atob(str);
  } catch (cause) {
    throw new SyntaxError('Invalid Base64 string', {cause});
  }
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

/**
 * Encode bytes as Base64.
 * @param u8 Bytes.
 * @returns Base64 string.
 */
export function u8toBase64(u8: Uint8Array): string {
  let binary = '';
  for (const byte of u8) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

/**
 * Encode bytes using native Base64 support.
 * @param u8 Bytes.
 * @returns Base64 string.
 */
export function u8toBase64Modern(u8: Uint8Array): string {
  return u8.toBase64();
}

/**
 * Convert bigendian bytes to an unsigned bigint, using the surprisingly-fast
 * approach of converting to hex first.  Don't use this if toHex is not
 * available, since our local implementation of toHex doesn't get the speed
 * bump.
 *
 * @param buf Buffer to convert.
 * @returns BigInt version of buf.
 */
export function u8toUBigIntHex(buf: Uint8Array): bigint {
  if (buf.length === 0) {
    return 0n;
  }
  // eslint-disable-next-line prefer-template
  return BigInt('0x' + buf.toHex());
}

/**
 * Convert bigendian bytes to a bigint, using a DataView, which is
 * faster than going a byte at a time, but a lot slower than the toHex
 * approach.
 *
 * @param buf Buffer to convert.
 * @returns BigInt version of buf.
 */
export function u8toUBigIntDV(buf: Uint8Array): bigint {
  const len = buf.byteLength;
  const fast = len - (len % 8);
  const dv = new DataView(buf.buffer, buf.byteOffset, len);
  let bi: number | bigint = 0n;
  let i = 0;

  for (; i < fast; i += 8) {
    bi = (bi << 64n) | dv.getBigUint64(i, false);
  }
  for (; i < len; i++) {
    bi = (bi << 8n) | BigInt(buf[i]);
  }
  return bi;
}
