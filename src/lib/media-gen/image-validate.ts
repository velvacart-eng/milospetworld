import "server-only";

/**
 * SPEC-05A image input validation. Decoded bytes are authoritative —
 * MIME headers and client claims are never trusted. SVG is deliberately
 * unsupported here: brand SVGs are project-owned assets, not uploads.
 */

export const ALLOWED_IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
]);

/** Bucket limit is 10 MB; generated/provider payloads get the same cap. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
/** Reasonable pixel ceiling for web imagery (4096×4096). */
export const MAX_IMAGE_DIMENSION = 4096;
export const MAX_IMAGE_PIXELS = 16_777_216;

export const ALLOWED_ASPECT_RATIOS = ["1:1", "4:3", "3:4", "16:9", "9:16"] as const;
export type AspectRatio = (typeof ALLOWED_ASPECT_RATIOS)[number];

export function isAllowedAspectRatio(v: string): v is AspectRatio {
  return (ALLOWED_ASPECT_RATIOS as readonly string[]).includes(v);
}

export interface ImageInfo {
  mimeType: string;
  widthPx: number | null;
  heightPx: number | null;
}

function u32(b: Uint8Array, o: number): number {
  return ((b[o] ?? 0) << 24) | ((b[o + 1] ?? 0) << 16) | ((b[o + 2] ?? 0) << 8) | (b[o + 3] ?? 0);
}
function u16(b: Uint8Array, o: number): number {
  return ((b[o] ?? 0) << 8) | (b[o + 1] ?? 0);
}
function ascii(b: Uint8Array, o: number, s: string): boolean {
  for (let i = 0; i < s.length; i++) if (b[o + i] !== s.charCodeAt(i)) return false;
  return true;
}

/**
 * Sniffs the real format from magic bytes and reads dimensions.
 * Returns null when the bytes are not a recognized supported image.
 */
export function inspectImage(bytes: Uint8Array): ImageInfo | null {
  try {
    // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width/height at bytes 16/20
    if (bytes.length > 24 && bytes[0] === 0x89 && ascii(bytes, 1, "PNG\r\n\x1a\n")) {
      const w = u32(bytes, 16);
      const h = u32(bytes, 20);
      return w > 0 && h > 0 ? { mimeType: "image/png", widthPx: w, heightPx: h } : null;
    }
    // JPEG: FF D8, scan for SOF marker
    if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
      let i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xff) break;
        const marker = bytes[i + 1];
        if (marker === undefined) break;
        const len = u16(bytes, i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          const h = u16(bytes, i + 5);
          const w = u16(bytes, i + 7);
          return w > 0 && h > 0 ? { mimeType: "image/jpeg", widthPx: w, heightPx: h } : null;
        }
        i += 2 + len;
      }
      return null;
    }
    // WebP: RIFF....WEBP, VP8/VP8L/VP8X variants
    if (bytes.length > 30 && ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WEBP")) {
      const fourcc = String.fromCharCode(bytes[12] ?? 0, bytes[13] ?? 0, bytes[14] ?? 0, bytes[15] ?? 0);
      if (fourcc === "VP8X" && bytes.length > 30) {
        // 24-bit LE width-1 / height-1 at bytes 24/27
        const w = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16));
        const h = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16));
        return { mimeType: "image/webp", widthPx: w, heightPx: h };
      }
      if (fourcc === "VP8 " && bytes.length > 30) {
        // lossy: start code 9D 01 2A at 23, dims at 26/28 (14-bit)
        const w = u16(bytes, 26) & 0x3fff;
        const h = u16(bytes, 28) & 0x3fff;
        return w > 0 && h > 0 ? { mimeType: "image/webp", widthPx: w, heightPx: h } : null;
      }
      if (fourcc === "VP8L" && bytes.length > 25) {
        const b0 = bytes[21]!, b1 = bytes[22]!, b2 = bytes[23]!, b3 = bytes[24]!;
        const w = 1 + (((b1 & 0x3f) << 8) | b0);
        const h = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
        return { mimeType: "image/webp", widthPx: w, heightPx: h };
      }
      return { mimeType: "image/webp", widthPx: null, heightPx: null };
    }
    // AVIF/HEIF: ftyp box with avif/avis brand
    if (bytes.length > 16 && ascii(bytes, 4, "ftyp")) {
      const brand = String.fromCharCode(bytes[8] ?? 0, bytes[9] ?? 0, bytes[10] ?? 0, bytes[11] ?? 0);
      if (["avif", "avis"].includes(brand)) {
        return { mimeType: "image/avif", widthPx: null, heightPx: null };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export interface ValidationResult {
  ok: boolean;
  info?: ImageInfo;
  error?: string;
}

/**
 * Full validation: recognized signature, size bounds, dimension/pixel caps.
 * `claimedMime` (when provided) must agree with the sniffed format.
 */
export function validateImageBytes(
  bytes: Uint8Array,
  claimedMime?: string | null,
): ValidationResult {
  if (bytes.byteLength === 0) return { ok: false, error: "empty image" };
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    return { ok: false, error: `image exceeds ${MAX_IMAGE_BYTES / 1024 / 1024} MB limit` };
  }
  const info = inspectImage(bytes);
  if (!info) return { ok: false, error: "unrecognized or unsupported image format" };
  if (claimedMime && claimedMime !== info.mimeType) {
    return { ok: false, error: `claimed type ${claimedMime} does not match content (${info.mimeType})` };
  }
  if (info.widthPx !== null && info.heightPx !== null) {
    if (info.widthPx > MAX_IMAGE_DIMENSION || info.heightPx > MAX_IMAGE_DIMENSION) {
      return { ok: false, error: `image dimensions exceed ${MAX_IMAGE_DIMENSION}px` };
    }
    if (info.widthPx * info.heightPx > MAX_IMAGE_PIXELS) {
      return { ok: false, error: "image exceeds maximum pixel count" };
    }
  }
  return { ok: true, info };
}
