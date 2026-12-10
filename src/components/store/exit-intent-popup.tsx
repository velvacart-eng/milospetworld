"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X, Mail, Tag } from "lucide-react";

const KEY = "mpw-popup-shown";

// Never interrupt a buyer mid-flow.
const SUPPRESS_PATHS = ["/store/checkout", "/store/cart", "/store/recover"];

/** Exit-intent / timed email capture. Shows once per session. */
export function ExitIntentPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  useEffect(() => {
    if (SUPPRESS_PATHS.some((p) => pathname.startsWith(p))) return;
    if (sessionStorage.getItem(KEY)) return;

    let shown = false;
    const show = () => {
      if (shown) return;
      shown = true;
      sessionStorage.setItem(KEY, "1");
      setOpen(true);
    };

    // Desktop: exit intent (mouse leaves through the top of the viewport)
    const onLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) show();
    };
    document.addEventListener("mouseleave", onLeave);

    // Mobile / fallback: after 45s or 60% scroll, whichever first
    const timer = setTimeout(show, 45_000);
    const onScroll = () => {
      const depth =
        window.scrollY /
        Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (depth > 0.6) show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  async function submit(e: React.FormEvent) {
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

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]"
        onClick={() => setOpen(false)}
      />
      <div className="relative w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <button
          type="button"
          aria-label="Close popup"
          onClick={() => setOpen(false)}
          className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-1.5 text-charcoal transition hover:bg-soft-green"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="bg-gradient-to-br from-primary-soft via-cream to-honey-light px-6 pb-6 pt-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white">
            <Tag className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-xl font-black tracking-tight text-charcoal">
            Wait — take 10% off
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Join the Milo&apos;s list and get <strong>WELCOME10</strong> for your
            first order, plus early access to new drops.
          </p>

          {state === "done" ? (
            <p className="mt-5 rounded-xl bg-primary-soft px-4 py-3 text-sm font-bold text-primary">
              You&apos;re in! Check your inbox — your code is on its way.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-5 flex gap-2">
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 min-w-0 flex-1 rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={state === "loading"}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-60"
              >
                <Mail className="h-4 w-4" />
                {state === "loading" ? "…" : "Get code"}
              </button>
            </form>
          )}
          {state === "error" && (
            <p className="mt-2 text-xs text-red-600">
              Something went wrong — try again.
            </p>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-3 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-charcoal hover:underline"
          >
            No thanks, I&apos;ll pay full price
          </button>
        </div>
      </div>
    </div>
  );
}
