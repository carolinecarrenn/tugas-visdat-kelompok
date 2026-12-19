# Dashboard Akses Pendidikan Tinggi di Indonesia (BPS 2018–2025)

> Visualisasi interaktif sebaran perguruan tinggi, dosen, dan mahasiswa (PTN & PTS) di 38 provinsi Indonesia menggunakan data resmi Badan Pusat Statistik (BPS) dan PDDikti tahun 2018–2025.

- 🌐 **Demo Publik (Vercel):** https://tugas-visdat-kelompok-mauve.vercel.app/
- 💻 **Repositori GitHub:** https://github.com/carolinecarrenn/tugas-visdat-kelompok.git
- 🎓 **Mata Kuliah:** CAK4XBB3 Visualisasi Data — Fakultas Informatika, Telkom University

---

## Isi Dashboard

Satu halaman (`index.html`) dengan **tab vertikal** di sisi kiri. Di layar HP, tab berubah menjadi strip yang bisa digeser. Filter tahun, indikator, status, wilayah, dan provinsi berlaku untuk semua tab.

| Tab | Isi |
|---|---|
| Ringkasan | Kalimat pembuka dengan angka count-up, kotak perubahan dibanding tahun sebelumnya dengan sparkline 2019–2025, bar 10 provinsi teratas, donat porsi tiap wilayah |
| Sebaran provinsi | Kolom 38 provinsi dari barat ke timur (dengan kurung wilayah) atau dari nilai terbesar |
| Tren tahunan | Garis total/negeri/swasta, bar pertumbuhan tiap provinsi |
| Negeri vs swasta | Donat PTN/PTS, bar bertumpuk 100% per wilayah |
| Rasio dosen | Scatter dosen vs mahasiswa (skala log) dengan garis rata-rata, bar peringkat rasio |
| Antar wilayah | Garis tren enam wilayah, tabel angka wilayah |
| Temuan | Temuan otomatis yang dihitung ulang setiap filter berubah |
| Tabel data | Tabel semua provinsi: cari, urutkan, klik untuk fokus, unduh CSV |
| Tentang data | Sumber, batasan data, tim |

- **Total 10 chart Chart.js:** bar, horizontal bar, stacked bar, line, multi-line, doughnut (2), scatter.
- **Fitur interaktif:** tab vertikal (bisa dengan tombol panah), tooltip, linimasa tahun dengan tombol putar, sakelar *Pisahkan Universitas Terbuka*, filter, klik kolom/titik/baris/irisan untuk fokus, toggle legend, mode gelap.
- **Animasi:** count-up angka pembuka, kolom provinsi tumbuh dari barat ke timur saat tab Sebaran dibuka, transisi Chart.js setiap filter berubah.

### Penanganan data
- **Universitas Terbuka (UT):** tercatat di PTN DKI Jakarta (2018) lalu di PTN Banten (2019 ke atas). Sakelar *Pisahkan Universitas Terbuka* (aktif secara default) mengeluarkan seluruh PTN Banten dan menonaktifkan tahun 2018, karena UT tahun itu tidak bisa dipisahkan dari PTN DKI Jakarta.
- **Pemekaran Papua 2023:** perbandingan untuk Papua dan Papua Barat dimulai dari 2023.
- **Dosen 2024:** turun 7,9% lalu naik lagi pada 2025, ditandai sebagai kemungkinan perubahan pencatatan.
- **Tanda "–" BPS** pada PTN tiga provinsi baru Papua dibaca sebagai tidak ada PTN.
- **Batasan:** hanya kampus di bawah Kemendiktisaintek (tanpa PT Kementerian Agama dan kedinasan), dihitung menurut lokasi kampus, dan belum dibagi jumlah penduduk usia kuliah.

---

## Sumber Data

- **Nama dataset:** *Jumlah Perguruan Tinggi, Dosen, dan Mahasiswa (Negeri dan Swasta) di Bawah Kementerian Pendidikan Tinggi, Sains, dan Teknologi Menurut Provinsi* (2018–2025)
- **Instansi:** Badan Pusat Statistik (BPS) — Sumber primer: Pangkalan Data Pendidikan Tinggi (PDDikti)
- **URL resmi:** https://www.bps.go.id/id/statistics-table/3/Y21kVGRHNXZVMEl3S3pCRlIyMHJRbnB1WkVZemR6MDkjMyMwMDAw/jumlah-perguruan-tinggi-sup-1-sup-dosen-dan-mahasiswa-negeri-dan-swasta-di-bawah-kementerian-riset-teknologi-dan-pendidikan-tinggi-kementerian-pendidikan-dan-kebudayaan-menurut-provinsi.html?year=2025
- **Cakupan aktual:** **284 baris provinsi + 8 baris nasional = 292 baris data nyata** (34 provinsi pada 2018–2022; 38 provinsi pada 2023–2025 setelah pemekaran wilayah Papua).

---

## Cara Menjalankan di Lokal

1. Clone repositori ini:
   ```bash
   git clone https://github.com/baykncr/visdat-pendidikan-tinggi-id.git
   cd visdat-pendidikan-tinggi-id
   ```
2. Buka file `index.html` langsung di browser (Chrome/Edge/Firefox), atau gunakan ekstensi **Live Server** di VS Code.
3. *(Opsional)* Untuk mengunduh ulang data terbaru langsung dari situs resmi BPS (memerlukan Node.js 18+):
   ```bash
   node scripts/fetch-bps.mjs
   ```

---

## Teknologi

- **Chart.js v4.4.7** (via CDN) untuk seluruh visualisasi interaktif
- **Plus Jakarta Sans** (Google Fonts) sebagai huruf utama
- Palet **Sage & Warm Brown** (`#52654D`, `#A3B18A`, `#B69B83`, `#E8DFD2`, `#FAF8F3`): PTN = sage, PTS = coklat hangat
- **HTML5, CSS3, & JavaScript Vanilla** (tanpa framework/build step)
- **Node.js 18+** (`scripts/fetch-bps.mjs`) untuk akuisisi data resmi BPS
- **Vercel** untuk deployment static site

---

## Dokumen Pendukung

- [Draf Laporan (4–6 halaman)](docs/DRAF_LAPORAN.md)
- [Outline Slide Presentasi (8 slide)](docs/OUTLINE_SLIDE.md)
- [Lembar Deklarasi Penggunaan AI](docs/DEKLARASI_AI.md)

---

## Anggota Kelompok

1. Imelda Fajar Awalina Crisyanti (`2311102004`)
2. Bayu Kuncoro Adi (`2311102031`)
3. Muhammad Aulia Muzzaki Nugraha (`2311102051`)
4. Caroline Carren Aurelia Riyanto (`2311102174`)
