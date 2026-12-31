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

## Aktivasi aman Portal Wali

- Endpoint ringkasan Portal tidak lagi menerima nomor HP/email sebagai bukti akses. Ringkasan hanya dapat diambil menggunakan token sesi Portal hasil verifikasi OTP.
- Operator Sekolah dengan permission pengelolaan data akademik dapat membuat kode aktivasi secara massal melalui menu Opsek → Lainnya → Aktivasi Portal Wali. Kode disimpan dalam bentuk hash, berlaku 90 hari, dan hanya nilai kode yang ditampilkan pada hasil pembuatan. Hasil dapat disalin atau dicetak; daftar kode harus dibagikan secara privat dan disimpan dengan aman.
- Wali memasukkan kode satu kali, lalu menghubungkan Telegram melalui bot sekolah. Tautan Telegram berlaku 15 menit; Telegram yang sama tidak boleh ditautkan ke lebih dari satu wali.
- OTP enam digit dikirim ke Telegram yang telah ditautkan, berlaku lima menit, dibatasi satu permintaan per menit, dan maksimal lima percobaan verifikasi.
- Token sesi Portal disimpan dalam bentuk hash di database dan berlaku delapan jam. OTP tidak mengungkap data wali atau siswa sebelum verifikasi berhasil.
- Pemulihan akses Telegram hanya dapat diproses Operator Sekolah melalui menu Aktivasi Portal Wali setelah wali hadir dan identitasnya diverifikasi langsung. Pencarian hanya menampilkan kontak tersamarkan.
- Saat pemulihan disetujui, Telegram lama diputus, OTP dan sesi Portal lama dicabut, lalu kode aktivasi baru 12 karakter diterbitkan dengan masa berlaku 90 hari. Kode hanya ditampilkan satu kali untuk diserahkan langsung kepada wali.
- Petugas wajib mengisi catatan dasar verifikasi (minimal 10 karakter). Tindakan pemulihan dicatat pada AuditLog dengan aktor, wali yang diproses, status tautan sebelum/sesudah, dan catatan verifikasi. Jangan melakukan pemulihan hanya berdasarkan permintaan melalui telepon, chat, atau kecocokan nomor HP/email.
- Proses aktivasi wali menggunakan webhook Telegram yang sudah dipakai EduFlow; tidak membuat webhook kedua.

## Akses Portal Wali

Halaman `/parent-portal` merupakan halaman publik dan dapat dibuka tanpa login KBM. Autentikasi Portal Wali dilakukan secara terpisah menggunakan kode aktivasi sekolah, pengaitan Telegram, dan OTP Telegram; sesi login KBM tidak boleh mengalihkan atau membatasi halaman ini.

- Tampilan halaman login Portal Wali diseragamkan dengan halaman login KBM: latar, pola visual, header merek, kontrol tema, panel informasi, dan kartu autentikasi responsif. Alur kode aktivasi, Telegram, serta OTP tidak berubah.


## Akses login Portal Siswa

- Portal Siswa memiliki halaman akses tersendiri di `/student-login`; autentikasi tetap menggunakan mekanisme akun EduFlow yang sudah ada dan hanya menerima akun dengan role `siswa`.
- Halaman login Siswa, login KBM (`/login`), dan Portal Orang Tua (`/parent-portal`) menggunakan komponen layout login bersama agar identitas visual konsisten, sedangkan label, konten, dan alur autentikasinya tetap berbeda.
- Landing page menyediakan tautan terpisah untuk Portal Siswa, Portal Orang Tua, dan Login KBM.
