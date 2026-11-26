import { getAdminSession, hasAdminAreaAccess } from "@/lib/admin/auth";
import { isSupabaseConfigured } from "@/lib/env";

export default async function AdminHomePage() {
  const session = await getAdminSession();
  if (!session) return null; // layout guard already redirected
  const configured = isSupabaseConfigured();
  const canAccess = configured ? await hasAdminAreaAccess() : false;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin</h1>
        <p className="mt-1 text-stone-600">
          Signed in as <span className="font-medium">{session.email ?? session.userId}</span>
        </p>
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="font-semibold">Access</h2>
        {!configured ? (
          <p className="mt-2 text-sm text-amber-700">
            Supabase is not configured — set environment variables to enable the admin backend.
          </p>
        ) : !canAccess ? (
          <p className="mt-2 text-sm text-amber-700">
            Your account is authenticated but has no administrative permissions.
          </p>
        ) : (
          <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-stone-500">User ID</dt>
              <dd className="font-mono text-xs">{session.userId}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Roles</dt>
              <dd>{session.roles.length ? session.roles.join(", ") : "(permission-based access)"}</dd>
            </div>
          </dl>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="font-semibold">Coming in later specifications</h2>
        <ul className="mt-2 list-inside list-disc text-sm text-stone-600">
          <li>Product catalogue management (SPEC-04)</li>
          <li>Editorial workflow and review queues</li>
          <li>Research, safety and scoring tools</li>
          <li>Affiliate program and offer management</li>
        </ul>
      </section>
    </div>
  );
}
