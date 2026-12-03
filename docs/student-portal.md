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
