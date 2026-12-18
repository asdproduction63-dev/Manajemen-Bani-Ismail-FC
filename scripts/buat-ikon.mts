// Membuat logo, ikon aplikasi, dan gambar pratinjau tautan dari file logo
// kiriman pengelola. Jalankan ulang bila logonya diganti:
//   node scripts/buat-ikon.mts
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const SOURCE = "logo bani ismail/WhatsApp Image 2026-12-18 at 13.41.16.jpeg";
// Lingkaran logo di file sumber, diukur dari tepi garis biru terluar.
const CIRCLE = { cx: 454, cy: 634, r: 333 };
const NAVY = "#021347";

/** Logo bulat dengan latar transparan, ukuran `size` persegi. */
async function roundLogo(size: number) {
  const side = CIRCLE.r * 2;
  const mask = Buffer.from(
    `<svg width="${side}" height="${side}"><circle cx="${CIRCLE.r}" cy="${CIRCLE.r}" r="${CIRCLE.r}" fill="#fff"/></svg>`,
  );
  // sharp menempel topeng setelah mengubah ukuran, jadi dipotong dulu baru diperkecil.
  const cut = await sharp(SOURCE)
    .extract({
      left: CIRCLE.cx - CIRCLE.r,
      top: CIRCLE.cy - CIRCLE.r,
      width: side,
      height: side,
    })
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  return sharp(cut).resize(size, size).png().toBuffer();
}

/** Logo di tengah kanvas berlatar warna penuh, untuk ikon yang tidak boleh transparan. */
async function onCanvas(
  width: number,
  height: number,
  logoSize: number,
  background: string,
) {
  return sharp({
    create: { width, height, channels: 4, background },
  })
    .composite([{ input: await roundLogo(logoSize), gravity: "centre" }])
    .png()
    .toBuffer();
}

await mkdir("public/ikon", { recursive: true });

const outputs: [string, Promise<Buffer>][] = [
  // Logo di kepala dan kaki situs.
  ["public/logo.png", roundLogo(256)],
  // Favicon dan ikon tab.
  ["app/icon.png", roundLogo(96)],
  // iOS memberi latar hitam pada ikon transparan, jadi diberi latar putih.
  ["app/apple-icon.png", onCanvas(180, 180, 156, "#ffffff")],
  // Ikon aplikasi saat dipasang di HP.
  ["public/ikon/ikon-192.png", roundLogo(192)],
  ["public/ikon/ikon-512.png", roundLogo(512)],
  // Android memotong ikon "maskable" sesuka bentuknya; logo dijaga di zona aman 80%.
  ["public/ikon/ikon-maskable-512.png", onCanvas(512, 512, 380, NAVY)],
  // Gambar yang muncul saat tautan dibagikan di WhatsApp dan media sosial.
  ["app/opengraph-image.png", onCanvas(1200, 630, 460, NAVY)],
];

for (const [path, image] of outputs) {
  await sharp(await image).toFile(path);
  console.log(`dibuat: ${path}`);
}
