import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/site";

/** Membuat situs bisa dipasang di layar utama HP seperti aplikasi. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Bani Ismail FC",
    description: "Klasemen, jadwal, dan hasil pertandingan liga internal.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#021347",
    icons: [
      { src: "/ikon/ikon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon/ikon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/ikon/ikon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    // Tekan lama ikon aplikasi untuk langsung membuka halaman ini.
    shortcuts: [
      { name: "Hasil pertandingan", short_name: "Hasil", url: "/hasil" },
      { name: "Klasemen", url: "/klasemen" },
      { name: "Jadwal", url: "/jadwal" },
    ],
  };
}
