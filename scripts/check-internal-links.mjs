#!/usr/bin/env node
/**
 * Broken internal link checker (SPEC-07 §2/§10).
 *
 * Fetches /sitemap.xml from a base URL, crawls every listed page, extracts
 * internal hrefs, and reports links that return non-200 or point at routes
 * that don't exist. External links are skipped.
 *
 * Usage: node scripts/check-internal-links.mjs [baseUrl]
 * Default baseUrl: https://milospetworld.vercel.app
 */

const baseUrl = (process.argv[2] ?? "https://milospetworld.vercel.app").replace(/\/$/, "");
const CONCURRENCY = 8;
const TIMEOUT_MS = 15000;

async function fetchText(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "user-agent": "milospetworld-linkcheck/1.0" },
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

function extractHrefs(html) {
  const hrefs = new Set();
  for (const m of html.matchAll(/href="([^"]+)"/g)) hrefs.add(m[1]);
  return [...hrefs];
}

function toInternalPath(href) {
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return null;
  }
  if (href.startsWith("http")) {
    try {
      const u = new URL(href);
      if (u.origin !== baseUrl) return null;
      return u.pathname + u.search;
    } catch {
      return null;
    }
  }
  if (href.startsWith("/")) return href;
  return null;
}

async function pool(items, worker) {
  const results = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        results[idx] = await worker(items[idx]);
      }
    }),
  );
  return results;
}

async function headStatus(path) {
  try {
    const res = await fetch(baseUrl + path, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": "milospetworld-linkcheck/1.0" },
    });
    // Drain body so the connection can be reused/closed cleanly.
    await res.arrayBuffer().catch(() => {});
    return res.status;
  } catch {
    return 0;
  }
}

async function main() {
  console.log(`Link check against ${baseUrl}`);

  const sitemap = await fetchText(`${baseUrl}/sitemap.xml`);
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const paths = locs
    .map((u) => {
      try {
        // Sitemap locs use the canonical domain (milospetworld.com) which may
        // differ from the base URL we crawl (e.g. the vercel.app alias) — the
        // path is what matters, so keep it regardless of origin.
        return new URL(u).pathname;
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  console.log(`Sitemap routes: ${paths.length}`);
  if (paths.length === 0) {
    console.log("Nothing to check — sitemap empty or unreachable.");
    return;
  }

  // Crawl pages for internal links.
  const linkSources = await pool(paths, async (path) => {
    try {
      const html = await fetchText(baseUrl + path);
      return { path, hrefs: extractHrefs(html) };
    } catch (e) {
      return { path, hrefs: [], error: String(e.message ?? e) };
    }
  });

  const fetchErrors = linkSources.filter((s) => s.error);
  if (fetchErrors.length) {
    console.log(`\nPages that failed to fetch (${fetchErrors.length}):`);
    for (const f of fetchErrors) console.log(`  ${f.path} — ${f.error}`);
  }

  // Collect unique internal link targets.
  const targets = new Map(); // path -> Set<sourcePath>
  for (const { path, hrefs } of linkSources) {
    for (const href of hrefs) {
      const p = toInternalPath(href);
      if (!p) continue;
      // Strip hash; keep query for filter URLs (they render 200).
      const clean = p.split("#")[0];
      if (!clean || clean === path) continue;
      if (!targets.has(clean)) targets.set(clean, new Set());
      targets.get(clean).add(path);
    }
  }

  console.log(`Unique internal link targets: ${targets.size}`);

  const targetPaths = [...targets.keys()];
  const statuses = await pool(targetPaths, async (p) => ({ path: p, status: await headStatus(p) }));

  const broken = statuses.filter((s) => s.status === 0 || s.status >= 400);
  if (broken.length === 0) {
    console.log("\nNo broken internal links found.");
    return;
  }

  console.log(`\nBroken internal links (${broken.length}):`);
  for (const b of broken) {
    const sources = [...(targets.get(b.path) ?? [])].slice(0, 5);
    console.log(`  ${b.path} → HTTP ${b.status || "unreachable"}`);
    for (const s of sources) console.log(`      linked from ${s}`);
  }
  process.exitCode = 1;
}

main().catch((e) => {
  console.error("Link check failed:", e);
  process.exitCode = 1;
});
