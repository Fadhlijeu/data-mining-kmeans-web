Gua cek ulang `main` sampai commit paling baru, dan kali ini fokus utamanya UI.

**Verdict brutal: 6/10.** UI-nya bersih dan fungsional, tetapi belum terasa seperti produk analytics yang matang. Saat ini tampilannya lebih mirip **admin dashboard akademik yang dirapikan** daripada sebuah K-Means workbench yang punya identitas kuat.

Gua menilai dari source komponen, struktur layout, dan aturan responsifnya. Repo masih private dan workflow deployment masih manual, jadi belum ada live deployment yang bisa gua inspeksi pixel-by-pixel.

## 1. Kondisi terbaru

Commit terbaru: [`cba8887`](https://github.com/Fadhlijeu/data-mining-kmeans-web/commit/cba88870a8dc55b8ff9a301e1f6a262817437fd3), 20 Desember 2026.

Dua perubahan terakhir:

- `fe274a6`: default workflow sekarang dimulai dengan Elbow dan Silhouette sweep (`K=2..10`). Dataset juga berganti menjadi `student_scores.csv` dengan 1.990 baris.
- `cba8887`: memperbaiki label `K = 10` yang sebelumnya berpotensi terpotong atau turun baris.

CI terbaru berhasil menjalankan `npm ci`, `npm test`, dan `npm run build`. Tetapi Playwright E2E yang disebutkan di `HANDOFF.md` belum masuk workflow CI. Jadi jangan samakan hasil CI hijau dengan verifikasi seluruh interaksi browser.

## 2. Penilaian UI

| Area               |    Nilai | Penilaian                                                   |
| ------------------ | -------: | ----------------------------------------------------------- |
| Visual identity    |   5,5/10 | Terlalu generik, belum punya karakter                       |
| Visual hierarchy   |     6/10 | Elemen penting belum cukup menonjol                         |
| Desktop experience |     7/10 | Struktur sidebar dan workspace masuk akal                   |
| Mobile experience  |   4,5/10 | Visualisasi dan tabel terlalu padat                         |
| Data readability   |   5,5/10 | Terlalu banyak teks kecil dan tabel                         |
| Accessibility      |   4,5/10 | Interaksi chart dan beberapa kontrol kurang aksesibel       |
| **Keseluruhan**    | **6/10** | **Layak sebagai MVP, belum layak disebut polished product** |

### A. Identitas visual: terlalu generik

Masalah paling mendasar ada pada komposisi visual.

Sebagian besar elemen menggunakan pola yang sama:

- Background abu-abu sangat muda.
- Panel putih.
- Border abu-abu tipis.
- Rounded card.
- Teks kecil.
- Aksen biru.

Pola ini konsisten, tetapi terlalu monoton. Hampir semua informasi punya bobot visual yang sama. Akibatnya, mata tidak langsung tahu bagian mana yang paling penting.

Bukan berarti harus dibuat gelap atau penuh gradient. Aplikasi analitik memang membutuhkan visual yang tenang. Tetapi _calm_ bukan berarti semua elemen harus terlihat sama.

**Yang harus diubah:** buat hierarki yang lebih jelas antara judul halaman, konteks dataset, hasil utama, visualisasi, dan detail teknis. Pertahankan warna netral, tetapi gunakan ukuran, kontras, dan komposisi yang lebih berani.

### B. Data Stage: belum terasa sebagai halaman analisis data

Ini salah satu bagian yang paling perlu dibenahi.

Ketika dataset berhasil dimuat, tampilan langsung memperlihatkan nama file, jumlah baris, jumlah kolom, status missing value, lalu tabel statistik kolom.

Masalahnya:

1. Tidak ada judul halaman yang jelas seperti _Pemeriksaan Dataset_.
2. Tabel statistik langsung menjadi elemen utama.
3. Ringkasan data belum benar-benar memberikan gambaran kualitas dataset.
4. Informasi duplikasi tersedia di struktur dataset, tetapi tidak terlihat sebagai indikator utama di halaman.
5. Statistik tambahan baru muncul setelah pengguna membuka detail teknis.

Tabelnya berguna, tetapi **summary seharusnya membantu memahami dataset sebelum pengguna membaca tabel**.

Gua lebih memilih struktur seperti ini:

- Bagian atas: nama dataset, asal data, dan status pemrosesan.
- Ringkasan kualitas: jumlah data, atribut, missing values, duplikasi, dan outlier.
- Bagian utama: profil atribut, dengan fokus visual pada tujuh mata pelajaran.
- Detail tabel mentah dipisahkan ke tampilan preview.

Jangan sekadar menambah lima kartu statistik generik. Buat ringkasan yang benar-benar membantu pengguna memutuskan apakah dataset layak dianalisis.

### C. Sidebar: fungsional, tetapi terlalu padat

Sidebar 288 px menampung dataset, pemilihan fitur, pengaturan K-Means, standardisasi, opsi lanjutan, dan tombol utama.

Strukturnya masuk akal, tetapi ada beberapa masalah UX:

- Pemilihan fitur tersedia di sidebar dan di tabel Data Stage. Ini dua tempat untuk mengubah konfigurasi yang sama.
- Chip tujuh mata pelajaran mudah dipahami, tetapi ketika kolom bertambah, sidebar berpotensi menjadi panjang.
- Pengaturan K dan rentang K bersaing dengan pengaturan fitur untuk mendapatkan perhatian.
- Opsi lanjutan memang sudah disembunyikan, tetapi seluruh bagian utama masih selalu terbuka.
- Tidak ada ringkasan konfigurasi yang cukup jelas sebelum analisis dijalankan.

**Rekomendasi:** jadikan sidebar tempat utama untuk konfigurasi. Di Data Stage, tabel cukup menampilkan status atribut dan menyediakan tindakan menuju konfigurasi fitur. Hindari dua kontrol yang mengubah state sama.

Satu hal yang sudah benar: tombol analisis tetap berada di bagian bawah sidebar. Pertahankan pola itu.

### D. Optimal K: hasilnya ada, tetapi belum cukup komunikatif

Dua grafik Elbow dan Silhouette sudah tepat untuk kebutuhan aplikasi. Namun, tampilannya masih cenderung seperti dua komponen grafik yang ditempel berdampingan.

Masalahnya bukan pada keberadaan grafik, tetapi pada cara aplikasi membantu pengguna mengambil keputusan.

Sekarang pengguna melihat dua rekomendasi:

- Saran Elbow.
- Skor Silhouette tertinggi.

Keduanya tampak seperti dua pilihan yang sederajat. Padahal, keduanya bisa memberikan rekomendasi K yang berbeda.

Aplikasi seharusnya memberikan penjelasan singkat saat keduanya berbeda: apa konsekuensi memilih masing-masing kandidat, dan mengapa interpretasi profil cluster tetap diperlukan.

Satu hal lain: istilah **“K Terbaik” atau “K Optimal” terlalu absolut**. Elbow merupakan pendekatan heuristik, sedangkan Silhouette mengukur kualitas pemisahan cluster. Keduanya membantu mengevaluasi kandidat, bukan membuktikan satu K pasti paling benar.

Gua akan mengganti bahasa UI menjadi **“Evaluasi Kandidat K”**, lalu menyebut angka yang disarankan secara eksplisit.

### E. Results: paling penting, tetapi belum paling kuat secara visual

Halaman hasil merupakan bagian yang seharusnya menjadi pusat pengalaman aplikasi.

Komposisinya sekarang:

- Chip cluster di bagian atas.
- Informasi teknis yang bisa dibuka.
- Scatter plot.
- Panel identitas cluster, heatmap, dan profil.

Secara struktur ini sudah baik. Namun, hierarki informasinya masih kurang kuat.

**Masalah utamanya:**

1. Tidak ada heading utama yang menjelaskan bahwa pengguna sedang melihat hasil analisis.
2. Scatter plot dan panel interpretasi belum punya perbedaan bobot visual yang cukup jelas.
3. Informasi teknis tersembunyi, tetapi ringkasan hasil utama juga belum cukup menonjol.
4. Cluster selector berbentuk chip bisa diklik, tetapi elemen induknya berupa `div` interaktif yang tidak memiliki perilaku keyboard semestinya.
5. Mengganti nama cluster melalui input inline masih memiliki perilaku Escape/blur yang perlu diperbaiki.

Gua ingin halaman ini menjawab tiga pertanyaan secara berurutan:

**Bagaimana hasil pengelompokannya?**  
Tampilkan distribusi cluster dan kualitas hasil.

**Apa perbedaan masing-masing cluster?**  
Tampilkan scatter plot dan profil nilai.

**Siapa saja anggotanya?**  
Sediakan akses langsung ke daftar anggota.

Saat ini ketiganya sudah ada, tetapi belum cukup terasa sebagai satu alur interpretasi.

### F. Scatter plot: masalah responsif paling serius

Ini temuan UI paling konkret.

`ScatterPlotCanvas.tsx` menggunakan ukuran internal tetap:

```tsx
const width = 640;
const height = 430;
```

Kemudian canvas dipaksa mengikuti lebar kontainer:

```tsx
style={{
  width: '100%',
  height: 'auto',
  aspectRatio: `${width} / ${height}`
}}
```

Di layar desktop, pendekatan ini masih masuk akal. Tetapi di layar 390 px, canvas akan menyusut cukup jauh.

Efeknya:

- Label sumbu ikut mengecil.
- Angka pada grid sulit dibaca.
- Titik data terlihat lebih rapat.
- Tooltip hanya bisa dimunculkan melalui `onMouseMove`.
- Tidak ada interaksi sentuh yang setara untuk pengguna ponsel.

Jadi, klaim bahwa aplikasinya sudah responsif belum cukup kuat. Layout memang berubah menjadi satu kolom, tetapi **visualisasi utamanya belum benar-benar dioptimalkan untuk layar kecil**.

Solusinya bukan sekadar memperbesar font. Gunakan ukuran plot yang adaptif, skala label berdasarkan lebar aktual, dan sediakan interaksi sentuh atau alternatif informasi untuk perangkat tanpa hover.

### G. Members & Export: padat dan berisiko

Tabel anggota menggabungkan metadata siswa, nilai mata pelajaran, rata-rata, dan informasi teknis. Ini berguna, tetapi pada dataset dengan banyak kolom, pengguna harus melakukan horizontal scrolling.

Beberapa perbaikan yang layak:

- Pisahkan kolom identitas dan nilai dengan visual hierarchy yang lebih jelas.
- Pertahankan kolom nomor dan cluster saat tabel digeser.
- Beri kontrol untuk memilih kolom yang ditampilkan.
- Buat kontrol ekspor terasa sebagai satu kelompok tindakan, bukan tiga tombol yang berebut perhatian.

Ada juga masalah privasi yang belum selesai: preview menyembunyikan email secara default, tetapi `buildClusteredDatasetCsv()` tetap mengekspor seluruh `dataset.headers`. Jadi kolom email masih ikut dalam CSV hasil clustering.

Lebih buruk lagi, pada dataset tertentu, `MembersExportStage` bisa menampilkan metadata alternatif yang mencakup kolom sensitif. Pengaturan sembunyikan kolom sensitif pada Data Stage tidak otomatis berlaku di sana.

Tambahkan kontrol kolom sensitif yang konsisten dan jadikan pengecualian data sensitif sebagai default saat ekspor.

---

## 3. Temuan yang lebih serius daripada tampilan

Ada dua masalah implementasi yang tetap perlu diperhatikan.

| Prioritas | Temuan                                                                                | Dampak                                                                         |
| --------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| P1        | Upload dataset baru ketika Web Worker masih menghitung belum membatalkan request lama | Hasil dataset lama berpotensi masuk ke dataset baru                            |
| P1        | CSV ekspor masih membawa seluruh kolom sumber, termasuk email                         | Informasi sensitif dapat ikut tersebar                                         |
| P2        | E2E Playwright belum menjadi bagian CI                                                | Perubahan UI bisa lolos meski interaksi browser rusak                          |
| P2        | Identitas dataset pada signature hanya memakai nama file dan konfigurasi              | Dataset berbeda dengan nama sama berpotensi tidak terdeteksi sebagai perubahan |

Khusus race condition, `applyCsvText()` sudah menghapus hasil lama, tetapi belum menginvalidasi `activeRequestIdRef` dan `pendingPostActionRef`. Ini berarti respons dari worker lama masih bisa diterima setelah dataset diganti.

---

## 4. Prioritas redesign

Gua tidak menyarankan mengganti seluruh UI dari nol. Fondasinya sudah cukup baik. Yang dibutuhkan adalah perbaikan komposisi dan pengalaman analisis.

Urutan pengerjaan yang gua rekomendasikan:

| Urutan | Perubahan                                                             | Prioritas |
| ------ | --------------------------------------------------------------------- | --------- |
| 1      | Perbaiki responsive scatter plot dan interaksi mobile                 | P1        |
| 2      | Buat hierarchy halaman yang konsisten: heading, konteks, konten utama | P1        |
| 3      | Sederhanakan Data Stage dan hilangkan duplikasi kontrol fitur         | P1        |
| 4      | Perkuat interpretasi hasil dan keputusan kandidat K                   | P2        |
| 5      | Rapikan tabel anggota dan kontrol ekspor                              | P2        |
| 6      | Perbaiki keyboard accessibility dan state interaktif                  | P2        |
| 7      | Tambahkan identitas visual yang lebih khas tanpa membuatnya ramai     | P2        |

## Kesimpulan

Yang sudah dimiliki aplikasi:

- Alur analisis yang masuk akal.
- Sidebar konfigurasi yang fungsional.
- Tabel dan visualisasi yang relevan.
- Palet warna konsisten.
- Progressive disclosure untuk pengaturan teknis.
- Alur Elbow-first yang sekarang sudah sesuai dengan tujuan penelitian.

Yang belum dimiliki: **visual hierarchy yang kuat, pengalaman mobile yang benar-benar matang, dan identitas produk yang membedakannya dari dashboard template biasa.**

Jangan habiskan waktu untuk menambahkan gradient, animasi, bayangan, atau glassmorphism. Masalah utamanya bukan kurang dekorasi. Masalahnya adalah komposisi, prioritas informasi, dan bagaimana pengguna memahami hasil analisis.

**Target berikutnya seharusnya bukan menambah fitur K-Means. Targetnya membuat empat tahap yang sudah ada terasa seperti satu aplikasi analisis data yang utuh.**
