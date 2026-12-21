import type { Metadata } from "next";

import { Clause, LegalPage } from "@/components/legal-page";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Syarat dan ketentuan" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Syarat & ketentuan"
      intro={`Aturan memakai situs ${SITE_NAME}, situs internal komunitas Bani Ismail FC untuk liga, futsal, dan mini soccer.`}
      updated="22 Desember 2026"
      other={{ href: "/privasi", label: "kebijakan privasi" }}
    >
      <Clause id="pasal-situs" title="1. Tentang situs ini">
        <p>
          Situs ini dikelola panitia Bani Ismail FC untuk membagikan jadwal,
          hasil, klasemen, statistik pemain, dan catatan uang patungan. Semua
          orang boleh melihat halaman umumnya tanpa akun.
        </p>
      </Clause>

      <Clause id="pasal-akun" title="2. Akun pemain">
        <ul>
          <li>Satu orang satu akun, memakai nama yang dikenal di grup.</li>
          <li>
            Jaga kata sandimu sendiri. Kegiatan dari akunmu dianggap dilakukan
            olehmu.
          </li>
          <li>
            Akun hanya boleh memilih nama pemain yang memang dirinya. Hubungi
            admin bila ada akun lain yang memakai namamu.
          </li>
          <li>Admin boleh menghapus akun yang disalahgunakan.</li>
        </ul>
      </Clause>

      <Clause id="pasal-series" title="3. Daftar ikut series dan HTM">
        <ul>
          <li>
            Dengan menekan ikut series, namamu masuk daftar tunggu dan tagihan
            HTM series itu di halaman Patungan.
          </li>
          <li>
            Admin yang membagi tim. Masuk daftar belum berarti pasti main.
          </li>
          <li>
            Tarik nama paling lambat Sabtu 07.00 WIB sebelum hari main. Lewat
            dari itu, HTM tetap wajib dibayar walau tidak datang.
          </li>
          <li>
            Pendaftar yang ditolak admin keluar dari tagihan, kecuali sudah
            membayar.
          </li>
        </ul>
      </Clause>

      <Clause id="pasal-bayar" title="4. Pembayaran patungan">
        <p>
          Pembayaran dilakukan di luar situs, lewat transfer atau tunai sesuai
          info series. Situs ini tidak menerima uang. Status lunas hanya bisa
          diubah oleh admin setelah pembayaran diterima, jadi kirim bukti
          transfer ke kontak yang tertera di info series.
        </p>
      </Clause>

      <Clause id="pasal-data" title="5. Jadwal, skor, dan statistik">
        <p>
          Jadwal bisa berubah sewaktu-waktu sesuai kesepakatan panitia. Skor,
          pencetak gol, assist, dan clean sheet dicatat oleh admin. Bila ada
          yang keliru, sampaikan ke admin untuk dikoreksi.
        </p>
      </Clause>

      <Clause id="pasal-adab" title="6. Adab">
        <ul>
          <li>Niatkan olahraga untuk sehat dan kuat beribadah.</li>
          <li>Menutup aurat dan menjaga kebersihan lapangan.</li>
          <li>Salam, senyum, sapa. Tidak merokok.</li>
          <li>
            Tidak memakai situs untuk mengolok, menipu, atau mengganggu orang
            lain.
          </li>
        </ul>
      </Clause>

      <Clause id="pasal-ubah" title="7. Perubahan aturan">
        <p>
          Panitia bisa mengubah aturan ini. Tanggal berlaku di atas ikut
          diperbarui, dan perubahan penting diumumkan di grup.
        </p>
      </Clause>
    </LegalPage>
  );
}
