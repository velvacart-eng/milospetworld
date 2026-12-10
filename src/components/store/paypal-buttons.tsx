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
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-paypal-sdk="true"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("sdk load")));
      return;
    }
    const s = document.createElement("script");
    s.src = `https://www.paypal.com/sdk/js?client-id=${CLIENT_ID}&currency=USD&intent=capture`;
    s.async = true;
    s.dataset.paypalSdk = "true";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("sdk load"));
    document.body.appendChild(s);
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
          .render(ref.current);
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
        <div className="flex h-11 items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
          Loading PayPal…
        </div>
      )}
      <div ref={ref} />
    </div>
  );
}
