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
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Create a fallback encoder with a table of two-character outputs.
 * @param url Use unpadded Base64url.
 * @returns Byte encoder.
 */
function makeEncoder(url: boolean): (bytes: Uint8Array) => string {
  const alphabet = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789${
    url ? '-_' : '+/'}`;
  // Each 24-bit group maps to two 12-bit table entries.
  const pairs = Array.from({length: 4096}, (_, i) => {
    const high = i >> 6;
    return alphabet[high] + alphabet[i & 63];
  });

  return bytes => {
    let result = '';
    let i = 0;
    for (; i + 2 < bytes.length; i += 3) {
      const group = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      result += pairs[group >> 12] + pairs[group & 4095];
    }
    if (i < bytes.length) {
      const tail = (bytes[i] << 8) | (bytes[i + 1] ?? 0);
      result += pairs[tail >> 4];
      if (i + 1 < bytes.length) {
        result += alphabet[(tail & 15) << 2];
        if (!url) {
          result += '=';
        }
      } else if (!url) {
        result += '==';
      }
    }
    return result;
  };
}

let encodeBase64: ReturnType<typeof makeEncoder> | undefined;
let encodeBase64url: ReturnType<typeof makeEncoder> | undefined;

/**
 * Encode bytes as padded Base64.
 * @param bytes Bytes.
 * @returns Base64 string.
 */
export function u8toBase64(bytes: Uint8Array): string {
  encodeBase64 ??= makeEncoder(false);
  return encodeBase64(bytes);
}

/**
 * Encode bytes as unpadded Base64url.
 * @param bytes Bytes.
 * @returns Base64url string.
 */
export function u8toBase64url(bytes: Uint8Array): string {
  encodeBase64url ??= makeEncoder(true);
  return encodeBase64url(bytes);
}

/**
 * Decode Base64url using the standard Base64 fallback.
 * @param str Base64url string.
 * @returns Bytes.
 */
export function base64urltoU8(str: string): Uint8Array<ArrayBuffer> {
  return base64toU8(str.replaceAll('-', '+').replaceAll('_', '/'));
}

const urlOptions = {alphabet: 'base64url', omitPadding: true} as const;

/**
 * Decode Base64url while retaining support for mixed alphabets.
 * @param str Base64url string.
 * @returns Bytes.
 */
export function base64urltoU8Modern(str: string): Uint8Array<ArrayBuffer> {
  if (str.includes('+') || str.includes('/')) {
    str = str.replaceAll('+', '-').replaceAll('/', '_');
  }
  return Uint8Array.fromBase64(str, urlOptions);
}

/**
 * Encode bytes using native Base64url support.
 * @param bytes Bytes.
 * @returns Unpadded Base64url.
 */
export function u8toBase64urlModern(bytes: Uint8Array): string {
  return bytes.toBase64(urlOptions);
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
