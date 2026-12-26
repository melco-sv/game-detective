import type { Level } from "@/engine/content/season";

/** Judul pencarian dan kalimat pembuka tiap papan level. */
export const LEVEL_COPY: Record<Level["slug"], { title: string; intro: string }> = {
  mudah: {
    title: "Latihan SQL untuk Pemula (Level Mudah)",
    intro:
      "Latihan SQL untuk pemula dalam bentuk kasus detektif. Mulai dari SELECT, WHERE, ORDER BY, dan COUNT, sampai JOIN pertamamu.",
  },
  sedang: {
    title: "Latihan SQL JOIN dan GROUP BY (Level Sedang)",
    intro:
      "Latihan SQL menengah dalam bentuk kasus detektif. Gabungkan tabel dengan JOIN, rangkum dengan GROUP BY dan HAVING, lalu pakai subquery untuk mencari pelakunya.",
  },
  sulit: {
    title: "Latihan SQL Tingkat Lanjut (Level Sulit)",
    intro: "Latihan SQL tingkat lanjut dalam bentuk kasus detektif: CTE, window function, dan query rekursif.",
  },
};

export const STORY_COPY = {
  title: "Papan Kasus: Latihan SQL Lewat Kasus Detektif",
  intro:
    "Cerita utama Detektif SQL di Kota Wiralaga. Kasusnya berurutan, dari SELECT sederhana sampai CTE dan window function.",
};
