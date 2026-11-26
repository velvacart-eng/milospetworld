import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { dogCategories } from "@/config/site";
import { ClipboardCheck } from "lucide-react";

export function generateStaticParams() {
  return dogCategories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = dogCategories.find((c) => c.slug === category);
  if (!cat) return {};
  return { title: `${cat.name} for Dogs`, description: cat.description };
}

export default async function DogCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const cat = dogCategories.find((c) => c.slug === category);
  if (!cat) notFound();

  return (
    <>
      <Container className="py-10">
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Dogs", href: "/dogs" },
            { label: cat.name },
          ]}
        />
        <header className="mt-6 max-w-2xl">
          <Badge variant="soft" className="mb-3">
            Dog category
          </Badge>
          <Heading level={1}>{cat.name}</Heading>
          <p className="mt-4 text-lg text-muted-foreground">{cat.description}</p>
        </header>
      </Container>

      <Section>
        <Container>
          <EmptyState
            icon={ClipboardCheck}
            title={`We're researching ${cat.name.toLowerCase()} products`}
            description="Our team is currently evaluating products in this category. Assessments, comparisons and buying guides will publish here once they pass human editorial review — no rushed recommendations."
            actionHref="/how-we-research"
            actionLabel="Read our research process"
          />
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Looking for something else?{" "}
            <Link href="/dogs" className="font-semibold text-primary hover:underline">
              Browse all dog categories
            </Link>
          </p>
        </Container>
      </Section>
    </>
  );
}
