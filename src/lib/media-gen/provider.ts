import "server-only";
import { imageGenCredentials, type ImageGenConfig } from "./config";

/**
 * SPEC-05A image-generation provider interface.
 *
 * The pipeline never calls a provider directly — it goes through
 * ImageGenerationProvider so vendors can be swapped without touching the
 * staging/review/budget logic. Implementations must return raw image bytes;
 * persistence, hashing and review are handled by the pipeline.
 */

export interface GeneratedImage {
  bytes: Uint8Array;
  mimeType: string;
  widthPx: number | null;
  heightPx: number | null;
  /** Provider-reported cost in minor units, when available. */
  actualCostMinor: number | null;
}

export interface ImageGenerationProvider {
  readonly key: string;
  generate(prompt: string, aspectRatio: string): Promise<GeneratedImage>;
}

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

interface GeminiInlinePart {
  inlineData?: { mimeType?: string; data?: string };
}

/**
 * Gemini image generation via the generateContent API with IMAGE response
 * modality. Requires GEMINI_API_KEY + GEMINI_MODEL env vars (validated by
 * imageGenCredentials before this is ever constructed).
 */
export class GeminiImageProvider implements ImageGenerationProvider {
  readonly key = "gemini";
  constructor(private readonly config: ImageGenConfig) {}

  async generate(prompt: string, aspectRatio: string): Promise<GeneratedImage> {
    const res = await fetch(
      `${GEMINI_BASE}/models/${encodeURIComponent(this.config.model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": this.config.apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ["IMAGE"],
            imageConfig: { aspectRatio },
          },
        }),
      },
    );

    if (!res.ok) {
      // Do not leak provider payloads — they can echo request details.
      throw new Error(`gemini image request failed (HTTP ${res.status})`);
    }

    const body = (await res.json()) as {
      candidates?: { content?: { parts?: GeminiInlinePart[] } }[];
    };
    const parts = body.candidates?.[0]?.content?.parts ?? [];
    const image = parts.find((p) => p.inlineData?.data);
    if (!image?.inlineData?.data) {
      throw new Error("gemini returned no image data");
    }

    const bytes = new Uint8Array(Buffer.from(image.inlineData.data, "base64"));
    const mimeType = image.inlineData.mimeType ?? "image/png";
    const dims = readImageDimensions(bytes, mimeType);

    return {
      bytes,
      mimeType,
      widthPx: dims?.width ?? null,
      heightPx: dims?.height ?? null,
      actualCostMinor: null, // provider does not itemize cost; budget reconciles estimate
    };
  }
}

/** Minimal PNG/JPEG dimension sniffing — avoids an image dependency. */
function readImageDimensions(
  bytes: Uint8Array,
  mimeType: string,
): { width: number; height: number } | null {
  try {
    if (mimeType === "image/png" && bytes.length > 24) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return { width: view.getUint32(16), height: view.getUint32(20) };
    }
    if (mimeType === "image/jpeg" && bytes.length > 4) {
      let i = 2;
      while (i + 9 < bytes.length) {
        const marker = bytes[i + 1];
        if (bytes[i] !== 0xff || marker === undefined) break;
        const len = ((bytes[i + 2] ?? 0) << 8) | (bytes[i + 3] ?? 0);
        // SOF0–SOF15 except DHT/JPG/DAC
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          const height = ((bytes[i + 5] ?? 0) << 8) | (bytes[i + 6] ?? 0);
          const width = ((bytes[i + 7] ?? 0) << 8) | (bytes[i + 8] ?? 0);
          if (width > 0 && height > 0) return { width, height };
        }
        i += 2 + len;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/** Returns the configured provider, or null when generation is not ready. */
export function getImageGenerationProvider(): ImageGenerationProvider | null {
  const creds = imageGenCredentials();
  if (!creds) return null;
  return new GeminiImageProvider(creds);
}
