/**
 * Encodes point arrays into tldraw's base64 delta format (b64Vecs).
 *
 * Format:
 * - First point: 3 x Float32 (12 bytes) — full precision x, y, z
 * - Subsequent points: 3 x Float16 (6 bytes) — deltas from previous point
 * - Buffer is Base64-encoded
 */

/**
 * Converts a float to IEEE 754 Float16 (2 bytes).
 * Simple implementation — handles common ranges used in drawing.
 */
function float32ToFloat16(value: number): number {
  const buf = new ArrayBuffer(4);
  const f32 = new Float32Array(buf);
  const u32 = new Uint32Array(buf);
  f32[0] = value;
  const bits = u32[0];

  const sign = (bits >> 16) & 0x8000;
  const exp = ((bits >> 23) & 0xff) - 127 + 15;
  const frac = (bits >> 13) & 0x03ff;

  if (exp <= 0) {
    return sign; // underflow to zero
  } else if (exp >= 31) {
    return sign | 0x7c00; // overflow to infinity
  }
  return sign | (exp << 10) | frac;
}

export interface DrawPoint {
  x: number;
  y: number;
  z?: number;
}

/**
 * Encodes an array of points into tldraw's segment b64 format.
 */
export function encodeDrawPoints(points: DrawPoint[]): string {
  if (points.length === 0) return "";

  // Calculate buffer size: first point = 12 bytes, rest = 6 bytes each
  const bufferSize = 12 + (points.length - 1) * 6;
  const buffer = new ArrayBuffer(bufferSize);
  const view = new DataView(buffer);
  let offset = 0;

  // First point: full Float32 x, y, z
  const first = points[0];
  view.setFloat32(offset, first.x, true);
  offset += 4;
  view.setFloat32(offset, first.y, true);
  offset += 4;
  view.setFloat32(offset, first.z ?? 0.5, true);
  offset += 4;

  // Subsequent points: Float16 deltas
  let prevX = first.x;
  let prevY = first.y;
  let prevZ = first.z ?? 0.5;

  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    const dx = p.x - prevX;
    const dy = p.y - prevY;
    const dz = (p.z ?? 0.5) - prevZ;

    view.setUint16(offset, float32ToFloat16(dx), true);
    offset += 2;
    view.setUint16(offset, float32ToFloat16(dy), true);
    offset += 2;
    view.setUint16(offset, float32ToFloat16(dz), true);
    offset += 2;

    prevX = p.x;
    prevY = p.y;
    prevZ = p.z ?? 0.5;
  }

  // Convert to base64
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
