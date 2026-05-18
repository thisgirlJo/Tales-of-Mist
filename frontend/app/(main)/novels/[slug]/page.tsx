import type { Metadata } from "next";

import { API_URL, SITE_URL } from "@/lib/constants";
import type { Novel } from "@/types/novel";
import { NovelDetailClient } from "./NovelDetailClient";

interface RouteProps {
  params: Promise<{ slug: string }>;
}

async function fetchNovel(slug: string): Promise<Novel | null> {
  try {
    const res = await fetch(`${API_URL}/novels/${slug}/`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    return (await res.json()) as Novel;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const novel = await fetchNovel(slug);
  if (!novel) {
    return { title: "Novel not found" };
  }
  const description = novel.description.slice(0, 160) || `Read ${novel.title} on Tales of Mist.`;
  const url = `${SITE_URL}/novels/${slug}`;

  return {
    title: `${novel.title} — Tales of Mist`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: novel.title,
      description,
      url,
      type: "book",
      images: novel.cover_url ? [{ url: novel.cover_url }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: novel.title,
      description,
      images: novel.cover_url ? [novel.cover_url] : undefined,
    },
  };
}

export default async function Page({ params }: RouteProps) {
  const { slug } = await params;
  return <NovelDetailClient slug={slug} />;
}
