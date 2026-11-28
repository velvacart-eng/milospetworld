/** Serializable icon keys — resolved to components inside the client shell. */
export type AdminNavIcon =
  | "dashboard" | "products" | "categories" | "brands" | "needs"
  | "markets" | "research" | "safety" | "editorial" | "affiliates"
  | "media" | "analytics" | "seo" | "users" | "settings" | "audit" | "system";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: AdminNavIcon;
  /** Any-of permission keys; empty = any admin-area user. */
  permissions: string[];
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

/**
 * Permission-aware admin navigation (SPEC-06 §5). Every destination maps
 * to at least one real permission; pages re-check permissions server-side
 * — hidden nav is never the only guard. Icons are string keys so this
 * module stays serializable across the server→client boundary.
 */
export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: "dashboard", permissions: [] }],
  },
  {
    label: "Catalogue",
    items: [
      {
        href: "/admin/products",
        label: "Products",
        icon: "products",
        permissions: ["products.read_internal"],
      },
      {
        href: "/admin/categories",
        label: "Categories",
        icon: "categories",
        permissions: ["taxonomy.manage"],
      },
      {
        href: "/admin/brands",
        label: "Brands",
        icon: "brands",
        permissions: ["taxonomy.manage"],
      },
      {
        href: "/admin/needs",
        label: "Customer needs",
        icon: "needs",
        permissions: ["taxonomy.manage"],
      },
    ],
  },
  {
    label: "Workspaces",
    items: [
      {
        href: "/admin/review",
        label: "Review queue",
        icon: "dashboard",
        permissions: [
          "products.read_internal",
          "editorial.review",
          "content.publish",
          "comparisons.manage",
          "offers.manage",
          "affiliates.manage",
        ],
      },
      {
        href: "/admin/markets",
        label: "Markets",
        icon: "markets",
        permissions: ["taxonomy.manage", "products.read_internal"],
      },
      {
        href: "/admin/research",
        label: "Research",
        icon: "research",
        permissions: ["research.manage", "products.read_internal"],
      },
      {
        href: "/admin/safety",
        label: "Safety",
        icon: "safety",
        permissions: ["safety.review", "products.read_internal"],
      },
      {
        href: "/admin/editorial",
        label: "Editorial",
        icon: "editorial",
        permissions: [
          "editorial.write",
          "editorial.review",
          "editorial.assess",
          "content.publish",
          "products.read_internal",
        ],
      },
      {
        href: "/admin/affiliates",
        label: "Affiliates",
        icon: "affiliates",
        permissions: ["affiliates.manage", "offers.manage", "analytics.read"],
      },
      {
        href: "/admin/media",
        label: "Media",
        icon: "media",
        permissions: ["media.manage", "media.approve", "media.generate"],
      },
    ],
  },
  {
    label: "Insights",
    items: [
      {
        href: "/admin/analytics",
        label: "Analytics",
        icon: "analytics",
        permissions: ["analytics.read"],
      },
      {
        href: "/admin/seo",
        label: "SEO",
        icon: "seo",
        permissions: [
          "editorial.write", "editorial.review", "content.publish",
          "products.write", "products.read_internal", "admin.settings.manage",
        ],
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        href: "/admin/users",
        label: "Users & roles",
        icon: "users",
        permissions: ["admin.users.read", "admin.roles.manage"],
      },
      {
        href: "/admin/settings",
        label: "Settings",
        icon: "settings",
        permissions: ["admin.settings.manage", "ai.manage"],
      },
      {
        href: "/admin/audit",
        label: "Audit log",
        icon: "audit",
        permissions: ["admin.audit.read"],
      },
      {
        href: "/admin/system",
        label: "System",
        icon: "system",
        permissions: ["admin.settings.manage", "ai.manage", "jobs.manage"],
      },
    ],
  },
];

/** Nav groups filtered to the caller's permission set. */
export function visibleNav(perms: Set<string>): AdminNavGroup[] {
  return ADMIN_NAV.map((g) => ({
    ...g,
    items: g.items.filter(
      (i) => i.permissions.length === 0 || i.permissions.some((p) => perms.has(p)),
    ),
  })).filter((g) => g.items.length > 0);
}
