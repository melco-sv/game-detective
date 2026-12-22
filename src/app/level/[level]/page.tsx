import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LEVELS } from "@/engine/content/season";
import { PapanKasus } from "@/features/papan-kasus/components/PapanKasus";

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
  return { title: level ? `Level ${level.label} · Detektif SQL` : "Detektif SQL" };
}

export default async function LevelPage({ params }: Props) {
  const { level: slug } = await params;
  const level = LEVELS.find((l) => l.slug === slug);
  if (!level) notFound();
  return <PapanKasus level={level} />;
}
