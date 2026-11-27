import { describe, expect, it } from "vitest";
import {
  extForMime,
  publicBucketFor,
  stagingBucketFor,
  MEDIA_CATEGORIES,
} from "@/lib/media-gen/pipeline";
import { imageGenCredentials, isImageGenerationEnvEnabled } from "@/lib/media-gen/config";
import { getImageGenerationProvider } from "@/lib/media-gen/provider";

/**
 * SPEC-05A safeguards: generation must fail closed at every layer when
 * unconfigured, and manual-upload plumbing must stay credential-free.
 */
describe("media generation gates (SPEC-05A)", () => {
  it("env flag defaults to disabled", () => {
    expect(isImageGenerationEnvEnabled()).toBe(false);
  });

  it("no credentials without the env flag", () => {
    expect(imageGenCredentials()).toBeNull();
    expect(getImageGenerationProvider()).toBeNull();
  });

  it("staging buckets are always private; public buckets are the approved targets", () => {
    for (const cat of MEDIA_CATEGORIES) {
      expect(stagingBucketFor(cat)).toMatch(/-staging$/);
      expect(publicBucketFor(cat)).not.toMatch(/-staging$/);
      expect(["product-media", "editorial-media"]).toContain(publicBucketFor(cat));
    }
    expect(stagingBucketFor("category")).toBe("product-media-staging");
    expect(publicBucketFor("category")).toBe("product-media");
    expect(stagingBucketFor("mascot")).toBe("editorial-media-staging");
    expect(publicBucketFor("mascot")).toBe("editorial-media");
  });

  it("mime → extension mapping covers only bucket-allowed types", () => {
    expect(extForMime("image/png")).toBe("png");
    expect(extForMime("image/jpeg")).toBe("jpg");
    expect(extForMime("image/webp")).toBe("webp");
    expect(extForMime("image/avif")).toBe("avif");
    expect(extForMime("image/svg+xml")).toBe("bin"); // svg is NOT bucket-allowed
    expect(extForMime("application/pdf")).toBe("bin");
  });
});
