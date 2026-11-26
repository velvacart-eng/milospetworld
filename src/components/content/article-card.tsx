import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Clock } from "lucide-react";

export type ArticleCardData = {
  slug: string;
  title: string;
  excerpt?: string;
  category?: string;
  publishedAt?: string;
  readMinutes?: number;
  basePath?: "/guides" | "/journal";
};

export function ArticleCard({ article }: { article: ArticleCardData }) {
  const basePath = article.basePath ?? "/guides";
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardContent className="flex h-full flex-col gap-3 p-5">
        <div className="flex items-center gap-2">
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
