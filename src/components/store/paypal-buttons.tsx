"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    paypal?: {
      Buttons: (config: {
        style?: Record<string, unknown>;
        createOrder: () => Promise<string>;
        onApprove: (data: { orderID: string }) => Promise<void>;
        onError?: (err: unknown) => void;
      }) => { render: (el: HTMLElement) => void; isEligible?: () => boolean };
    };
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;

function loadSdk(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.paypal) return resolve();

    // App-Router client-side navigation keeps injected scripts in the DOM.
    // A tag that already errored can never fire "load" again — drop it so a
    // retry actually re-requests the SDK instead of hanging forever.
    let s = document.querySelector<HTMLScriptElement>(
      'script[data-paypal-sdk="true"]',
    );
    if (s?.dataset.paypalFailed === "true") {
      s.remove();
      s = null;
    }
    if (!s) {
      const el = document.createElement("script");
      el.src = `https://www.paypal.com/sdk/js?client-id=${CLIENT_ID}&currency=USD&intent=capture`;
      el.async = true;
      el.dataset.paypalSdk = "true";
      el.dataset.paypalFailed = "pending";
      el.onload = () => { el.dataset.paypalFailed = "false"; };
      el.onerror = () => { el.dataset.paypalFailed = "true"; };
      document.body.appendChild(el);
      s = el;
    }

    // Poll for window.paypal — a tag injected by an earlier mount may have
    // finished (or failed) before this mount ran, so events alone can miss it.
    const started = Date.now();
    const poll = setInterval(() => {
      if (window.paypal) {
        clearInterval(poll);
        resolve();
      } else if (s.dataset.paypalFailed === "true" || Date.now() - started > 15000) {
        clearInterval(poll);
        reject(new Error("sdk load"));
      }
    }, 150);
  });
}

export const paypalEnabled = Boolean(CLIENT_ID);

/**
 * Renders PayPal Smart Buttons. Parent supplies createOrder (which creates the
 * store order + paypal order server-side) and onApproved (capture + confirm).
 */
export function PayPalButtons({
  createOrder,
  onApproved,
  onError,
  disabled,
}: {
  createOrder: () => Promise<string>;
  onApproved: (paypalOrderId: string) => Promise<void>;
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const rendered = useRef(false);

  // Keep latest callbacks in refs so the buttons never go stale.
  const cb = useRef({ createOrder, onApproved, onError });
  useEffect(() => {
    cb.current = { createOrder, onApproved, onError };
  }, [createOrder, onApproved, onError]);

  useEffect(() => {
    if (!CLIENT_ID || disabled || rendered.current) return;
    let cancelled = false;
    loadSdk()
      .then(() => {
        if (cancelled || !ref.current || rendered.current) return;
        rendered.current = true;
        try {
          window.paypal!
            .Buttons({
            style: {
              layout: "vertical",
              color: "gold",
              shape: "rect",
              label: "paypal",
              height: 45,
            },
            createOrder: () => cb.current.createOrder(),
            onApprove: async (data) => {
              await cb.current.onApproved(data.orderID);
            },
              onError: () =>
                cb.current.onError(
                  "PayPal checkout failed — please try again.",
                ),
            })
            .render(ref.current!);
        } catch {
          // Allow a later effect pass (e.g. form becomes valid again) to retry.
          rendered.current = false;
          cb.current.onError("PayPal buttons could not render — please refresh.");
          return;
        }
        setReady(true);
      })
      .catch(() =>
        cb.current.onError("Could not load PayPal — check your connection."),
      );
    return () => {
      cancelled = true;
    };
  }, [disabled]);

  if (!CLIENT_ID) return null;

  return (
    <div className={disabled ? "pointer-events-none opacity-50" : ""}>
      {!ready && (
        <div className="flex h-11 items-center justify-center rounded-lg bg-muted px-3 text-center text-sm text-muted-foreground">
          {disabled
            ? "Payment options appear once your details are complete"
            : "Loading PayPal…"}
        </div>
      )}
      <div ref={ref} />
    </div>
  );
}
