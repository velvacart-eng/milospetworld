import { listStoreProducts } from "@/lib/store/catalogue";

export const revalidate = 3600;

const BASE = "https://shop.milospetworld.com";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Google Merchant Center product feed (RSS 2.0 + g: namespace).
 * One <item> per in-stock variant; links match the declared canonical
 * /product/{slug} form. Submit this URL in Merchant Center → Feeds.
 */
export async function GET() {
  const products = await listStoreProducts({ limit: 500 });

  const items = products.flatMap((p) =>
    p.variants
      .filter((v) => v.price_cents > 0)
      .map((v) => {
        const inStock = (v.stock ?? 1) > 0;
        const title =
          `${p.name}${v.label ? ` — ${v.label}` : ""}`.slice(0, 150);
        const desc = (p.description ?? p.name).replace(/\s+/g, " ").slice(0, 5000);
        const price = (v.price_cents / 100).toFixed(2);
        return `    <item>
      <g:id>${esc(v.id)}</g:id>
      <g:item_group_id>${esc(p.id)}</g:item_group_id>
      <title>${esc(title)}</title>
      <description>${esc(desc)}</description>
      <link>${BASE}/product/${esc(p.slug)}</link>
      ${(p.images ?? [])
        .slice(0, 10)
        .map((img, i) =>
          i === 0
            ? `<g:image_link>${esc(img)}</g:image_link>`
            : `<g:additional_image_link>${esc(img)}</g:additional_image_link>`,
        )
        .join("\n      ")}
      <g:price>${price} USD</g:price>
      <g:availability>${inStock ? "in stock" : "out of stock"}</g:availability>
      <g:condition>new</g:condition>
      <g:brand>${esc("Milo's Pet World")}</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>Animals &amp; Pet Supplies &gt; Pet Supplies</g:google_product_category>
      <g:product_type>${esc(p.category_slug)}</g:product_type>
      <g:shipping>
        <g:country>US</g:country>
        <g:service>Standard</g:service>
        <g:price>5.99 USD</g:price>
      </g:shipping>
    </item>`;
      }),
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Milo&apos;s Pet World Store</title>
    <link>${BASE}</link>
    <description>Research-backed dog products curated by Milo&apos;s Pet World editors.</description>
${items.join("\n")}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
