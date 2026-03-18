/**
 * Fractional indexing for z-ordering.
 * tldraw uses alphanumeric strings that sort lexicographically.
 * Examples: "a1", "a1V", "a2", "a3"
 */

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BASE = DIGITS.length; // 62

function incrementDigit(c: string): string {
  const idx = DIGITS.indexOf(c);
  if (idx === -1) return DIGITS[1];
  if (idx + 1 < BASE) return DIGITS[idx + 1];
  return DIGITS[0]; // wrap
}

/**
 * Returns an index string that sorts after the given index.
 */
export function getIndexAbove(index: string): string {
  if (!index) return "a1";

  const chars = index.split("");
  // Try incrementing the last character
  for (let i = chars.length - 1; i >= 0; i--) {
    const next = incrementDigit(chars[i]);
    if (DIGITS.indexOf(next) > DIGITS.indexOf(chars[i])) {
      chars[i] = next;
      return chars.join("");
    }
  }
  // All chars are at max, append "1"
  return index + "1";
}

/**
 * Returns an index string that sorts before the given index.
 */
export function getIndexBelow(index: string): string {
  if (!index) return "a0";

  const chars = index.split("");
  for (let i = chars.length - 1; i >= 0; i--) {
    const idx = DIGITS.indexOf(chars[i]);
    if (idx > 0) {
      chars[i] = DIGITS[idx - 1];
      return chars.slice(0, i + 1).join("");
    }
  }
  // Prepend a lower character
  return "a0" + index;
}

/**
 * Returns an index string that sorts between a and b.
 */
export function getIndexBetween(a: string, b: string): string {
  if (!a) return getIndexBelow(b);
  if (!b) return getIndexAbove(a);

  // Pad to same length
  const maxLen = Math.max(a.length, b.length);
  const pa = a.padEnd(maxLen, DIGITS[0]);
  const pb = b.padEnd(maxLen, DIGITS[0]);

  for (let i = 0; i < maxLen; i++) {
    const ai = DIGITS.indexOf(pa[i]);
    const bi = DIGITS.indexOf(pb[i]);
    if (bi - ai > 1) {
      // There's room between these chars
      const mid = DIGITS[Math.floor((ai + bi) / 2)];
      return pa.slice(0, i) + mid;
    }
  }
  // No room found; append a midpoint character
  return a + DIGITS[Math.floor(BASE / 2)];
}

/**
 * Generate N consecutive indices starting above the given index.
 */
export function getIndicesAbove(startIndex: string, count: number): string[] {
  const result: string[] = [];
  let current = startIndex;
  for (let i = 0; i < count; i++) {
    current = getIndexAbove(current);
    result.push(current);
  }
  return result;
}

/**
 * Generate an initial index for a fresh page.
 */
export function getFirstIndex(): string {
  return "a1";
}
