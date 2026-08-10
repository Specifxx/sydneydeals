import { getDeals } from "@/lib/db/queries";
import { formatPrice, SITE_URL } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const deals = await getDeals({ sort: "new", perPage: 50, activeOnly: true });

  const items = deals
    .map((deal) => {
      const price = formatPrice(deal.priceCents);
      const summary = [
        price ? `${price}${deal.originalPriceCents ? ` (was ${formatPrice(deal.originalPriceCents)})` : ""}` : null,
        deal.store?.name,
        deal.area ? `in ${deal.area.name}` : null,
        deal.description?.slice(0, 400),
      ]
        .filter(Boolean)
        .join(" · ");

      return `    <item>
      <title>${escapeXml(deal.title)}</title>
      <link>${SITE_URL}/deals/${deal.slug}</link>
      <guid isPermaLink="true">${SITE_URL}/deals/${deal.slug}</guid>
      <pubDate>${deal.createdAt.toUTCString()}</pubDate>
      <description>${escapeXml(summary)}</description>
      ${deal.category ? `<category>${escapeXml(deal.category.name)}</category>` : ""}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>SydneyDeals — newest deals</title>
    <link>${SITE_URL}</link>
    <description>Community-driven bargains, discounts and freebies for Sydney.</description>
    <language>en-AU</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
