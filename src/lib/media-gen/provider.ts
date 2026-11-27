import "server-only";
import { imageGenCredentials, type ImageGenConfig } from "./config";
import { inspectImage, MAX_IMAGE_BYTES } from "./image-validate";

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
/** Hard request timeout — a hung provider must not pin a staff request. */
const REQUEST_TIMEOUT_MS = 120_000;
/** Provider payloads are base64-in-JSON; cap well above the 10 MB image limit. */
const MAX_RESPONSE_BYTES = MAX_IMAGE_BYTES * 2 + 1024 * 1024;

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
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      },
    );

    const declared = Number(res.headers.get("content-length") ?? "0");
    if (declared > MAX_RESPONSE_BYTES) {
      throw new Error("gemini response exceeds size limit");
    }
    if (!res.ok) {
      // Do not leak provider payloads — they can echo request details.
      throw new Error(`gemini image request failed (HTTP ${res.status})`);
    }

    const raw = await res.text();
    if (raw.length > MAX_RESPONSE_BYTES) {
      throw new Error("gemini response exceeds size limit");
    }
    const body = JSON.parse(raw) as {
      candidates?: { content?: { parts?: GeminiInlinePart[] } }[];
    };
    const parts = body.candidates?.[0]?.content?.parts ?? [];
    const image = parts.find((p) => p.inlineData?.data);
    if (!image?.inlineData?.data) {
      throw new Error("gemini returned no image data");
    }

    const bytes = new Uint8Array(Buffer.from(image.inlineData.data, "base64"));
    // Trust decoded bytes, not the provider's claimed mime type.
    const sniffed = inspectImage(bytes);
    if (!sniffed) {
      throw new Error("provider returned unrecognized image data");
    }

    return {
      bytes,
      mimeType: sniffed.mimeType,
      widthPx: sniffed.widthPx,
      heightPx: sniffed.heightPx,
      actualCostMinor: null, // provider does not itemize cost; estimate is retained
    };
  }
}

/** Returns the configured provider, or null when generation is not ready. */
export function getImageGenerationProvider(): ImageGenerationProvider | null {
  const creds = imageGenCredentials();
  if (!creds) return null;
  return new GeminiImageProvider(creds);
}
