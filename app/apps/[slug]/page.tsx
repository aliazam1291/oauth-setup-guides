import { notFound } from "next/navigation";
import type { Metadata } from "next";
import GuideView from "@/components/GuideView";
import { bySlug, library } from "@/lib/guides";

export function generateStaticParams() {
  return library.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = bySlug((await params).slug);
  return g ? { title: `${g.name} OAuth app setup guide`, description: g.verdict.headline } : {};
}

export default async function AppGuide({ params }: { params: Promise<{ slug: string }> }) {
  const g = bySlug((await params).slug);
  if (!g) notFound();
  return <GuideView guide={g} method={g.method} />;
}
