import { describe, it, expect, vi, beforeEach } from "vitest";
import { createHash } from "node:crypto";

const mocks = vi.hoisted(() => ({ admin: null as unknown }));
vi.mock("@/lib/db/client", () => ({
  createPrivilegedClient: () => {
    if (!mocks.admin) throw new Error("privileged client unavailable");
    return mocks.admin;
  },
}));

import { publishAsset } from "@/lib/media-gen/pipeline";

function pngBytes(): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  b.set([0, 0, 0, 0x0d], 8);
  b.set([0x49, 0x48, 0x44, 0x52], 12);
  b.set([0, 0, 3, 0x20, 0, 0, 2, 0x58], 16);
  return b;
}

interface FakeOpts {
  bytes?: Uint8Array;
  uploadError?: { message: string } | null;
  removeError?: { message: string } | null;
  publishError?: boolean;
}

function fakeDbs(opts: FakeOpts = {}) {
  const bytes = opts.bytes ?? pngBytes();
  const calls = {
    uploads: [] as { bucket: string; path: string }[],
    removes: [] as { bucket: string; paths: string[] }[],
    userRpc: [] as { fn: string; args: Record<string, unknown> }[],
  };
  const ab = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  const bucket = (name: string) => ({
    download: async () => ({ data: new Blob([ab]), error: null }),
    upload: async (path: string) => {
      calls.uploads.push({ bucket: name, path });
      return { error: opts.uploadError ?? null };
    },
    remove: async (paths: string[]) => {
      calls.removes.push({ bucket: name, paths });
      return { error: opts.removeError ?? null };
    },
  });
  mocks.admin = {
    storage: { from: (b: string) => bucket(b) },
    rpc: async () => ({ error: null, data: null }),
  };
  const user = {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      calls.userRpc.push({ fn, args });
      return { error: opts.publishError ? { message: "db publish failed" } : null };
    },
  };
  return { user: user as never, calls };
}

function asset(over: Record<string, unknown> = {}) {
  const bytes = pngBytes();
  return {
    id: "asset-1",
    category: "lifestyle" as const,
    status: "approved",
    staging_bucket: "editorial-media-staging",
    staging_path: "lifestyle/asset-1/x.png",
    content_hash: createHash("sha256").update(bytes).digest("hex"),
    mime_type: "image/png",
    ...over,
  };
}

beforeEach(() => {
  mocks.admin = null;
});

describe("publishAsset integrity", () => {
  it("rejects unapproved assets before touching storage", async () => {
    const { user, calls } = fakeDbs();
    await expect(
      publishAsset(user, asset({ status: "awaiting_review" })),
    ).rejects.toThrow(/not approved/i);
    expect(calls.uploads).toHaveLength(0);
  });

  it("rejects staged bytes that do not match the approved content hash", async () => {
    const { user, calls } = fakeDbs();
    await expect(
      publishAsset(user, asset({ content_hash: "0".repeat(64) })),
    ).rejects.toThrow(/content hash/i);
    expect(calls.uploads).toHaveLength(0);
    expect(calls.userRpc).toHaveLength(0);
  });

  it("publishes only after hash verification and marks via RPC", async () => {
    const { user, calls } = fakeDbs();
    const res = await publishAsset(user, asset());
    expect(res.publicBucket).toBe("editorial-media");
    expect(res.publicPath).toBe("lifestyle/asset-1/published.png");
    expect(calls.uploads).toEqual([
      { bucket: "editorial-media", path: "lifestyle/asset-1/published.png" },
    ]);
    expect(calls.userRpc.map((r) => r.fn)).toContain("publish_media_asset");
  });

  it("rolls back the public copy when the DB marker fails", async () => {
    const { user, calls } = fakeDbs({ publishError: true });
    await expect(publishAsset(user, asset())).rejects.toThrow(/db publish failed/i);
    expect(calls.removes).toEqual([
      { bucket: "editorial-media", paths: ["lifestyle/asset-1/published.png"] },
    ]);
    // no orphan recorded — cleanup succeeded
    expect(calls.userRpc.map((r) => r.fn)).not.toContain("media_asset_record_orphan");
  });

  it("records a recoverable orphan when rollback deletion also fails", async () => {
    const { user, calls } = fakeDbs({
      publishError: true,
      removeError: { message: "storage unavailable" },
    });
    await expect(publishAsset(user, asset())).rejects.toThrow(/db publish failed/i);
    const orphan = calls.userRpc.find((r) => r.fn === "media_asset_record_orphan");
    expect(orphan).toBeTruthy();
    expect(orphan!.args.p_public_bucket).toBe("editorial-media");
    expect(orphan!.args.p_public_path).toBe("lifestyle/asset-1/published.png");
  });
});
