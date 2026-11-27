import { describe, it, expect } from "vitest";
import {
  inspectImage,
  validateImageBytes,
  isAllowedAspectRatio,
  MAX_IMAGE_BYTES,
} from "@/lib/media-gen/image-validate";

function png(width: number, height: number): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  b.set([0, 0, 0, 0x0d], 8);
  b.set([0x49, 0x48, 0x44, 0x52], 12); // IHDR
  b.set([(width >>> 24) & 255, (width >>> 16) & 255, (width >>> 8) & 255, width & 255], 16);
  b.set([(height >>> 24) & 255, (height >>> 16) & 255, (height >>> 8) & 255, height & 255], 20);
  return b;
}

function jpeg(width: number, height: number): Uint8Array {
  const b = new Uint8Array(20);
  b.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08], 0);
  b.set([(height >> 8) & 255, height & 255, (width >> 8) & 255, width & 255], 7);
  return b;
}

function webpVp8x(width: number, height: number): Uint8Array {
  const b = new Uint8Array(31);
  const enc = (s: string, o: number) => b.set([...s].map((c) => c.charCodeAt(0)), o);
  enc("RIFF", 0); enc("WEBP", 8); enc("VP8X", 12);
  const w = width - 1, h = height - 1;
  b.set([w & 255, (w >> 8) & 255, (w >> 16) & 255], 24);
  b.set([h & 255, (h >> 8) & 255, (h >> 16) & 255], 27);
  return b;
}

describe("image signature validation", () => {
  it("sniffs PNG/JPEG/WebP dimensions from decoded bytes", () => {
    expect(inspectImage(png(800, 600))).toEqual({
      mimeType: "image/png", widthPx: 800, heightPx: 600,
    });
    expect(inspectImage(jpeg(1024, 768))).toEqual({
      mimeType: "image/jpeg", widthPx: 1024, heightPx: 768,
    });
    expect(inspectImage(webpVp8x(1920, 1080))).toEqual({
      mimeType: "image/webp", widthPx: 1920, heightPx: 1080,
    });
  });

  it("rejects SVG and other non-image payloads even with image MIME claims", () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(inspectImage(svg)).toBeNull();
    expect(validateImageBytes(svg, "image/png").ok).toBe(false);
    expect(validateImageBytes(new Uint8Array([1, 2, 3, 4]), "image/png").ok).toBe(false);
  });

  it("rejects claimed-MIME mismatch", () => {
    const r = validateImageBytes(png(100, 100), "image/jpeg");
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/does not match/);
  });

  it("enforces size, dimension and pixel caps", () => {
    expect(validateImageBytes(new Uint8Array(0)).ok).toBe(false);
    const huge = new Uint8Array(MAX_IMAGE_BYTES + 1);
    huge.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    expect(validateImageBytes(huge).ok).toBe(false);
    expect(validateImageBytes(png(5000, 10)).ok).toBe(false); // >4096px side
    expect(validateImageBytes(png(5000, 5000)).ok).toBe(false); // >16.7M px
    expect(validateImageBytes(png(4000, 4000)).ok).toBe(true); // 16M px, within caps
  });

  it("aspect ratio allow-list", () => {
    for (const r of ["1:1", "4:3", "3:4", "16:9", "9:16"]) {
      expect(isAllowedAspectRatio(r)).toBe(true);
    }
    for (const r of ["21:9", "2:1", "", "1:1; DROP", "16_9"]) {
      expect(isAllowedAspectRatio(r)).toBe(false);
    }
  });
});
