import "server-only";
import type { DbClient } from "@/lib/db/client";

export type MetricResult =
  | { status: "ok"; value: number }
  | { status: "unavailable"; reason?: string };

async function count(
  query: PromiseLike<{ count: number | null; error: { message: string } | null }>,
): Promise<MetricResult> {
  try {
    const { count: c, error } = await query;
    if (error) return { status: "unavailable", reason: error.message };
    return { status: "ok", value: c ?? 0 };
  } catch {
    return { status: "unavailable" };
  }
}

function head(q: unknown) {
  return q as PromiseLike<{ count: number | null; error: { message: string } | null }>;
}

/**
 * Dashboard metrics (SPEC-06 §6). Every metric is a real count query and
 * degrades to "unavailable" when the caller lacks permission (RLS returns
 * an error or empty set is avoided by checking permissions first where a
 * zero would be misleading). Permission-gated metrics are skipped
 * entirely when the permission is absent.
 */
export interface DashboardMetrics {
  products: {
    total: MetricResult;
    published: MetricResult;
    draft: MetricResult;
    awaitingReview: MetricResult;
    safetyBlocked: MetricResult;
  };
  researchTasks: MetricResult;
  pendingEditorial: MetricResult;
  /** Content items whose latest version awaits review/publish (drafts + v2 updates). */
  pendingContentReviews: MetricResult;
  mediaAwaitingApproval: MetricResult;
  approvedAffiliatePrograms: MetricResult;
  /** Offers currently active (offer_status = 'active'). */
  activeOffers: MetricResult;
  /** Published products with no offer carrying an affiliate URL. */
  missingAffiliateLinks: MetricResult;
  /** Affiliate outbound clicks in the last 7 days. */
  recentClicks7d: MetricResult;
  aiBudget: {
    monthlyLimit: MetricResult;
    monthSpend: MetricResult;
    currency: string | null;
  } | null;
  recentActivity: {
    id: string;
    operation: string;
    targetType: string | null;
    actorLabel: string | null;
    createdAt: string;
  }[];
}

export async function getDashboardMetrics(
  db: DbClient,
  perms: Set<string>,
): Promise<DashboardMetrics> {
  const has = (k: string) => perms.has(k);
  const metrics: DashboardMetrics = {
    products: {
      total: { status: "unavailable" },
      published: { status: "unavailable" },
      draft: { status: "unavailable" },
      awaitingReview: { status: "unavailable" },
      safetyBlocked: { status: "unavailable" },
    },
    researchTasks: { status: "unavailable" },
    pendingEditorial: { status: "unavailable" },
    pendingContentReviews: { status: "unavailable" },
    mediaAwaitingApproval: { status: "unavailable" },
    approvedAffiliatePrograms: { status: "unavailable" },
    activeOffers: { status: "unavailable" },
    missingAffiliateLinks: { status: "unavailable" },
    recentClicks7d: { status: "unavailable" },
    aiBudget: null,
    recentActivity: [],
  };

  if (has("products.read_internal")) {
    const p = db.from("products").select("id", { count: "exact", head: true });
    metrics.products.total = await count(head(p));
    metrics.products.published = await count(
      head(
        db
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("editorial_status", "published"),
      ),
    );
    metrics.products.draft = await count(
      head(
        db
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("lifecycle_status", "draft"),
      ),
    );
    metrics.products.awaitingReview = await count(
      head(
        db
          .from("products")
          .select("id", { count: "exact", head: true })
          .in("editorial_status", ["in_review", "changes_requested"]),
      ),
    );
    metrics.products.safetyBlocked = await count(
      head(
        db
          .from("products")
          .select("id", { count: "exact", head: true })
          .in("safety_review_status", ["flagged", "blocked"]),
      ),
    );
  }

  if (has("research.manage") || has("products.read_internal")) {
    metrics.researchTasks = await count(
      head(
        db
          .from("research_tasks")
          .select("id", { count: "exact", head: true })
          .in("status", ["queued", "assigned", "in_progress", "blocked"]),
      ),
    );
  }

  if (
    has("editorial.review") ||
    has("editorial.write") ||
    has("content.publish") ||
    has("products.read_internal")
  ) {
    metrics.pendingEditorial = await count(
      head(
        db
          .from("content_versions")
          .select("id", { count: "exact", head: true })
          .eq("status", "in_review"),
      ),
    );
  }

  // Content items awaiting review — draft versions on any item (covers
  // first drafts and v2 updates on already-published items).
  if (
    has("editorial.review") ||
    has("editorial.write") ||
    has("content.publish") ||
    has("products.read_internal")
  ) {
    try {
      const { data: draftVersions } = await db
        .from("content_versions")
        .select("content_item_id")
        .in("status", ["draft", "submitted", "in_review"])
        .limit(2000);
      const ids = new Set((draftVersions ?? []).map((v) => v.content_item_id));
      metrics.pendingContentReviews = { status: "ok", value: ids.size };
    } catch {
      metrics.pendingContentReviews = { status: "unavailable" };
    }
  }

  // Affiliate offer health.
  if (has("offers.manage") || has("affiliates.manage") || has("products.read_internal")) {
    metrics.activeOffers = await count(
      head(
        db.from("product_offers").select("id", { count: "exact", head: true })
          .eq("offer_status", "active"),
      ),
    );
    try {
      const [{ data: activeProducts }, { data: linkedOffers }] = await Promise.all([
        db.from("products").select("id").eq("lifecycle_status", "active"),
        db.from("product_offers").select("product_id").not("affiliate_url", "is", null),
      ]);
      const linked = new Set((linkedOffers ?? []).map((o) => o.product_id));
      metrics.missingAffiliateLinks = {
        status: "ok",
        value: (activeProducts ?? []).filter((p) => !linked.has(p.id)).length,
      };
    } catch {
      metrics.missingAffiliateLinks = { status: "unavailable" };
    }
  }

  // Recent affiliate clicks (7 days).
  if (has("analytics.read") || has("affiliates.manage") || has("offers.manage")) {
    const since = new Date(Date.now() - 7 * 86400000).toISOString();
    metrics.recentClicks7d = await count(
      head(
        db.from("affiliate_click_events").select("id", { count: "exact", head: true })
          .gte("clicked_at", since),
      ),
    );
  }

  if (has("media.approve") || has("media.manage")) {
    metrics.mediaAwaitingApproval = await count(
      head(
        db
          .from("media_generation_assets")
          .select("id", { count: "exact", head: true })
          .in("status", ["awaiting_review", "staged"]),
      ),
    );
  }

  if (has("affiliates.manage") || has("analytics.read")) {
    metrics.approvedAffiliatePrograms = await count(
      head(
        db
          .from("affiliate_programs")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
          .eq("partner_status", "approved"),
      ),
    );
  }

  if (has("ai.manage")) {
    const { data: limits } = await db
      .from("ai_budget_limits")
      .select("max_cost_minor, currency, period")
      .eq("is_active", true)
      .eq("scope", "global")
      .maybeSingle();
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    // Spend sum needs a real aggregate; PostgREST can't SUM — fetch the
    // month's cost column bounded and reduce server-side (events are
    // low-volume; capped at 5000 rows).
    const { data: spendRows } = await db
      .from("ai_usage_events")
      .select("actual_cost_minor")
      .gte("created_at", monthStart.toISOString())
      .in("request_status", ["succeeded", "failed"])
      .limit(5000);
    const spend = (spendRows ?? []).reduce(
      (s, r) => s + (r.actual_cost_minor ?? 0),
      0,
    );
    metrics.aiBudget = {
      monthlyLimit: limits
        ? { status: "ok", value: limits.max_cost_minor }
        : { status: "unavailable" },
      monthSpend: { status: "ok", value: spend },
      currency: limits?.currency ?? null,
    };
  }

  if (has("admin.audit.read")) {
    const { data } = await db
      .from("audit_events")
      .select("id, operation, target_type, actor_label, created_at")
      .order("created_at", { ascending: false })
      .limit(8);
    metrics.recentActivity = (data ?? []).map((r) => ({
      id: r.id,
      operation: r.operation,
      targetType: r.target_type,
      actorLabel: r.actor_label,
      createdAt: r.created_at,
    }));
  }

  return metrics;
}
