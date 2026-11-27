"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateSettingAction, toggleFlagAction } from "../settings-users-actions";
import type { ProductActionState } from "../products/actions";

const initial: ProductActionState = {};

export function SettingRowForm({
  settingKey,
  isSecret,
  canEdit,
}: {
  settingKey: string;
  isSecret: boolean;
  canEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState(updateSettingAction, initial);
  if (isSecret) {
    return <span className="text-xs text-charcoal/50">Stored in secret store — not editable here.</span>;
  }
  if (!canEdit) return null;
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="key" value={settingKey} />
      <Input name="value" placeholder="New value (JSON)" className="w-56" />
      <Button type="submit" size="sm" variant="ghost" disabled={pending}>Save</Button>
      {(state.error || state.message) && (
        <span className={`text-xs ${state.error ? "text-red-600" : "text-emerald-700"}`}>
          {state.error ?? state.message}
        </span>
      )}
    </form>
  );
}

export function FlagToggle({ flagKey, enabled, canEdit }: { flagKey: string; enabled: boolean; canEdit: boolean }) {
  const [state, formAction, pending] = useActionState(toggleFlagAction, initial);
  if (!canEdit) {
    return <span className={`text-xs ${enabled ? "text-emerald-700" : "text-charcoal/50"}`}>{enabled ? "on" : "off"}</span>;
  }
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="key" value={flagKey} />
      <input type="hidden" name="enabled" value={enabled ? "false" : "true"} />
      <Button type="submit" size="sm" variant={enabled ? "outline" : "primary"} disabled={pending}>
        {pending ? "…" : enabled ? "Disable" : "Enable"}
      </Button>
      {(state.error || state.message) && (
        <span className={`text-xs ${state.error ? "text-red-600" : "text-emerald-700"}`}>
          {state.error ?? state.message}
        </span>
      )}
    </form>
  );
}
