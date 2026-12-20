# Dashboard Akses Pendidikan Tinggi di Indonesia (BPS 2018–2025)

> Visualisasi interaktif sebaran perguruan tinggi, dosen, dan mahasiswa (PTN & PTS) di 38 provinsi Indonesia menggunakan data resmi Badan Pusat Statistik (BPS) dan PDDikti tahun 2018–2025.

- 🌐 **Demo:** https://tugas-visdat-kelompok-mauve.vercel.app
- 💻 **Repositori:** https://github.com/carolinecarrenn/tugas-visdat-kelompok
- 🎓 **Mata Kuliah:** CAK4XBB3 Visualisasi Data — Fakultas Informatika, Telkom University

---

## Isi Dashboard

Satu halaman (`index.html`) dengan **tab vertikal** di sisi kiri. Di layar HP, tab berubah menjadi strip yang bisa digeser. Filter tahun, indikator, status, wilayah, dan provinsi berlaku untuk semua tab.

| Tab | Isi |
|---|---|
| Ringkasan | Judul sesuai temuan dan satu grafik pilihan yang menampilkan 10 provinsi teratas, semua provinsi, atau porsi setiap wilayah |
| Sebaran provinsi | Kolom 38 provinsi dari barat ke timur (dengan kurung wilayah) atau dari nilai terbesar |
| Tren tahunan | Garis total/negeri/swasta, bar pertumbuhan tiap provinsi |
| Negeri vs swasta | Donat PTN/PTS, bar bertumpuk 100% per wilayah |
| Rasio dosen | Scatter dosen vs mahasiswa (skala log) dengan garis rata-rata, bar peringkat rasio |
| Antar wilayah | Garis tren enam wilayah, tabel angka wilayah |
| Temuan | Temuan otomatis yang dihitung ulang setiap filter berubah |
| Tabel data | Tabel semua provinsi: cari, urutkan, klik untuk fokus, unduh CSV |
| Tentang data | Sumber, batasan data, tim |

- **10 visualisasi utama dengan D3 dan Chart.js. Jenis grafik mencakup** bar, horizontal bar, stacked bar, line, multi-line, doughnut (2), scatter.
- **Fitur interaktif:** tab vertikal (bisa dengan tombol panah), tooltip, linimasa tahun dengan tombol putar, sakelar *Tanpa PTN Banten*, filter, klik kolom/titik/baris/irisan untuk fokus, toggle legend, mode gelap.
- **Animasi:** CSS fade-in halaman 300 ms (`@keyframes`), entrance Chart.js 600 ms saat halaman dan setiap tab dibuka, count-up angka 700 ms, peringkat dan kolom provinsi yang bergerak saat tahun berganti (D3.js), penanda tab meluncur 250 ms, dan crossfade antartab 200 ms. Semua animasi mengikuti pengaturan *reduced motion*.

### Interaksi

1. Tekan Putar untuk menjalankan linimasa. Pilih 0,5×, 1× atau 2× melalui tombol kecepatan. Klik atau geser tahun untuk menghentikan pemutaran dan memilih tahun tertentu.
2. Pada Ringkasan, klik label Mahasiswa, Dosen, atau Perguruan tinggi. Peringkat dan komposisi wilayah mengikuti indikator pilihan. Skala batang tetap sama sepanjang linimasa untuk kombinasi indikator, status, dan wilayah yang dipilih. Panah menandai perubahan posisi dibanding tahun sebelumnya. Saat jumlah sama, urutan mengikuti kode wilayah.
3. Gunakan pilihan tampilan di atas grafik untuk melihat semua provinsi atau porsi tiap wilayah. Sumber dan catatan data tersedia di bawah grafik. Klik batang untuk memfokuskan angka ringkasan ke satu provinsi. Gunakan Esc untuk melepas fokus. Peringkat tetap menampilkan provinsi pembanding. Diagram donat selalu memperlihatkan porsi nasional. Klik legenda atau irisan untuk memilih wilayah.
4. Pada Sebaran provinsi, beralih antara urutan geografis dan nilai terbesar. Setiap batang mengikuti nama provinsi saat berpindah posisi.
5. Pilih tab dengan klik atau tombol panah. Penanda aktif bergerak tanpa mengubah ukuran teks. Animasi mengikuti pengaturan pengurangan gerak pada perangkat.
6. Filter meliputi indikator, status, wilayah, dan fokus provinsi. Tab komposisi membandingkan kedua status kampus. Di layar sempit, bagian navigasi dan grafik lebar dapat digeser secara horizontal.

### Penanganan data
- **Universitas Terbuka (UT):** tercatat di PTN DKI Jakarta (2018) lalu di PTN Banten (2019 ke atas). Dashboard menampilkan data nasional lengkap sesuai BPS sebagai tampilan awal. Sakelar *Tanpa PTN Banten* adalah opsi analisis yang mengeluarkan seluruh PTN Banten dan menonaktifkan tahun 2018, karena UT tahun itu tidak bisa dipisahkan dari PTN DKI Jakarta.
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

1. Ekstrak seluruh ZIP. Pertahankan susunan folder `vendor` dan `data`.
2. Buka file `index.html` langsung di browser (Chrome/Edge/Firefox), atau gunakan ekstensi **Live Server** di VS Code.
3. *(Opsional)* Untuk mengunduh ulang data terbaru langsung dari situs resmi BPS (memerlukan Node.js 18+):
   ```bash
   node scripts/fetch-bps.mjs
   ```

---

## Teknologi

- D3 7.9.0 mengatur peringkat dan kolom provinsi dengan pencocokan nama provinsi lintas tahun. Chart.js 4.4.7 menangani grafik lainnya.
- Font Plus Jakarta Sans dimuat dari folder `vendor`. Ikon menggunakan Lucide. Folder tersebut juga menyertakan lisensi pustaka dan font.
- Tata letak grafik mengikuti pendekatan [Our World in Data](https://ourworldindata.org/) dengan judul berbasis temuan dan sumber di bawah grafik.
- Konsep gerak terinspirasi oleh [Bar Chart Race, Explained](https://observablehq.com/@d3/bar-chart-race-explained) dan [Flourish](https://flourish.studio/blog/animated-charts/). Semua interaksi berjalan lokal.
- **HTML5, CSS3, & JavaScript Vanilla** (tanpa framework/build step)
- **Node.js 18+** (`scripts/fetch-bps.mjs`) untuk akuisisi data resmi BPS
- **Vercel** untuk deployment static site

---

## Pratinjau

![Ringkasan EduStat](assets/edustat-desktop.png)

[Tampilan ponsel](assets/edustat-mobile.png)


## Dokumen pendukung

- [Laporan Final (PDF, 6 halaman)](docs/Laporan_Proyek_Akhir_EduStat_ID.pdf)
- [Laporan Final (Word)](docs/Laporan_Proyek_Akhir_EduStat_ID.docx)
- [Slide Presentasi (8 slide)](docs/EduStat%20ID%20–%20Presentasi%20Final%20Visdat.pptx)
- [Lembar Deklarasi Penggunaan AI](docs/DEKLARASI_AI.md)
- [Bukti Percakapan AI](docs/Screenshot_AI.pdf)

---

## Anggota Kelompok

1. Imelda Fajar Awalina Crisyanti (`2311102004`)
2. Bayu Kuncoro Adi (`2311102031`)
3. Muhammad Aulia Muzzaki Nugraha (`2311102051`)
4. Caroline Carren Aurelia Riyanto (`2311102174`)
