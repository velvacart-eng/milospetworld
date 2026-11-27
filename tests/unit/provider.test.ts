import { describe, it, expect, vi, afterEach } from "vitest";
import { GeminiImageProvider, ProviderError } from "@/lib/media-gen/provider";

const provider = new GeminiImageProvider({
  providerKey: "gemini",
  model: "test-model",
  apiKey: "test-key",
});

function pngBytes(): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  b.set([0, 0, 0, 0x0d], 8);
  b.set([0x49, 0x48, 0x44, 0x52], 12);
  b.set([0, 0, 3, 0x20, 0, 0, 2, 0x58], 16); // 800x600
  return b;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("GeminiImageProvider billing classification", () => {
  it("exposes provider key + model for usage records", () => {
    expect(provider.key).toBe("gemini");
    expect(provider.modelKey).toBe("test-model");
  });

  it("HTTP 4xx is confirmed-unbilled", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "bad" }, 400)));
    await expect(provider.generate("a pet", "1:1")).rejects.toMatchObject({
      billing: "none",
    });
    await expect(provider.generate("a pet", "1:1")).rejects.toBeInstanceOf(ProviderError);
  });

  it("HTTP 5xx is billing-unknown", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "oops" }, 503)));
    await expect(provider.generate("a pet", "1:1")).rejects.toMatchObject({
      billing: "unknown",
    });
  });

  it("network failure / timeout is billing-unknown — never assumed free", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("The operation timed out")));
    await expect(provider.generate("a pet", "1:1")).rejects.toMatchObject({
      billing: "unknown",
    });
  });

  it("malformed or image-less 200 responses are billing-unknown", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ candidates: [] })));
    await expect(provider.generate("a pet", "1:1")).rejects.toMatchObject({
      billing: "unknown",
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not json", { status: 200 })));
    await expect(provider.generate("a pet", "1:1")).rejects.toMatchObject({
      billing: "unknown",
    });
  });

  it("returns sniffed bytes with unknown actual cost", async () => {
    const b64 = Buffer.from(pngBytes()).toString("base64");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: b64 } }] } }],
        }),
      ),
    );
    const img = await provider.generate("a pet", "1:1");
    expect(img.mimeType).toBe("image/png");
    expect(img.widthPx).toBe(800);
    expect(img.actualCostMinor).toBeNull();
  });
});
