import { z } from "zod";

/** Shared input schemas. Reuse these in route handlers and server actions. */

export const slugSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case");

export const emailSchema = z.email();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(24),
});

export const uuidSchema = z.uuid();

/**
 * Safe internal redirect. Returns the fallback for anything that isn't a
 * same-site path — prevents open-redirect abuse via `?next=` params.
 */
export function safeRedirectPath(candidate: string | null | undefined, fallback = "/"): string {
  if (!candidate) return fallback;
  // Only allow paths starting with a single "/" — rejects "//evil.com", "https://…", "javascript:…"
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) {
    return fallback;
  }
  return candidate;
}
