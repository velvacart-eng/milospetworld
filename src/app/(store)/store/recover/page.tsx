import type { Metadata } from "next";
import { RecoverCart } from "@/components/store/recover-cart";

export const metadata: Metadata = {
  title: { absolute: "Your cart — Milo's Pet World Store" },
  robots: { index: false, follow: false },
};

export default async function RecoverPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const { t } = await searchParams;
  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      {t ? (
        <RecoverCart token={t} />
      ) : (
        <div className="mx-auto max-w-md rounded-[var(--radius-card)] border border-border bg-white p-10 text-center">
          <h1 className="text-xl font-bold">Invalid recovery link</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This cart recovery link is missing its token.
          </p>
        </div>
      )}
    </main>
  );
}
