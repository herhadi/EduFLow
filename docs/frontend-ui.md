# Frontend UI Components

Panduan ini menjadi acuan saat merapikan halaman frontend EduFlow agar pola UI konsisten dan tidak banyak duplikasi class.

## Lokasi

Komponen UI reusable berada di:

```txt
apps/frontend/components/ui/
```

## Komponen dasar

- `Button`: gunakan untuk aksi klik utama, sekunder, sukses, warning, atau danger. Hindari membuat class tombol manual jika variant yang ada sudah cukup.
- `Badge`: gunakan untuk status kecil seperti Menunggu, Disetujui, Ditolak, Belum Submit, Selesai, Aktif, atau risiko.
- `Card` dan `SurfaceCard`: gunakan untuk panel konten. `Card` untuk panel putih berborder, `SurfaceCard` untuk panel yang mengikuti gaya surface aplikasi.
- `EmptyState`: gunakan saat data kosong agar pesan kosong konsisten.
- `LoadingState`: gunakan untuk state memuat data.
- `SearchInput`: gunakan untuk pencarian sederhana, termasuk tombol hapus ketika dibutuhkan.
- `Pagination`: gunakan untuk daftar yang bisa panjang. Standar daftar manajemen menggunakan 10 data per halaman, pencarian mereset ke halaman pertama, dan jumlah halaman mengikuti hasil filter.
- `FormField` dan `fieldClass`: gunakan untuk label dan input form sederhana.
- `TableShell` dan `Table`: gunakan untuk tabel desktop yang perlu overflow horizontal aman.

## Aturan pemakaian

- Halaman baru sebaiknya memakai komponen dari `components/ui` sebelum menulis class manual.
- Migrasi halaman lama dilakukan bertahap per modul, bukan refactor massal.
- Class manual tetap boleh dipakai untuk layout spesifik halaman, tetapi status, tombol, empty, loading, search, form field, pagination, dan table shell sebaiknya memakai komponen global.
- Jika perlu variasi baru, tambahkan variant/tone di komponen global bila variasinya dipakai di lebih dari satu tempat.
- Pastikan tampilan mobile tidak overflow setelah migrasi, terutama untuk tabel, URL panjang, badge, dan tombol berderet.

## Warna aksi

- Aksi yang menghapus data, termasuk hapus permanen, wajib memakai `Button` dengan `variant="danger"` agar mudah dikenali sebagai tindakan berisiko.
- Aksi nonaktifkan, batal, atau tindakan yang masih dapat dipulihkan tidak memakai warna danger; gunakan variant sekunder/warning sesuai konteks.

## Standar tombol aksi destruktif

- Aksi hapus permanen menggunakan gaya danger (merah solid). Reset password menggunakan warna info (biru), sedangkan nonaktifkan akun menggunakan gaya netral (outline) karena akun masih dapat dipulihkan. Pastikan kontras tetap baik pada light mode dan dark mode.
- Setiap aksi destruktif yang benar-benar dijalankan harus meminta konfirmasi sebelum memanggil API atau mengubah data. Konfirmasi menyebutkan objek yang terdampak dan konsekuensi penting; pembatalan tidak boleh menjalankan aksi.
- Tombol batal/tutup tetap netral. Menghapus pilihan lokal yang belum disimpan dapat menggunakan konfirmasi singkat bila kontrolnya secara eksplisit berlabel Hapus/Kosongkan.
- Gunakan `Button` dengan `variant="danger"` untuk aksi destruktif. Tombol refresh/status yang bersifat informatif dan bukan aksi utama sebaiknya memakai gaya netral (`variant="outline"` atau `ghost`), bukan warna biru solid. Hindari menggabungkan `variant="outline"` dengan kelas latar danger/info karena gaya outline dapat mengalahkan warna yang dimaksud, khususnya pada dark mode.
- Role pada sapaan akun menampilkan nama role dari backend dengan format Title Case; khusus `tu` ditampilkan sebagai `TU` dan `bk` sebagai `BK`. Nama database `super admin` adalah penggantian nama role lama `admin`; pemetaan ke kode navigasi internal `admin` hanya untuk kompatibilitas kode, bukan membuat role baru. Pemeriksaan pengelolaan role menggunakan nama database `super admin`.


## Navigasi bawah yang dapat diatur pengguna

- Preferensi bottom navigation disimpan pada kolom `User.mobileNavigationPreference` sebagai objek JSON dengan kunci kode role, misalnya `guru` dan `kepala_sekolah`. Setiap nilai berisi urutan href menu untuk role tersebut.
- Preferensi bersifat per pengguna dan per role, bukan konfigurasi global role. Mengubah urutan menu Guru hanya mengubah preferensi Guru pada akun tersebut; preferensi Kepala Sekolah dan pengguna lain tidak ikut berubah.
- API `GET /auth/me/navigation` hanya mengembalikan preferensi untuk role yang dimiliki akun. `PATCH /auth/me/navigation` menerima `{ role, order }` dan backend menolak perubahan untuk role yang tidak dimiliki pengguna.
- Nama database Super Administrator dinormalisasi ke kode navigasi internal `admin` agar konsisten dengan pemetaan role pada frontend.
- Pengguna membuka **Lainnya > Atur Navigasi**. Kategori setiap role memiliki urutan sendiri dan kontrol Naik/Turun hanya mengubah urutan di dalam kategori itu. Beranda setiap role tetap menjadi item pertama.
- Pada akun multi-role, kategori role di modal **Atur Navigasi** ditampilkan dalam keadaan collapse secara default; pengguna membuka kategori yang ingin diatur. Pada akun satu role, kategorinya langsung terbuka. Tombol tutup modal menggunakan ikon X, tombol Batal bergaya netral, dan tombol Simpan berwarna hijau.
- Navbar bawah memiliki maksimal empat menu utama dan satu menu **Lainnya**. Menu digabung dalam urutan prioritas role; Beranda role prioritas tertinggi menjadi satu-satunya Beranda yang dapat tampil di Menu Utama. Beranda role tambahan tetap berada di Lainnya. Slot Menu Utama berikutnya diisi menu role sesuai urutan prioritas hingga maksimal empat.
- Menu global seperti Bagan Organisasi dan Kalender Pendidikan ditempatkan setelah semua menu role dan tidak termasuk preferensi role.
- Item yang tidak lagi tersedia untuk role diabaikan saat preferensi dibaca; menu baru otomatis ditambahkan mengikuti urutan default role.
- Data preferensi tersimpan di backend dan mengikuti akun lintas perangkat maupun sesi. Data lama yang berbentuk satu susunan akun `{ primary, more }` tetap dibaca untuk akun satu role agar urutan sebelumnya tidak hilang. Pada akun multi-role, susunan lama yang tidak memiliki pemisahan role diabaikan dan sistem menggunakan urutan default sampai preferensi per role disimpan.


### Perbaikan navigasi personal (27 November 2026)

- Dropdown Lainnya dibatasi tinggi dan dapat digulir agar seluruh menu multi-role tetap dapat dijangkau di layar kecil.
- Aksi Atur Navigasi dipindahkan ke bagian atas dropdown agar mudah ditemukan.
- Memindahkan menu ke Menu Utama saat empat slot penuh otomatis menggantikan menu terakhir dan mengembalikannya ke Lainnya.
- Pengurutan tetap menyediakan tombol Naik/Turun sebagai cara utama yang kompatibel dengan layar sentuh; drag-and-drop menjadi opsi tambahan.

- Modal pengaturan navigasi: tombol tutup memakai ikon X merah tebal dengan kontras yang jelas pada light/dark mode; tombol Batal memakai latar dan border netral yang lebih tegas agar mudah dibedakan.

## Standar kontras tombol global

- Variant outline dan ghost memakai latar netral, border tegas, serta teks kontras pada light mode dan dark mode.
- Tombol tutup dialog bersama memakai ikon X merah tegas dengan kontras yang jelas pada kedua tema.
- Tombol Simpan tetap hijau sesuai konteks; aksi destruktif tetap merah.


## Dashboard Kepala Sekolah

- /principal/dashboard tetap memprioritaskan monitoring KBM hari ini: kelas kosong, presensi belum submit, kendala, checklist, dan guru pengganti.
- Ringkasan tambahan menampilkan jumlah agenda, guru mengajar, siswa tercatat, dan kendala dari API reporting yang sama; tidak memakai angka dummy.
- Beranda tidak lagi menampilkan kumpulan kartu pintasan yang mengulang navigasi. Akses ke Monitoring Siswa, Performa Guru, Jurnal Kelas, Persetujuan Surat, Laporan dan Export, serta Jejak Aktivitas tersedia melalui menu Lainnya atau navigasi utama.
- /principal/review hanya menampilkan antrean perangkat ajar yang benar-benar diajukan; belum ada antrean persetujuan nilai semester di halaman ini. Beranda hanya menampilkan jumlah pengajuan perangkat ajar yang menunggu review, tanpa mengulang tautan KBM dan kendala yang sudah ada pada panel prioritas.
- Monitoring bersifat baca lintas kelas; pengisian jurnal, presensi, nilai, dan master data tetap dilakukan role pelaksana masing-masing sesuai permission backend.


### Pusat Supervisi Kepala Sekolah

Halaman Performa Guru pada area Kepala Sekolah memuat Pusat Supervisi untuk mencatat observasi pembelajaran, temuan, rekomendasi pembinaan, penanggung jawab, target, status tindak lanjut, dan perkembangan. Riwayat dapat ditelusuri dan status tindak lanjut diperbarui dari halaman yang sama. Panel ini hanya ditampilkan pada rute Kepala Sekolah dan dilindungi permission principal.supervision.read / principal.supervision.manage.

- Navigasi KS menggunakan label yang menjelaskan fungsi halaman: Performa Guru, Monitoring Siswa, Review Perangkat Ajar, Laporan dan Export, serta Jejak Aktivitas. Halaman pendukung ditempatkan pada menu Lainnya.
