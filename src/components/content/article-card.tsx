import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Clock } from "lucide-react";

/**
 * Article card foundation (SPEC-02 §16). Supports real metadata only —
 * author, dates and category render only when genuine data exists.
 */
export type ArticleCardData = {
  slug: string;
  title: string;
  excerpt?: string;
  category?: string;
  author?: string;
  publishedAt?: string;
  lastReviewedAt?: string;
  readMinutes?: number;
  imageUrl?: string | null;
  basePath?: "/guides" | "/journal";
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function ArticleCard({ article }: { article: ArticleCardData }) {
  const basePath = article.basePath ?? "/guides";
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      {article.imageUrl && (
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-soft-green">
          <Image
            src={article.imageUrl}
            alt={article.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        </div>
      )}
      <CardContent className="flex h-full flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          {article.category && <Badge variant="soft">{article.category}</Badge>}
          {article.readMinutes && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="size-3.5" /> {article.readMinutes} min read
            </span>
          )}
        </div>
        <h3 className="text-lg font-bold leading-snug">
          <Link href={`${basePath}/${article.slug}`} className="hover:text-primary">
            {article.title}
          </Link>
        </h3>
        {article.excerpt && (
          <p className="flex-1 text-sm text-muted-foreground">{article.excerpt}</p>
        )}
        {(article.author || article.publishedAt || article.lastReviewedAt) && (
          <p className="text-xs text-muted-foreground">
            {article.author && <span>By {article.author}</span>}
            {article.author && article.publishedAt && <span> · </span>}
            {article.publishedAt && <span>Published {formatDate(article.publishedAt)}</span>}
            {article.lastReviewedAt && (
              <span> · Reviewed {formatDate(article.lastReviewedAt)}</span>
            )}
          </p>
        )}
        <Link
          href={`${basePath}/${article.slug}`}
          className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          Read article <ArrowRight className="size-4" />
        </Link>
      </CardContent>
    </Card>
  );
}
