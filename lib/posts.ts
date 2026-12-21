/**
 * Postingan panitia (poster) yang tampil di beranda. Gambarnya disimpan di
 * public/postingan. Postingan pertama adalah yang terbaru dan muncul sebagai
 * popup sekali per perangkat.
 */
export type Post = {
  id: string;
  title: string;
  /** Tanggal terbit, YYYY-MM-DD. */
  date: string;
  src: string;
  width: number;
  height: number;
  /** Isi poster dalam teks, untuk pembaca layar dan yang sulit membaca gambar. */
  lines: string[];
};

export const POSTS: Post[] = [
  {
    id: "jadwal-nov-2026-jan-2027",
    title: "Jadwal BI FC November 2026 sampai Januari 2027",
    date: "2026-12-21",
    src: "/postingan/jadwal-bi-fc-nov-2026-jan-2027.jpg",
    width: 1200,
    height: 1599,
    lines: [
      "29 November 2026: Mini soccer vs Abu Dzar di Namuja, 3 tim BI lawan 3 tim AD. Selesai.",
      "6 Desember 2026: Fun futsal di AM Futsal. Selesai.",
      "13 Desember 2026: Liga Futsal BI S4 2026 Series 7 (final) di AM Futsal. Selesai.",
      "20 Desember 2026: Liga Mini Soccer BI S2 2026 Series 3 di Namuja. Selesai.",
      "27 Desember 2026: Liga Mini Soccer BI S2 2026 Series 4 di Namuja. Segera.",
      "3 Januari 2027: Liga Mini Soccer BI S2 2026 Series 5 (final) di Namuja.",
      "10 Januari 2027: Fun futsal di AM Futsal.",
      "17 Januari 2027: Fun football, lapangan dan lawan masih dicari.",
      "Sampai libur Ramadhan 1448 H (sekitar awal Februari 2027) hanya ada fun futsal.",
      "Jadwal bisa berubah sesuai kesepakatan panitia.",
    ],
  },
];
