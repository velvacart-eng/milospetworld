"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@") || state === "loading") return;
    setState("loading");
    try {
      const res = await fetch("/api/store/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="text-sm font-semibold text-primary">
        You&apos;re in! Check your inbox for a welcome gift.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className={compact ? "flex gap-2" : "space-y-2"}>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        className="h-11 w-full rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm outline-none focus:border-primary"
      />
      <Button type="submit" disabled={state === "loading"} className={compact ? "shrink-0" : "w-full"}>
        {state === "loading" ? "Joining…" : "Get 10% off"}
      </Button>
      {state === "error" && (
        <p className="text-xs text-red-600">Something went wrong — try again.</p>
      )}
    </form>
  );
}
