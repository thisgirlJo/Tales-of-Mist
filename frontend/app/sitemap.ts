import type { MetadataRoute } from "next";

import { API_URL, SITE_URL } from "@/lib/constants";
import type { Novel, PaginatedResponse } from "@/types/novel";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/rankings`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/search`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/pricing`, changeFrequency: "weekly", priority: 0.6 },
  ];

  let novelEntries: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/novels/?page_size=200&ordering=-updated_at`, {
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const data = (await res.json()) as PaginatedResponse<Novel>;
      novelEntries = data.results.map((n) => ({
        url: `${SITE_URL}/novels/${n.slug}`,
        lastModified: new Date(n.updated_at),
        changeFrequency: "daily" as const,
        priority: 0.7,
      }));
    }
  } catch {
    /* sitemap is best-effort; fail silently */
  }

  return [...staticEntries, ...novelEntries];
}
