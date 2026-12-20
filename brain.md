Buat sebuah aplikasi berbasis website untuk analisis data menggunakan algoritma K-Means Clustering.

Konteks proyek:

- Aplikasi dibuat untuk mendukung penelitian Data Mining di bidang pendidikan.
- Topik penelitian: pengelompokan profil performa akademik siswa berdasarkan nilai mata pelajaran.
- Dataset utama: SC, berisi 2.000 data siswa dengan 7 atribut nilai akademik.
- Dataset SC sudah melalui preprocessing dan akan digunakan sebagai dataset pengujian utama.

Fungsionalitas utama:

1. Pengguna dapat mengunggah dataset dalam format CSV, termasuk dataset SC.
2. Website dapat membaca, memvalidasi, dan menampilkan data yang diunggah.
3. Pengguna dapat memilih atribut numerik yang akan digunakan untuk clustering.
4. Pengguna dapat mengatur parameter K-Means dan menentukan jumlah cluster.
5. Sediakan Elbow Method untuk membantu menentukan jumlah cluster yang sesuai.
6. Jalankan proses K-Means secara nyata, bukan simulasi atau hasil statis.
7. Tampilkan hasil analisis berupa distribusi cluster, centroid, visualisasi, dan tabel anggota cluster.
8. Sediakan evaluasi clustering yang relevan serta fitur ekspor hasil analisis.

Buat aplikasi yang benar-benar berfungsi dari proses upload hingga hasil analisis. Jangan menggunakan data dummy atau sekadar membuat tampilan frontend tanpa implementasi algoritma.

Untuk teknologi, arsitektur, pemilihan library, struktur proyek, dan detail implementasi lainnya, tentukan sendiri pendekatan yang paling sesuai.

Perhatikan kualitas UI/UX: buat antarmuka modern, profesional, intuitif, responsif, dan nyaman digunakan. Hindari tampilan dashboard generik atau penggunaan card berlebihan.

Sebelum mulai, periksa workspace dan file dataset yang tersedia. Pahami kebutuhan proyek, tentukan rencana implementasi, lalu kerjakan hingga aplikasi dapat dijalankan dan diuji.

Pastikan hasil akhirnya layak digunakan untuk demonstrasi penelitian di hadapan dosen.

REFERENSI UI YG BISA DIPAKAI:

Untuk aplikasi K-Means kita, gua merekomendasikan mengambil inspirasi dari tiga aplikasi berikut. Ketiganya punya pendekatan berbeda dalam menyajikan analisis data.

1. ClustVis — Referensi utama layout website
   🔗 ClustVis

Ini paling relevan dari sisi pengalaman pengguna karena merupakan aplikasi analisis data berbasis web.

Hal yang bisa diadaptasi:

- Upload dataset.
- Pengaturan analisis di panel samping.
- Hasil visualisasi di area utama.
- Navigasi analisis melalui tahapan atau tab.
  ClustVis memang mendukung upload data dan visualisasi multivariat melalui PCA serta heatmap. biit.cs.ut.ee

2. Orange Data Mining — Referensi fitur K-Means
   🔗 Orange Data Mining

Ini referensi terbaik untuk memahami bagaimana fitur clustering seharusnya ditampilkan.

Adaptasi yang gua sarankan:

- Pengaturan jumlah cluster.
- K-Means++ initialization.
- Silhouette Score.
- Scatter plot dengan warna berbeda untuk setiap cluster.
- Informasi centroid.
  Orange juga memperlihatkan perbandingan Silhouette Score untuk beberapa nilai K. Orange Data Mining

3. Dataiku — Referensi visualisasi hasil
   🔗 Dataiku

Bagian yang menarik adalah bagaimana Dataiku menyajikan hasil segmentasi menjadi informasi yang mudah dipahami.

Adaptasi untuk aplikasi kita:

- Ringkasan jumlah anggota cluster.
- Profil karakteristik setiap cluster.
- Perbandingan rata-rata nilai.
- Visualisasi distribusi dan karakteristik kelompok.
  Dataiku juga menyediakan analisis clustering tanpa memerlukan label target. doc.dataiku.com
  Rekomendasi desain aplikasi kita
  Menurut gua, jangan meniru satu aplikasi secara keseluruhan. Gabungkan kelebihan ketiganya.
  Bagian aplikasi Referensi
  Layout website dan upload CSV ClustVis
  Pengaturan dan proses K-Means Orange
  Dashboard hasil dan interpretasi Dataiku
