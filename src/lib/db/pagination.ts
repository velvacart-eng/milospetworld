import { z } from "zod";

/** Consistent pagination contract for repository list queries (SPEC-03 §26). */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(24),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export interface Page<T> {
  items: T[];
  page: number;
  perPage: number;
  total: number;
  hasMore: boolean;
}

export function toPage<T>(items: T[], total: number, q: PageQuery): Page<T> {
  return {
    items,
    page: q.page,
    perPage: q.perPage,
    total,
    hasMore: q.page * q.perPage < total,
  };
}

/** Range bounds for supabase `.range()` calls (0-based, inclusive). */
export function rangeFor(q: PageQuery): [number, number] {
  const from = (q.page - 1) * q.perPage;
  return [from, from + q.perPage - 1];
}
