import type { MetadataRoute } from "next";

import { getAreas, getCategories, getDeals, getTopStores } from "@/lib/db/queries";
import { SITE_URL } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [deals, categories, areas, stores] = await Promise.all([
    getDeals({ sort: "new", perPage: 500 }),
    getCategories(),
    getAreas(),
    getTopStores(200),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/new`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/popular`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/categories`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/areas`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/stores`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.3 },
  ];

  return [
    ...staticRoutes,
    ...deals.map((deal) => ({
      url: `${SITE_URL}/deals/${deal.slug}`,
      lastModified: deal.createdAt,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...categories.map((category) => ({
      url: `${SITE_URL}/category/${category.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.5,
    })),
    ...areas.map((area) => ({
      url: `${SITE_URL}/area/${area.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.5,
    })),
    ...stores.map((store) => ({
      url: `${SITE_URL}/store/${store.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.4,
    })),
  ];
}
