"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * Email capture for lead magnets — posts to /api/leads which stores the
 * signup in public.leads (service role only). No email is sent automatically;
 * the owner can export leads from Supabase for follow-up.
 */
export function LeadMagnetCapture({ magnet, source }: { magnet: string; source?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "saving") return;
    setState("saving");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, magnet, source }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("error");
        setMessage(data.error ?? "Something went wrong — please try again.");
        return;
      }
      setState("done");
    } catch {
      setState("error");
      setMessage("Something went wrong — please try again.");
    }
  }

  if (state === "done") {
    return (
      <p className="rounded-[var(--radius-card)] border border-primary/30 bg-primary-soft/60 px-4 py-3 text-sm font-medium text-charcoal">
        You&apos;re on the list — we&apos;ll send you more free dog care guides.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-label="Email address"
          className="sm:max-w-xs"
        />
        <Button type="submit" disabled={state === "saving"}>
          {state === "saving" ? "Saving…" : "Email me this guide"}
        </Button>
      </div>
      {state === "error" && <p className="text-sm text-red-600">{message}</p>}
      <p className="text-xs text-muted-foreground">
        We only email you about new free guides. No spam, unsubscribe anytime.
      </p>
    </form>
  );
}
