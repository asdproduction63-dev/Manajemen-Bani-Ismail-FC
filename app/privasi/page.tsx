import type { Metadata } from "next";

import { Clause, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Kebijakan privasi" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Kebijakan privasi"
      intro="Data apa yang disimpan situs ini, siapa yang bisa melihatnya, dan cara menghapusnya."
      updated="22 Desember 2026"
      other={{ href: "/syarat", label: "syarat dan ketentuan" }}
    >
      <Clause id="privasi-simpan" title="1. Data yang disimpan">
        <ul>
          <li>
            Akun: nama, nama pengguna, dan kata sandi. Kata sandi disimpan
            teracak, sehingga admin pun tidak bisa membacanya.
          </li>
          <li>
            Pemain: nama, tim, nomor punggung, susunan series, gol, assist, dan
            clean sheet.
          </li>
          <li>Daftar ikut series dan status bayar patungan.</li>
          <li>
            Titik rumah, hanya bila kamu mengisinya sendiri untuk menghitung
            jarak ke lapangan.
          </li>
          <li>
            Data masuk: sesi login beserta alamat IP dan jenis browser, serta
            catatan percobaan masuk untuk mencegah tebak kata sandi.
          </li>
        </ul>
        <p>Situs ini tidak meminta email, nomor HP, atau data bank pemain.</p>
      </Clause>

      <Clause id="privasi-lihat" title="2. Siapa yang bisa melihat">
        <ul>
          <li>
            Semua orang: nama pemain, tim, susunan series, statistik, dan status
            lunas atau belum di halaman Patungan.
          </li>
          <li>
            Admin: daftar akun dan daftar tunggu. Data masuk hanya dipakai
            sistem untuk keamanan.
          </li>
          <li>
            Hanya kamu: titik rumahmu. Admin dan pengunjung lain tidak melihat
            titik itu.
          </li>
        </ul>
      </Clause>

      <Clause id="privasi-pihak" title="3. Layanan pihak lain">
        <ul>
          <li>
            Situs dan databasenya berjalan di penyedia hosting dan database
            awan.
          </li>
          <li>
            Peta lapangan dimuat dari Google Maps. Titik rumahmu baru dikirim ke
            Google Maps bila kamu membuka tombol rute.
          </li>
          <li>
            Tombol WhatsApp membuka aplikasi WhatsApp. Situs tidak membaca
            percakapanmu.
          </li>
        </ul>
        <p>Situs ini tidak memasang iklan atau pelacak analitik.</p>
      </Clause>

      <Clause id="privasi-perangkat" title="4. Yang disimpan di perangkatmu">
        <p>
          Cookie sesi supaya kamu tetap masuk, dan catatan kecil di browser
          seperti ajakan pasang aplikasi atau poster yang sudah ditutup.
          Menghapus data browser akan menghapusnya.
        </p>
      </Clause>

      <Clause id="privasi-hapus" title="5. Mengubah dan menghapus data">
        <ul>
          <li>Titik rumah bisa kamu hapus sendiri di halaman Pemain.</li>
          <li>
            Untuk menghapus akun atau mengoreksi nama dan statistik, hubungi
            admin lewat grup.
          </li>
          <li>
            Catatan gol dan pembayaran yang sudah lunas tetap disimpan supaya
            klasemen dan catatan uang tetap benar.
          </li>
        </ul>
      </Clause>
    </LegalPage>
  );
}
