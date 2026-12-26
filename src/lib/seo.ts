import type { Metadata } from "next";

/**
 * Metadata mesin pencari untuk situs statis.
 *
 * Yang masuk indeks (dan sitemap): beranda, papan kasus, papan level yang
 * sudah punya bab, dan bab yang terbuka untuk pemain baru. Bab terkunci,
 * ruang investigasi, ringkasan, dan Buku Catatan diberi noindex: pengunjung
 * dari pencarian hanya akan mendapat layar "Berkas terkunci" atau halaman
 * kosong yang bergantung pada progres di browser pemain.
 */

/** Alamat produksi, tanpa garis miring di akhir. Ganti di sini bila pindah ke domain sendiri. */
export const SITE_URL = "https://game-detective.pages.dev";
export const SITE_NAME = "Detektif SQL";
/** Bukti kepemilikan untuk Google Search Console (bukan rahasia). Bila dihapus, verifikasinya ikut gugur. */
export const GOOGLE_SITE_VERIFICATION = "DSDaZDGmor9Vs6VZJst1cqfR1p5FQce-FnMlLvC13do";
export const SITE_TITLE = "Detektif SQL: Game Detektif untuk Belajar SQL, Gratis";
export const SITE_DESCRIPTION =
  "Game SQL gratis berbahasa Indonesia. Jadi detektif data: baca berkas kasus, tulis query SQL sungguhan, dan tangkap pelakunya. Tanpa instal, tanpa akun.";

/** Sumbernya design/og/opengraph.html. */
const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "Detektif SQL, game detektif untuk belajar SQL. Berkas kasus di samping editor query.",
};

export const absoluteUrl = (path: string) => (path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`);

export interface PageSeo {
  /** Tanpa nama situs: template di layout akar menambahkannya. */
  title?: string;
  description: string;
  /** Alamat kanonis, mis. "/level/mudah". */
  path: string;
  index?: boolean;
}

export function pageMetadata({ title, description, path, index = true }: PageSeo): Metadata {
  const shareTitle = title ? `${title} · ${SITE_NAME}` : SITE_TITLE;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    // `openGraph` halaman menggantikan milik layout seluruhnya, jadi gambar dan nama situs diulang.
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: SITE_NAME,
      title: shareTitle,
      description,
      url: path,
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: [OG_IMAGE] },
    robots: { index, follow: true },
  };
}

/** Rapatkan spasi dan potong di batas kata supaya deskripsi tidak terpenggal di hasil pencarian. */
export function clipDescription(text: string, max = 160): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s.,;:]+$/, "")}…`;
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: readonly Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export function gameJsonLd() {
  const url = absoluteUrl("/");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}#situs`,
        url,
        name: SITE_NAME,
        alternateName: ["Game Detektif SQL", "SQL Detective Game Indonesia"],
        inLanguage: "id-ID",
      },
      {
        "@type": ["VideoGame", "WebApplication"],
        "@id": `${url}#game`,
        url,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        image: absoluteUrl(OG_IMAGE.url),
        inLanguage: "id-ID",
        genre: ["Detektif", "Edukasi", "Puzzle"],
        applicationCategory: "GameApplication",
        operatingSystem: "Browser desktop",
        gamePlatform: "Browser web",
        playMode: "https://schema.org/SinglePlayer",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
      },
    ],
  };
}
