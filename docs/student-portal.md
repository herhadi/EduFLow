# Portal Siswa

## Beranda

Halaman awal role `siswa` diarahkan ke `/student/dashboard`. Dashboard memuat nama dan username dari profil akun aktif, serta ringkasan kuis dari endpoint kuis milik siswa. Data ringkasan tidak menggunakan data contoh.

## Kuis Saya

Halaman `/student/quizzes` dipertahankan sebagai halaman khusus untuk melihat kuis, memulai atau melanjutkan percobaan, menyimpan jawaban, dan mengumpulkan jawaban.

## Navigasi

Navigasi siswa menyediakan Beranda dan Kuis Saya. Beranda menjadi tujuan login default role siswa. Menu lain seperti jadwal, agenda, nilai, dan pengumuman belum diaktifkan sebagai tautan sampai endpoint dan tampilan datanya tersedia; dashboard menandainya sebagai integrasi tahap berikutnya.

## Ketergantungan data

- Akun login harus memiliki role khusus `siswa`.
- Akun harus ditautkan ke satu record Student agar daftar kuis dapat menemukan kelas siswa. Opsek dapat menyiapkan akun massal melalui Master Administrasi → Akun Login Siswa; username menggunakan NIS dan password awal wajib diganti saat login pertama.
- Profil diambil dari `GET /api/auth/me/profile`.
- Ringkasan kuis diambil dari `GET /api/student-grades/quizzes/mine`.


## Data email untuk aktivasi dan pemulihan Portal

- Record Student memiliki kolom email tersendiri (Student.email) dengan indeks unik agar satu alamat email tidak mengarah ke lebih dari satu akun siswa.
- Record Guardian menggunakan kolom Guardian.email yang sudah tersedia; alamat wali tidak dibuat unik karena satu alamat dapat digunakan bersama oleh beberapa wali/anggota keluarga sesuai data sekolah.
- Import siswa menerima kolom email_siswa (alias email_student) dan email_wali (alias guardian_email). Email dinormalisasi menjadi huruf kecil dan format yang tidak valid ditolak per baris.
- Saat import memperbarui data yang sudah ada, email lama tetap dipertahankan jika kolom email pada file kosong.
- Import mewajibkan email untuk record siswa baru dan wali baru. Record lama tetap dapat diperbarui tanpa menghapus email yang sudah ada; data historis yang belum memiliki email harus dilengkapi sebelum aktivasi Portal. Aktivasi dan pemulihan akun wajib mensyaratkan email yang valid serta dapat diakses.
- Untuk siswa yang belum memiliki email pribadi, sekolah perlu menyediakan alamat yang dapat diakses siswa. Jangan mengisi email wali sebagai email siswa secara otomatis.
