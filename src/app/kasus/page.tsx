import { PapanKasus } from "@/features/papan-kasus/components/PapanKasus";
import { STORY_COPY } from "@/features/papan-kasus/level-copy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: STORY_COPY.title, description: STORY_COPY.intro, path: "/kasus" });

// Pilih Chapter: pemilih level dan cerita utama (Season 1, 2, …).
export default function PapanKasusPage() {
  return <PapanKasus />;
}
