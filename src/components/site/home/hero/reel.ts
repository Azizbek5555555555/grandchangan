/**
 * Hero video (9:16, Instagram Reels formati) — public/video/hero/ dagi fayllar.
 *
 * Asl fayl (4K HEVC, 60 fps, ~107 MB) veb uchun qayta kodlangan: 720×1280, 30 fps, yengil shovqin tozalash,
 * ovoz −16 LUFS ga tenglashtirilgan (AV1 — Opus, H.264 — AAC), metadata (GPS va h.k.) olib tashlangan, `+faststart`.
 * - `av1`  — yangi brauzerlar (Chrome, Edge, Firefox, Android) — eng yengil
 * - `h264` — qolganlari (iPhone/Safari)
 * - `ambient` — 144×256, xiralashtirilgan, ovozsiz: hero foni uchun (kattalashtirilganda yumshoq nur bo'ladi)
 * - `poster` — birinchi kadr (video yuklanguncha), `ambientPoster` — fonning birinchi kadri
 *
 * Videoni almashtirish: yangi fayllarni boshqa versiya nomi bilan (`-v2`) qo'yib, shu yerdagi yo'llarni
 * yangilang — /video/* bir yil keshlanadi (next.config.ts), eski nom bilan almashtirilsa brauzerlar eskisini ko'rsatadi.
 */
export const HERO_REEL = {
  av1: "/video/hero/reel-v1-av1.mp4",
  h264: "/video/hero/reel-v1.mp4",
  poster: "/video/hero/reel-v1-poster.webp",
  ambient: "/video/hero/reel-v1-ambient.mp4",
  ambientPoster: "/video/hero/reel-v1-ambient.webp",
  w: 720,
  h: 1280,
} as const;
