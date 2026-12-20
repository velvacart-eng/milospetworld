import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const STORE_HOST_PREFIXES = ["shop.", "store."];
const MAIN_DOMAIN = "milospetworld.com";

/** Store URL prefixes served on the shop subdomain (rewritten to /store/*). */
const STORE_PATHS = new Set([
  "/",
  "/cart",
  "/checkout",
  "/track",
  "/contact",
  "/shipping-returns",
]);
const STORE_PREFIXES = ["/product/", "/category/"];

function isStoreHost(host: string): boolean {
  const h = (host.split(":")[0] ?? "").toLowerCase();
  return STORE_HOST_PREFIXES.some((p) => h.startsWith(p)) || h === "shop.localhost";
}

function isStorePath(pathname: string): boolean {
  if (STORE_PATHS.has(pathname)) return true;
  return STORE_PREFIXES.some((p) => pathname.startsWith(p));
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const { pathname } = request.nextUrl;

  // ---- Store subdomain: shop.milospetworld.com -------------------------
  if (isStoreHost(host)) {
    // Admin lives on the apex domain only — bounce it there so the shop
    // subdomain never serves panel chrome under a different cookie scope.
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      const url = request.nextUrl.clone();
      url.hostname = MAIN_DOMAIN;
      url.host = MAIN_DOMAIN;
      url.port = "";
      url.protocol = "https:";
      return NextResponse.redirect(url, 308);
    }

    // Static assets, APIs and auth routes pass through untouched.
    if (
      pathname.startsWith("/_next") ||
      pathname.startsWith("/api/") ||
      pathname === "/favicon.ico" ||
      pathname === "/robots.txt" ||
      pathname === "/sitemap.xml" ||
      pathname === "/feed.xml"
    ) {
      return NextResponse.next();
    }

    // Internal /store/* links stay on the shop subdomain untouched.
    if (pathname === "/store" || pathname.startsWith("/store/")) {
      return NextResponse.next();
    }

    if (isStorePath(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = pathname === "/" ? "/store" : `/store${pathname}`;
      return NextResponse.rewrite(url);
    }

    // Anything else on the shop subdomain belongs to the main site.
    const url = request.nextUrl.clone();
    url.hostname = MAIN_DOMAIN;
    url.host = MAIN_DOMAIN;
    url.port = "";
    url.protocol = "https:";
    return NextResponse.redirect(url, 308);
  }

  // ---- Main domain ------------------------------------------------------
  // Keep the two sites separate: store URLs on the apex domain bounce to
  // the shop subdomain instead of rendering the store inline.
  if (pathname === "/store" || pathname.startsWith("/store/")) {
    const url = request.nextUrl.clone();
    url.hostname = `shop.${MAIN_DOMAIN}`;
    url.host = `shop.${MAIN_DOMAIN}`;
    url.port = "";
    url.protocol = "https:";
    const rest = pathname === "/store" ? "/" : pathname.slice("/store".length);
    url.pathname = rest === "" ? "/" : rest;
    return NextResponse.redirect(url, 308);
  }

  const isAdminPath =
    pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  if (!isAdminPath) return NextResponse.next();
  return updateSession(request);
}

export const config = {
  matcher: [
    // Run on every page request; static assets are excluded for performance.
    "/((?!_next/static|_next/image|favicon.ico|brand/|graphics/).*)",
  ],
};
