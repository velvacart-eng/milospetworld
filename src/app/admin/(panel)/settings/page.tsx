import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { isImageGenerationReady } from "@/lib/media-gen/config";
import { isSupabaseConfigured } from "@/lib/env";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { SettingRowForm, FlagToggle } from "./settings-forms";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminArea("/admin/settings");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canSettings = perms.has("admin.settings.manage");
  const canAi = perms.has("ai.manage");

  const [settingsRes, flagsRes, providersRes, modelsRes, budgetsRes] = await Promise.all([
    canSettings ? db.from("system_settings").select("key, value, description, is_secret, updated_at").order("key") : Promise.resolve({ data: [] }),
    canSettings ? db.from("feature_flags").select("*").order("key") : Promise.resolve({ data: [] }),
    canAi ? db.from("ai_providers").select("id, key, name, is_enabled, credential_env_var, base_url") : Promise.resolve({ data: [] }),
    canAi ? db.from("ai_models").select("id, provider_id, model_key, display_name, is_enabled, image_cost_minor").order("model_key") : Promise.resolve({ data: [] }),
    canAi ? db.from("ai_budget_limits").select("id, scope, period, max_cost_minor, currency, is_active") : Promise.resolve({ data: [] }),
  ]);

  const settings = settingsRes.data ?? [];
  const flags = flagsRes.data ?? [];
  const providers = providersRes.data ?? [];
  const models = modelsRes.data ?? [];
  const budgets = budgetsRes.data ?? [];

  // Secret redaction happens server-side: we never select is_secret values
  // into the client — the value column is replaced before render.
  const providerIds = new Map(providers.map((p) => [p.id, p.name]));
  const genReady = await isImageGenerationReady(db as never).catch(() => false);

  return (
    <div>
      <PageHeader
        title="Settings"
        description="System configuration, feature flags and AI provider/budget configuration. Secrets are shown as configured/not-configured only — values never reach the browser."
        breadcrumbs={[{ label: "Administration" }]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminSection title="System settings" description="Non-secret configuration values.">
          <DataTable head={["Key", "Value", "Updated", "Action"]} empty="No settings.">
            {settings.map((s) => (
              <tr key={s.key}>
                <Td className="font-mono text-xs">{s.key}</Td>
                <Td className="max-w-56 truncate font-mono text-xs">
                  {s.is_secret ? "•••••• (secret)" : JSON.stringify(s.value)}
                </Td>
                <Td className="text-xs">{new Date(s.updated_at).toLocaleDateString()}</Td>
                <Td className="w-72">
                  <SettingRowForm settingKey={s.key} isSecret={s.is_secret} canEdit={canSettings} />
                </Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>

        <AdminSection title="Feature flags" description="Launch-restricted capabilities. Everything starts disabled.">
          <DataTable head={["Flag", "Description", "State", "Action"]} empty="No flags.">
            {flags.map((f) => (
              <tr key={f.key}>
                <Td className="font-mono text-xs">{f.key}</Td>
                <Td className="max-w-64 text-xs text-charcoal/60">{f.description ?? "—"}</Td>
                <Td><StatusBadge status={f.enabled ? "active" : "archived"} /></Td>
                <Td className="w-40">
                  <FlagToggle flagKey={f.key} enabled={f.enabled} canEdit={canSettings} />
                </Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>

      {(canAi || canSettings) && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <AdminSection title="AI providers" description="Configured providers — credentials live in env vars, never in the DB.">
            <DataTable head={["Name", "Key", "Enabled", "Credential env"]} empty="No providers.">
              {providers.map((p) => (
                <tr key={p.id}>
                  <Td className="font-medium">{p.name}</Td>
                  <Td className="font-mono text-xs">{p.key}</Td>
                  <Td><StatusBadge status={p.is_enabled ? "active" : "archived"} /></Td>
                  <Td className="font-mono text-xs">{p.credential_env_var ?? "—"}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>

          <AdminSection title="AI models" description="Model pricing and enablement.">
            <DataTable head={["Model", "Provider", "Enabled", "Image cost"]} empty="No models.">
              {models.map((m) => (
                <tr key={m.id}>
                  <Td className="text-xs">{m.display_name ?? m.model_key}</Td>
                  <Td className="text-xs">{providerIds.get(m.provider_id) ?? "—"}</Td>
                  <Td><StatusBadge status={m.is_enabled ? "active" : "archived"} /></Td>
                  <Td className="text-xs">{m.image_cost_minor !== null ? `${m.image_cost_minor}¢` : "—"}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>

          <AdminSection title="AI budgets" description="Spend caps by scope and period.">
            <DataTable head={["Scope", "Period", "Limit", "Currency", "Active"]} empty="No budget limits.">
              {budgets.map((b) => (
                <tr key={b.id}>
                  <Td className="font-mono text-xs">{b.scope}</Td>
                  <Td className="text-xs">{b.period}</Td>
                  <Td>${((b.max_cost_minor ?? 0) / 100).toFixed(2)}</Td>
                  <Td>{b.currency}</Td>
                  <Td><StatusBadge status={b.is_active ? "active" : "archived"} /></Td>
                </tr>
              ))}
            </DataTable>
            <p className="mt-3 text-xs text-charcoal/50">
              Budgets are not editable here — financial changes require elevated authorization and audit logging.
            </p>
          </AdminSection>
        </div>
      )}

      <div className="mt-6">
        <AdminSection title="Environment" description="Deployment configuration status.">
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold uppercase text-charcoal/50">Supabase</dt>
              <dd>{isSupabaseConfigured() ? "configured" : "not configured"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-charcoal/50">Image generation</dt>
              <dd>{genReady ? "ready" : "disabled / not configured"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-charcoal/50">Secret values</dt>
              <dd>Never returned to the browser</dd>
            </div>
          </dl>
        </AdminSection>
      </div>
    </div>
  );
}
