import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { LEVELS, levelOf } from "@/engine/content/season";
import { PapanKasus } from "@/features/papan-kasus/components/PapanKasus";
import { loadChapters } from "@/features/papan-kasus/katalog";
import { LEVEL_COPY } from "@/features/papan-kasus/level-copy";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

// Papan satu jalur level: /level/mudah, /level/sedang, /level/sulit.

interface Props {
  params: Promise<{ level: string }>;
}

export function generateStaticParams() {
  return LEVELS.map((l) => ({ level: l.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { level: slug } = await params;
  const level = LEVELS.find((l) => l.slug === slug);
  if (!level) return {};
  const copy = LEVEL_COPY[level.slug];
  return pageMetadata({
    title: copy.title,
    description: copy.intro,
    path: `/level/${level.slug}`,
    // Level yang belum punya bab hanya berisi "sedang disiapkan".
    index: loadChapters().some((c) => levelOf(c)?.slug === level.slug),
  });
}

export default async function LevelPage({ params }: Props) {
  const { level: slug } = await params;
  const level = LEVELS.find((l) => l.slug === slug);
  if (!level) notFound();
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: `Level ${level.label}`, path: `/level/${level.slug}` },
        ])}
      />
      <PapanKasus level={level} />
    </>
  );
}
