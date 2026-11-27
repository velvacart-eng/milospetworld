"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { grantRoleAction, revokeRoleAction } from "../settings-users-actions";
import type { ProductActionState } from "../products/actions";

const initial: ProductActionState = {};

export function RoleActions({
  userId,
  currentRoles,
  roles,
  isSelf,
}: {
  userId: string;
  currentRoles: string[];
  roles: { key: string; name: string }[];
  isSelf: boolean;
}) {
  const [grantState, grantAction, grantPending] = useActionState(grantRoleAction, initial);
  const [revokeState, revokeAction, revokePending] = useActionState(revokeRoleAction, initial);
  const [selected, setSelected] = useState("");

  const grantable = roles.filter((r) => !currentRoles.includes(r.key));

  return (
    <div className="space-y-1.5">
      {isSelf ? (
        <p className="text-xs text-charcoal/40">Cannot modify your own roles.</p>
      ) : (
        <>
          <form action={grantAction} className="flex items-center gap-1.5">
            <input type="hidden" name="user_id" value={userId} />
            <Select
              name="role_key"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="w-32"
              aria-label="Role to grant"
            >
              <option value="">Grant role…</option>
              {grantable.map((r) => (
                <option key={r.key} value={r.key}>{r.name}</option>
              ))}
            </Select>
            <Button type="submit" size="sm" variant="ghost" disabled={grantPending || !selected}>
              Grant
            </Button>
          </form>
          {currentRoles.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {currentRoles.map((rk) => (
                <form key={rk} action={revokeAction} className="inline">
                  <input type="hidden" name="user_id" value={userId} />
                  <input type="hidden" name="role_key" value={rk} />
                  <button
                    type="submit"
                    disabled={revokePending}
                    className="rounded border border-border px-1.5 py-0.5 text-[10px] text-charcoal/60 hover:border-red-300 hover:text-red-600"
                    title={`Revoke ${rk}`}
                  >
                    {rk} ✕
                  </button>
                </form>
              ))}
            </div>
          )}
          {(grantState.error || revokeState.error) && (
            <p className="text-xs text-red-600">{grantState.error ?? revokeState.error}</p>
          )}
          {(grantState.message || revokeState.message) && (
            <p className="text-xs text-emerald-700">{grantState.message ?? revokeState.message}</p>
          )}
        </>
      )}
    </div>
  );
}
