import type { Metadata } from "next";
import Image from "next/image";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { brandAssets } from "@/config/assets";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { siteConfig } from "@/config/site";

export function trustMetadata(title: string, description: string, path?: string): Metadata {
  return {
    title,
    description,
    alternates: path ? { canonical: `${siteConfig.url}${path}` } : undefined,
  };
}

export function TrustPage({
  title,
  intro,
  eyebrow = "About us",
  banner,
  artwork,
  children,
}: {
  title: string;
  intro: string;
  eyebrow?: string;
  artwork?: string;
  /** Optional brand artwork shown as a banner above the title (e.g. Milo). */
  banner?: { src: string; alt: string };
  children: React.ReactNode;
}) {
  return (
    <Container className="max-w-6xl py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: title }]} />
      {banner && (
        // eslint-disable-next-line @next/next/no-img-element -- local brand asset
        <img
          src={banner.src}
          alt={banner.alt}
          className="mt-6 aspect-[21/9] w-full rounded-[var(--radius-card)] border border-border object-cover shadow-[var(--shadow-card)]"
        />
      )}
      <header className={banner ? "mt-8" : "mt-6"}>
        <div className="mb-3 flex items-center gap-2">
          {!banner && !artwork && <Image src={brandAssets.pawMark} alt="" width={26} height={26} />}
          <Badge variant="soft">{eyebrow}</Badge>
        </div>
        <Heading level={1}>{title}</Heading>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{intro}</p>
        {artwork && <EditorialBanner src={artwork} />}
      </header>
      <div className="prose-mp mt-10 space-y-8 text-[15px] leading-relaxed text-charcoal/90 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-charcoal [&_h2]:mt-10 [&_h2]:mb-3 [&_h3]:font-heading [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-charcoal [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:text-muted-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ul]:text-muted-foreground [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2">
        {children}
      </div>
      <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
        Questions about this page?{" "}
        <a href="/contact" className="font-semibold text-primary underline underline-offset-2">
          Contact the {siteConfig.name} team
        </a>
        .
      </p>
    </Container>
  );
}
