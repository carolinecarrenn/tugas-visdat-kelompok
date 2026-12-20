# LEMBAR DEKLARASI PENGGUNAAN AI GENERATIF

> **Metode lampiran screenshot AI (sesuai Bagian 7 PDF Final Project):** Seluruh screenshot percakapan/prompt AI dikumpulkan terpisah dalam satu berkas PDF bernama **`Screenshot_AI_2311102031.pdf`** (opsi b) agar laporan utama tetap ringkas dalam batas **4–6 halaman**.

---

## Pernyataan Integritas Akademik

> "Kami, anggota kelompok yang tercantum di bawah ini, menyatakan bahwa kami menggunakan alat AI generatif dalam pengerjaan tugas Final Project CAK4XBB3 Visualisasi Data ini. Seluruh data yang digunakan bersumber asli dari Badan Pusat Statistik (BPS), dan seluruh interpretasi, insight, serta kesimpulan yang disampaikan merupakan hasil verifikasi dan pemahaman kami sendiri."

| No | Nama Lengkap | NIM |
|---|---|---|
| 1 | Imelda Fajar Awalina Crisyanti | 2311102004 |
| 2 | Bayu Kuncoro Adi | 2311102031 |
| 3 | Muhammad Aulia Muzzaki Nugraha | 2311102051 |
| 4 | Caroline Carren Aurelia Riyanto | 2311102174 |

---

## Tabel Rincian Penggunaan Tools AI

| No | Nama Tools AI | Bagian yang Dibantu | Bentuk Bantuan / Tujuan Prompt | Tingkat Ketergantungan |
|---|---|---|---|---|
| 1 | Claude | Perencanaan proyek & review desain UI | Menyusun `PROJECT_PLAN.md` awal dan memberi masukan evaluasi visual (scrollspy, palet warna scatter, penanganan outlier Banten, tipografi) | Sedang |
| 2 | Antigravity (Google) | Akuisisi data BPS (`fetch-bps.mjs`), implementasi kode dashboard (`index.html`, `style.css`, `app.js`), debugging, dan draf dokumentasi | Pembaruan rencana ke topik BPS 2018–2025, pembuatan script pengambil data resmi BPS, implementasi 4 chart Chart.js + interaktivitas + animasi + tabel interaktif + dark mode, serta penyusunan draf README, laporan, & outline slide | Tinggi |
| 3 | Claude | Perbaikan dashboard dan dokumen | Membantu memperbaiki bagian yang masih kurang pas: kritik penanganan data (Universitas Terbuka, pemekaran Papua, anomali dosen 2024), animasi pembuka (fade-in, entrance chart, count-up), data nasional lengkap sebagai tampilan awal, serta penyusunan laporan, slide, dan deklarasi | Sedang |
| 4 | ChatGPT | Pengembangan antarmuka dan visualisasi | Evaluasi desain, implementasi ulang tata letak (gaya editorial ala Our World in Data), pengembangan animasi D3.js (peringkat bergerak dan kolom provinsi), perbaikan transisi navigasi, pengujian responsivitas, dan evaluasi kesesuaian requirement | Tinggi |

---

## Log Prompt Penting (Acuan Pengambilan Screenshot)

Pastikan setiap screenshot yang dilampirkan menampilkan **nama platform AI**, **teks prompt pengguna**, dan **ringkasan respons AI**:

1. **Prompt 1 — Inisiasi & Protokol Konfirmasi:**
   - *Prompt:* `eksekusi project plan diatas` (mengacu ke `PROJECT_PLAN.md`).
   - *Hasil:* AI membaca seluruh ketentuan tugas dan mengajukan protokol konfirmasi sebelum membuat file.
2. **Prompt 2 — Pemilihan Topik & Sumber Data BPS:**
   - *Prompt:* `saya ingin pake data akses pendidikan tinggi di indonesia yang ada pada file data.md`.
   - *Hasil:* AI memeriksa ketersediaan tabel resmi BPS (`bps.go.id`), menemukan rentang data 2018–2025 (34–38 provinsi, 9 variabel), serta mengidentifikasi kendala CORS dan merancang solusi script Node.js.
3. **Prompt 3 — Konfirmasi Repo, Warna, & Eksekusi Dashboard:**
   - *Prompt:* Konfirmasi username GitHub (`baykncr`), penyesuaian nama repo, permintaan saran tema warna, dan persetujuan pembaruan `PROJECT_PLAN.md`.
   - *Hasil:* AI memperbarui `PROJECT_PLAN.md`, membuat & menjalankan `scripts/fetch-bps.mjs` (292 baris data nyata BPS), membangun `index.html`, `style.css`, `app.js` (4 chart Chart.js, 5 filter, animasi count-up & fade-in, insight otomatis), memverifikasi sintaks serta ID DOM, dan menyusun draf dokumen pendukung.

4. **Claude — review dan perbaikan.** Prompt: meminta proyek dipelajari lalu dikritik, kemudian kode diperbaiki dan tampilan diubah. Hasil: kritik distorsi UT, pemekaran Papua, dan dosen 2024; kode ditulis ulang dengan tab vertikal dan sakelar UT.
5. **ChatGPT — desain dan animasi.** Prompt: meminta evaluasi desain dan implementasi ulang tata letak, animasi D3.js, serta transisi navigasi. Hasil: tampilan editorial versi akhir dengan peringkat bergerak dan kolom provinsi D3.js.
6. **Claude — penyesuaian akhir.** Prompt: meminta dashboard disesuaikan dengan catatan evaluasi (animasi pembuka, data lengkap sebagai default) serta pembuatan laporan dan deklarasi. Hasil: animasi fade-in 300 ms, entrance 600 ms, count-up 700 ms; laporan final 5 halaman.

---

## Checklist Kesiapan Presentasi (Integritas Pemahaman)

Sebelum hari presentasi, pastikan setiap anggota kelompok memahami dan dapat menjelaskan:
- [ ] Alur ekstraksi data resmi BPS di `scripts/fetch-bps.mjs` (mengapa memakai script Node.js dan bukan fetch langsung dari browser).
- [ ] Alasan anomali Banten (Universitas Terbuka) dan nilai `null` PTN pada 3 provinsi pemekaran Papua (2023–2025).
- [ ] Cara kerja `refresh()` di `app.js` agar grafik diperbarui lewat `chart.update()` tanpa dibuat ulang.
- [ ] Cara kerja `playIntro()` di `app.js`: entrance Chart.js (`ch.reset()` lalu `ch.update('intro')`), batang D3 tumbuh dari nol, dan count-up angka; semua mati bila `prefers-reduced-motion` aktif.
- [ ] Peran D3.js (peringkat dan kolom provinsi) dan Chart.js (8 grafik lainnya).
