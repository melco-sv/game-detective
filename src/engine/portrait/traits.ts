/**
 * Ciri potret ilustrasi pelaku di Animasi Penangkapan. Dihitung saat build
 * (scripts/build-content.ts) dari nama + jenis kelamin & umur di tabel
 * penduduk, lalu dikirim di manifest; klien hanya menggambar. Proyek ini
 * tidak memakai foto orang sungguhan: semua potret berupa ilustrasi SVG.
 */

export type Gender = "L" | "P";

export const MALE_HAIR = ["cepak", "belah-samping", "jabrik", "ikal", "klimis", "gondrong", "botak-tepi"] as const;
export const FEMALE_HAIR = ["panjang", "bob", "kuncir", "sanggul", "hijab", "ikal-panjang"] as const;
export type HairStyle = (typeof MALE_HAIR)[number] | (typeof FEMALE_HAIR)[number];

export const FACIAL_HAIR = ["tanpa", "kumis", "brewok-tipis", "kumis-jenggot"] as const;
export type FacialHair = (typeof FACIAL_HAIR)[number];

export const GLASSES = ["tanpa", "kotak", "bulat"] as const;
export type Glasses = (typeof GLASSES)[number];

export const SKIN_TONES = ["#f1c9a5", "#e3b08a", "#d29b6f", "#bd8257", "#a36b45", "#8a5636"] as const;
export const HAIR_COLORS = ["#16110e", "#24180f", "#33241a", "#463224"] as const;
export const SHIRT_COLORS = ["#2f4a6b", "#7a2f3c", "#3d5c3a", "#5a4a7a", "#8a6230", "#3a3f47", "#2f6b6b"] as const;
export const HIJAB_COLORS = ["#6b2f4a", "#2f4a6b", "#4f5b3a", "#7a5a3a", "#3a3a4f"] as const;

export interface PortraitTraits {
  gender: Gender;
  age: number;
  skin: string;
  hair: HairStyle;
  hairColor: string;
  /** 0 = rambut gelap, 1 = sebagian beruban, 2 = hampir seluruhnya beruban. */
  gray: 0 | 1 | 2;
  facialHair: FacialHair;
  glasses: Glasses;
  shirt: string;
  hijabColor: string;
  earrings: boolean;
  /** Variasi bentuk wajah: lebar & tinggi elips kepala. */
  faceWidth: number;
  faceHeight: number;
  browWeight: number;
}

/** FNV-1a 32-bit. */
function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** PRNG mulberry32: urutan angka acak yang sama untuk seed yang sama. */
function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)] as T;
}

export function normalizePortraitName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
}

/**
 * Deterministik: nama + `attempt` yang sama selalu menghasilkan wajah yang
 * sama. `attempt` > 0 dipakai build untuk "mengocok ulang" bila wajah pelaku
 * terlalu mirip dengan pelaku bab lain.
 */
export function portraitTraits(name: string, gender: Gender, age: number, attempt = 0): PortraitTraits {
  const rand = seededRandom(hashString(`potret|${normalizePortraitName(name)}|${attempt}`));
  const male = gender === "L";
  // Botak tepi hanya untuk laki-laki paruh baya; selain itu gaya lain.
  const maleHair = age >= 40 ? MALE_HAIR : MALE_HAIR.filter((h) => h !== "botak-tepi");
  return {
    gender,
    age,
    skin: pick(rand, SKIN_TONES),
    hair: male ? pick(rand, maleHair) : pick(rand, FEMALE_HAIR),
    hairColor: pick(rand, HAIR_COLORS),
    gray: age >= 52 ? 2 : age >= 45 ? 1 : 0,
    facialHair: male ? pick(rand, FACIAL_HAIR) : "tanpa",
    glasses: rand() < 0.45 ? pick(rand, GLASSES.slice(1)) : "tanpa",
    shirt: pick(rand, SHIRT_COLORS),
    hijabColor: pick(rand, HIJAB_COLORS),
    earrings: !male && rand() < 0.6,
    faceWidth: 22 + Math.round(rand() * 3),
    faceHeight: 27 + Math.round(rand() * 3),
    browWeight: male ? 2.6 + rand() * 0.9 : 1.6 + rand() * 0.6,
  };
}

/** Ciri yang paling mudah dibedakan mata, per jenis kelamin. */
function visibleFeatures(t: PortraitTraits): string[] {
  const hair = t.hair === "hijab" ? `hijab-${t.hijabColor}` : t.hair;
  return t.gender === "L"
    ? [hair, t.facialHair, t.glasses, t.shirt]
    : [hair, t.glasses, t.shirt, String(t.earrings)];
}

/** Jumlah ciri terlihat yang berbeda; beda jenis kelamin selalu dianggap jauh. */
export function portraitDistance(a: PortraitTraits, b: PortraitTraits): number {
  if (a.gender !== b.gender) return Number.POSITIVE_INFINITY;
  const fa = visibleFeatures(a);
  const fb = visibleFeatures(b);
  return fa.filter((f, i) => f !== fb[i]).length;
}

/** Dua pelaku harus berbeda minimal di sekian ciri terlihat (rambut, kumis/jenggot, kacamata, baju, …). */
export const MIN_PORTRAIT_DISTANCE = 2;

/** Laki-laki berambut sebahu tanpa kumis atau jenggot mudah disangka perempuan. */
function looksAmbiguous(t: PortraitTraits): boolean {
  return t.gender === "L" && t.hair === "gondrong" && t.facialHair === "tanpa";
}

/**
 * Cari wajah untuk `name` yang cukup berbeda dari semua pelaku di `used`
 * (lintas bab), lalu tambahkan ke `used`. Pelaku yang lebih baru yang
 * "dikocok ulang", jadi wajah bab lama tidak berubah saat bab baru ditambah.
 */
export function assignUniquePortrait(
  name: string,
  gender: Gender,
  age: number,
  used: PortraitTraits[],
  maxAttempts = 500
): PortraitTraits {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const traits = portraitTraits(name, gender, age, attempt);
    if (looksAmbiguous(traits)) continue;
    if (used.every((u) => portraitDistance(u, traits) >= MIN_PORTRAIT_DISTANCE)) {
      used.push(traits);
      return traits;
    }
  }
  throw new Error(`Tidak menemukan potret yang cukup berbeda untuk '${name}' setelah ${maxAttempts} percobaan.`);
}
