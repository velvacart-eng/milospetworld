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

/**
 * Provider failure with billing certainty.
 *  - "none":    the request was definitively rejected before billing
 *               (e.g. HTTP 4xx) — safe to settle as unbilled.
 *  - "unknown": the outcome is uncertain (timeout, network reset, 5xx,
 *               malformed response) — the reservation estimate must be
 *               retained because the provider may have charged.
 */
export class ProviderError extends Error {
  constructor(
    message: string,
    readonly billing: "none" | "unknown" = "unknown",
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export interface ImageGenerationProvider {
  readonly key: string;
  /** Provider-side model id actually used — recorded on the usage event. */
  readonly modelKey: string;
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
  readonly modelKey: string;
  constructor(private readonly config: ImageGenConfig) {
    this.modelKey = config.model;
  }

  async generate(prompt: string, aspectRatio: string): Promise<GeneratedImage> {
    let res: Response;
    try {
      res = await fetch(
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
    } catch (err) {
      // Timeout / DNS / connection reset — billing outcome unknown.
      throw new ProviderError(
        `gemini request failed: ${err instanceof Error ? err.message : "network error"}`,
        "unknown",
      );
    }

    const declared = Number(res.headers.get("content-length") ?? "0");
    if (declared > MAX_RESPONSE_BYTES) {
      throw new ProviderError("gemini response exceeds size limit", "unknown");
    }
    if (!res.ok) {
      // Do not leak provider payloads — they can echo request details.
      // 4xx = request rejected before billing; 5xx = outcome unknown.
      const billing = res.status >= 400 && res.status < 500 ? "none" : "unknown";
      throw new ProviderError(`gemini image request failed (HTTP ${res.status})`, billing);
    }

    const raw = await res.text();
    if (raw.length > MAX_RESPONSE_BYTES) {
      throw new ProviderError("gemini response exceeds size limit", "unknown");
    }
    let body: {
      candidates?: { content?: { parts?: GeminiInlinePart[] } }[];
    };
    try {
      body = JSON.parse(raw);
    } catch {
      throw new ProviderError("gemini returned malformed response", "unknown");
    }
    const parts = body.candidates?.[0]?.content?.parts ?? [];
    const image = parts.find((p) => p.inlineData?.data);
    if (!image?.inlineData?.data) {
      throw new ProviderError("gemini returned no image data", "unknown");
    }

    const bytes = new Uint8Array(Buffer.from(image.inlineData.data, "base64"));
    // Trust decoded bytes, not the provider's claimed mime type.
    const sniffed = inspectImage(bytes);
    if (!sniffed) {
      throw new ProviderError("provider returned unrecognized image data", "unknown");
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
