Gua sudah review struktur repository, dokumentasi, dan source code utamanya. **Verdict: arahnya sudah benar dan implementasinya sudah cukup matang untuk MVP.** Ini bukan sekadar prototype UI—algoritma K-Means benar-benar dijalankan terhadap dataset CSV.

Tapi ada beberapa hal yang perlu diperbaiki sebelum aplikasi dianggap siap untuk demonstrasi penelitian.

## 1. Bagian yang sudah benar ✅

| Aspek                | Hasil review                                |
| -------------------- | ------------------------------------------- |
| Upload CSV           | Sudah ada, termasuk drag-and-drop           |
| Dataset SC           | Sudah terintegrasi sebagai dataset contoh   |
| Pemilihan atribut    | Sudah tersedia                              |
| Preprocessing        | Ada penanganan missing value dan Z-score    |
| K-Means              | Implementasi nyata, termasuk K-Means++      |
| Elbow Method         | Sudah tersedia                              |
| Silhouette Score     | Sudah tersedia                              |
| Davies-Bouldin Index | Sudah tersedia                              |
| Visualisasi          | Scatter plot, heatmap, radar, dan bar chart |
| Hasil clustering     | Centroid, distribusi, dan anggota cluster   |
| Export               | CSV dan JSON                                |
| Bahasa               | Indonesia dan Inggris                       |

Arsitekturnya juga cukup bagus. Perhitungan K-Means dijalankan menggunakan Web Worker sehingga proses analisis tidak langsung membekukan antarmuka.

CI terbaru pada 20 Desember 2026 juga berhasil menjalankan `npm ci`, `npm test`, dan `npm run build`. [GitHub Actions — latest run](https://github.com/Fadhlijeu/data-mining-kmeans-web/actions/runs/50606586958?utm_source=chatgpt.com)

## 2. Hal yang perlu diperbaiki

Ini temuan dari pemeriksaan kode, bukan sekadar saran desain.

### P1 — ID siswa masih bisa digunakan untuk clustering

Di [SidebarConfig.tsx](https://github.com/Fadhlijeu/data-mining-kmeans-web/blob/main/src/components/SidebarConfig.tsx), kolom dengan tipe `identifier` masih dimasukkan ke daftar atribut yang bisa dipilih.

Di [DataStage.tsx](https://github.com/Fadhlijeu/data-mining-kmeans-web/blob/main/src/components/DataStage.tsx), kolom identifier juga masih memiliki checkbox.

Contohnya, `id` siswa bisa ikut dihitung sebagai dimensi K-Means.

Ini tidak tepat karena ID hanya berfungsi sebagai identitas, bukan karakteristik akademik.

**Perbaikan:** hanya izinkan kolom numerik yang valid sebagai fitur clustering. Identifier tetap boleh ditampilkan sebagai metadata, tetapi jangan dimasukkan ke perhitungan jarak.

### P1 — Ganti bahasa saat clustering bisa membuat aplikasi macet

Di `App.tsx`, Web Worker dibuat dengan dependency:

```tsx
}, [t.sidebar.runningProgress]);
```

Artinya, ketika pengguna mengganti bahasa Indonesia ke Inggris, effect akan dijalankan ulang dan worker sebelumnya dihentikan.

Kalau pengguna mengganti bahasa ketika clustering sedang berlangsung, proses bisa terputus sementara status aplikasi masih menunjukkan sedang menghitung.

**Perbaikan:** buat lifecycle Web Worker tidak bergantung pada perubahan bahasa.

### P1 — Ada edge case pada algoritma K-Means

Di [kmeans.ts](https://github.com/Fadhlijeu/data-mining-kmeans-web/blob/main/src/core/kmeans.ts), terdapat penanganan ketika sebuah cluster kosong.

Algoritma mengambil titik terjauh untuk mengisi cluster tersebut. Namun, ketika titik tersebut merupakan satu-satunya anggota cluster asal, jumlah anggota cluster asal tidak ikut dikurangi.

Akibatnya, jumlah anggota dan perhitungan centroid dapat tidak konsisten.

Ini bukan masalah yang pasti muncul pada SC, tetapi bisa terjadi pada dataset lain, terutama dataset dengan banyak nilai identik.

**Perbaikan:** pilih titik pengganti hanya dari cluster yang memiliki lebih dari satu anggota dan tambahkan unit test untuk kasus nilai identik.

### P1 — Nilai Silhouette per siswa bisa menyesatkan pada dataset besar

Di `metrics.ts`, untuk dataset di atas batas sampling, aplikasi tidak menghitung Silhouette setiap siswa.

Nilai siswa yang tidak masuk sampel diisi menggunakan rata-rata Silhouette cluster-nya.

Namun, [exporter.ts](https://github.com/Fadhlijeu/data-mining-kmeans-web/blob/main/src/core/exporter.ts) tetap mengekspornya sebagai `silhouette_score` per siswa.

Ini bisa membuat pengguna mengira semua nilai tersebut merupakan hasil penghitungan individual.

**Perbaikan:** bedakan nilai aktual dan estimasi. Berikan keterangan sampling pada laporan.

Catatan: masalah ini tidak memengaruhi dataset SC kita yang berisi 2.000 baris karena masih dihitung secara exact dengan konfigurasi sekarang.

### P2 — Hasil lama masih bisa terlihat setelah pengaturan berubah

Contohnya:

1. Pengguna menjalankan K-Means dengan tujuh atribut.
2. Hasil clustering muncul.
3. Pengguna mengganti atribut menjadi tiga.
4. Pengguna membuka Results.

Hasil lama masih bisa ditampilkan, padahal pengaturan sudah berubah.

**Perbaikan:** tampilkan peringatan bahwa hasil sebelumnya sudah tidak sesuai dengan konfigurasi terbaru, atau minta pengguna menjalankan ulang analisis.

### P2 — Average Score bisa salah untuk dataset umum

Di [MembersExportStage.tsx](https://github.com/Fadhlijeu/data-mining-kmeans-web/blob/main/src/components/MembersExportStage.tsx), aplikasi menghitung rata-rata semua fitur terpilih dan menamakannya `avgScore`.

Masalahnya, pengguna bisa memilih atribut seperti `absence_days` atau `weekly_self_study_hours`. Rata-rata keduanya tidak bisa dianggap sebagai rata-rata nilai akademik.

Ada juga masalah ketika data kosong karena JavaScript membaca `Number("")` sebagai `0`.

**Perbaikan:** hitung average akademik hanya dari atribut nilai dan tangani missing value sesuai strategi preprocessing.

---

## 3. Ada satu masalah penting di sisi penelitian

Ini justru lebih penting daripada tampilan aplikasi.

Dataset SC yang dimasukkan ke repository ternyata merupakan dataset **Student Scores Sample Data dari Sling Academy**.

Sumber penyedia menyebutkan bahwa data tersebut merupakan data siswa fiktif, bukan rekaman siswa nyata. Dataset berisi 2.000 baris dan tujuh atribut nilai mata pelajaran yang kita gunakan. [Sling Academy](https://www.slingacademy.com/article/student-scores-sample-data-csv-json-xlsx-xml/?utm_source=chatgpt.com)

Artinya:

- Dataset ini boleh digunakan untuk demonstrasi dan pengujian algoritma.
- Kita bisa melakukan clustering dan menganalisis hasilnya.
- Tetapi kita tidak boleh mengklaim hasilnya menggambarkan kondisi nyata populasi siswa.
- Asal dataset dan sifat datanya harus dicantumkan dalam laporan.

Saran gua, tambahkan sumber dataset di README dan halaman informasi aplikasi:

[Sling Academy — Student Scores Sample Data](https://www.slingacademy.com/article/student-scores-sample-data-csv-json-xlsx-xml/)

### Standardisasi juga perlu dijelaskan

Saat ini konfigurasi default aplikasi menggunakan Z-score standardization.

Itu tidak salah. Namun, ketujuh atribut nilai kita sama-sama memiliki skala 0–100.

Standardisasi tetap mengubah pengaruh relatif setiap mata pelajaran berdasarkan variasi nilainya. Jadi, metodologi laporan harus menjelaskan alasan penggunaannya. Akan lebih baik apabila kalian juga membandingkan hasil dengan dan tanpa standardisasi.

---

## 4. Beberapa penyempurnaan tambahan

Ada beberapa hal yang bukan bug, tetapi sebaiknya diperhatikan:

| Bagian              | Saran                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| Default K           | Saat ini langsung K=4 dalam mode Fixed. Pertimbangkan menjadikan analisis Elbow sebagai langkah awal.           |
| K range             | Dokumentasi menyebut batas berbeda: 2–12, 2–10, sedangkan UI membatasi sampai 10. Samakan.                      |
| Hasil Elbow         | Jangan menganggap rekomendasi knee detector sebagai nilai K yang pasti optimal. Tetap pertimbangkan Silhouette. |
| Data preview        | Sembunyikan email dan metadata sensitif secara default.                                                         |
| Dataset attribution | Cantumkan sumber dan status data fiktif.                                                                        |
| Deployment          | Repository belum memiliki workflow deployment. Perlu hosting agar dosen dapat membuka aplikasi melalui URL.     |

## 5. Kesimpulan akhir

Menurut gua, proyek ini sudah memiliki fondasi yang benar.

| Kategori                               | Penilaian                      |
| -------------------------------------- | ------------------------------ |
| Kesesuaian dengan tugas dosen          | ✅ Sesuai                      |
| Kelengkapan fitur utama                | ✅ Baik                        |
| Implementasi K-Means                   | ✅ Sudah nyata                 |
| Struktur kode                          | ✅ Terorganisasi               |
| Pengujian                              | ✅ CI lulus                    |
| Ketepatan beberapa edge case           | ⚠️ Perlu perbaikan             |
| Kesesuaian dataset untuk klaim empiris | ⚠️ Terbatas karena data fiktif |
| Kesiapan demonstrasi                   | ✅ Setelah perbaikan prioritas |

**Prioritas gua:** perbaiki pemilihan fitur identifier, lifecycle Web Worker, penanganan empty cluster, dan ekspor Silhouette terlebih dahulu.

Satu hal lagi: repository saat ini masih berstatus **private**. Kalau dosen perlu mengakses source code, kamu perlu memberikan akses atau mengubah visibilitas repository. Kalau dosen hanya perlu mencoba aplikasinya, deploy hasil build ke hosting statis.

Secara keseluruhan, tidak perlu membangun ulang dari nol. Fondasinya sudah benar; sekarang fokusnya adalah memperbaiki ketepatan perhitungan dan konsistensi metodologinya.
