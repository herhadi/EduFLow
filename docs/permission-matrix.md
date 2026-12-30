# Permission Matrix: Role Dan Capability

EduFlow memakai permission-based RBAC. Role hanya kumpulan permission, bukan logika yang di-hardcode.

## Prinsip

- Jangan memakai `if role === "admin"` dalam business logic.
- Endpoint memakai `@RequirePermissions(...)`.
- Role dapat berubah sesuai kebutuhan sekolah.
- Permission harus merepresentasikan capability, bukan jabatan.

## Role Awal

| Role | Deskripsi |
| --- | --- |
| `root` | Akses semua fitur untuk owner/dev/super admin teknis |
| `super admin` | Super Administrator untuk monitoring sistem, akun, helpdesk, audit, dan recovery sesuai kewenangan |
| `operator_sekolah` | Operator akademik dan konfigurasi operasional sekolah |
| `guru` | Guru pengajar |
| `wali_kelas` | Guru dengan tanggung jawab kelas |
| `kepala_sekolah` | Monitoring dan laporan sekolah |
| `tu` | Tata usaha |
| `bk` | Bimbingan konseling |
| `orang_tua` | Wali murid |

## Akses Daftar Akun (di dalam Akun & Akses)

- Endpoint daftar akun aktif (`GET /auth/active-accounts`) hanya dapat diakses role `super admin` dan `operator_sekolah`; data yang ditampilkan mengecualikan akun yang sudah dinonaktifkan (`deletedAt` terisi). Endpoint ini bersifat baca-saja.

Role `super admin` memiliki permission teknis sekolah berikut: `auth.session.manage`, `notification.read`, `notification.manage`, `reporting.read`, `reporting.manage`, `audit.read`, `user.manage`, dan `system.recovery.manage`. Role ini tidak menerima permission KBM seperti `schedule.manage`, `agenda.generate`, `attendance.manage`, atau permission nilai/perangkat ajar. Role `root` merupakan role teknis sistem dan secara eksplisit tidak memperoleh permission Kalender Pendidikan. Pada deployment EduFlow satu sekolah, cakupan admin dibatasi pada instalasi/database sekolah tersebut; database saat ini belum menerapkan multi-tenant lintas sekolah.

## Permission Awal

| Permission | Fungsi |
| --- | --- |
| `auth.session.manage` | Mengelola session sendiri |
| `finance.read` | Membaca jenis biaya, metode pembayaran, tagihan, dan pembayaran; hanya untuk role yang diberi kewenangan keuangan |
| `student-promotion.read` | Membaca rekomendasi kenaikan/kelulusan dan ringkasan pendukung sesuai cakupan role |
| `student-promotion.recommend` | Menyimpan rekomendasi kenaikan/kelulusan untuk kelas binaan |
| `student-promotion.finalize` | Memproses keputusan rapat kenaikan/kelulusan |
| `academic.read` | Membaca data akademik |
| `academic.manage` | Mengelola master data akademik |
| `teaching_journal.read_school` | Membaca jurnal harian guru lintas kelas |
| `class_journal.read_school` | Membaca monitoring dan rekap jurnal kelas lintas kelas |
| `academic-calendar.read` | Membaca kalender pendidikan |
| `academic-calendar.manage` | Mengelola kalender pendidikan |
| `schedule.read` | Membaca jadwal |
| `schedule.manage` | Mengelola jadwal |
| `teaching-plan.read` | Membaca perangkat ajar guru |
| `teaching-plan.manage` | Mengelola Program Tahunan, Program Semester, KKTP, perencanaan pembelajaran, dan buku KBM |
| `teaching-plan.review` | Review, approve, atau minta revisi perangkat ajar |
| `student-grade.read` | Membaca nilai siswa |
| `student-grade.manage` | Mengelola nilai siswa |
| `student-grade.approve` | Approve dan lock nilai semester |
| `agenda.read` | Membaca agenda harian |
| `agenda.generate` | Generate agenda harian |
| `attendance.read` | Membaca presensi |
| `attendance.manage` | Mengisi atau mengoreksi presensi |
| `class-status.read` | Membaca status kelas |
| `class-status.manage` | Mengubah status kelas |
| `notification.read` | Membaca riwayat notifikasi |
| `notification.manage` | Mengelola template dan pengiriman notifikasi |
| `reporting.read` | Membaca laporan |
| `reporting.manage` | Mengelola job atau konfigurasi laporan |
| `audit.read` | Membaca audit trail |
| `user.manage` | Mengelola user, role, dan permission |
| `system.recovery.manage` | Mengelola backup/restore/recovery sistem dan lifecycle objek Cloudflare R2 berdasarkan rentang waktu |

## Matrix Role Ke Permission

| Permission | root | super admin | operator_sekolah | guru | wali_kelas | kepala_sekolah | tu | bk | orang_tua | siswa |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `auth.session.manage` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `finance.read` | ✓ |  | ✓ |  |  |  | ✓ |  |  |
| `student-promotion.read` | ✓ |  | ✓ |  | ✓ | ✓ |  |  |  |
| `student-promotion.recommend` | ✓ |  |  |  | ✓ |  |  |  |  |
| `student-promotion.finalize` | ✓ |  | ✓ |  |  |  |  |  |  |
| `academic.read` | ✓ |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |
| `academic.manage` | ✓ |  | ✓ |  |  |  | ✓ |  |  |
| `academic-calendar.read` |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `academic-calendar.manage` |  |  | ✓ |  |  |  |  |  |  |  |
| `schedule.read` | ✓ |  | ✓ | ✓ | ✓ | ✓ |  |  |  |
| `schedule.manage` | ✓ |  | ✓ |  |  |  |  |  |  |
| `teaching-plan.read` | ✓ |  | ✓ | ✓ | ✓ | ✓ |  |  |  |
| `teaching-plan.manage` | ✓ |  |  | ✓ |  |  |  |  |  |
| `teaching-plan.review` | ✓ |  |  |  |  | ✓ |  |  |  |
| `student-grade.read` | ✓ |  | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |
| `student-grade.manage` | ✓ |  |  | ✓ |  |  |  |  |  |
| `student-grade.approve` | ✓ |  |  |  |  | ✓ |  |  |  |
| `agenda.read` | ✓ |  | ✓ | ✓ | ✓ | ✓ |  |  |  |
| `agenda.generate` | ✓ |  | ✓ |  |  |  |  |  |  |
| `attendance.read` | ✓ |  | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |
| `attendance.manage` | ✓ |  | ✓ | ✓ |  |  |  |  |  |
| `class-status.read` | ✓ |  | ✓ | ✓ | ✓ | ✓ |  | ✓ |  |
| `class-status.manage` | ✓ |  | ✓ | ✓ |  |  |  |  |  |
| `notification.read` | ✓ | ✓ | ✓ |  | ✓ | ✓ | ✓ |  |  |
| `notification.manage` | ✓ | ✓ | ✓ |  |  |  |  |  |  |
| `reporting.read` | ✓ | ✓ | ✓ |  | ✓ | ✓ | ✓ | ✓ |  |
| `reporting.manage` | ✓ | ✓ | ✓ |  |  |  |  |  |  |
| `audit.read` | ✓ | ✓ | ✓ |  |  | ✓ |  |  |  |
| `user.manage` | ✓ | ✓ |  |  |  |  |  |  |  |
| `system.recovery.manage` | ✓ | ✓ |  |  |  |  |  |  |  |

## Scope Data

Permission menentukan capability. Scope data tetap harus dibatasi:

- Guru hanya mengelola agenda yang ditugaskan.
- Guru hanya mengelola perangkat ajar dan nilai untuk kelas/mapel yang diampu.
- Guru mapel belum tentu wali kelas; wali kelas pasti guru mapel dan merupakan penugasan tambahan pada kelas.
- Akun wali kelas tetap memiliki role `guru`, sehingga pekerjaan harian seperti jadwal dan presensi memakai permission guru. Scope wali kelas hanya menambah akses baca kelas binaan.
- Hanya Operator Sekolah yang memiliki `academic-calendar.manage` untuk input, ubah, dan hapus Kaldik.
- Seluruh role selain Root memperoleh `academic-calendar.read` dan melihat Kaldik melalui halaman baca `/kalender-pendidikan`; halaman tersebut tidak menampilkan kontrol pengelolaan.
- Root tidak memperoleh akses Kaldik, termasuk bila permission dari role lain pernah tertaut; backend menolak akses kalender bagi akun yang memegang role Root.
- Operator sekolah mengelola jam pelajaran, jadwal sekolah, dan agenda KBM.
- TU mengelola administrasi master data sekolah dan import data guru/siswa, tanpa kewenangan mengubah kalender, jam pelajaran, jadwal, atau agenda KBM.
- Super Administrator hanya mengelola dukungan teknis EduFlow di tingkat sekolah; namespace `/admin/*` terpisah dari namespace Root `/system/*` dan `/operations`.
- Root adalah role teknis sistem, bukan role pekerjaan harian sekolah; akses Kaldik dikecualikan secara eksplisit.
- Jika akun memiliki role Root, navigasi frontend hanya menampilkan namespace sistem Root; role operasional lain pada akun yang sama tidak membuka namespace sekolah. Ini selaras dengan pembatasan KBM dan Kaldik di backend.
- Wali kelas hanya melihat kelas binaannya.
- Orang tua hanya melihat data anaknya.
- Kepala sekolah dapat melihat laporan seluruh sekolah.
- Operator sekolah dapat mengelola data akademik operasional.

Scope ini diterapkan di query service, bukan di nama role.

## Seed Permission

Seeder awal sebaiknya:

1. membuat semua permission,
2. membuat role awal,
3. menghubungkan role dengan permission sesuai matrix,
4. membuat admin awal dari environment variable,
5. tidak menghapus permission lama secara otomatis.

## Permission Jurnal

Permission jurnal berikut aktif pada katalog dan seeder.

| Permission | Guru | Wali Kelas | Operator Sekolah | TU | Kepala Sekolah |
| --- | --- | --- | --- | --- | --- |
| `teaching_journal.read_own` | ✓ | ✓ |  |  |  |
| `teaching_journal.manage_own` | ✓ | ✓ |  |  |  |
| `teaching_journal.read_school` |  |  |  | ✓ | ✓ |
| `class_journal.read_assigned` |  | ✓ |  |  |  |
| `class_journal.read_school` |  |  |  | ✓ | ✓ |
| `class_journal_note.manage_assigned` |  | ✓ |  |  |  |

Scope harus ditegakkan di service: guru hanya mengelola jurnal agenda yang ditugaskan; wali kelas hanya membaca rekap dan mengelola catatan kelas binaannya; TU/kepala sekolah membaca lintas kelas sesuai permission; Operator Sekolah tidak memiliki akses monitoring jurnal. TU hanya membaca dan merekap, bukan mengubah jurnal guru atau catatan wali kelas. Kepala sekolah tidak otomatis mengedit jurnal guru.

## Pengelolaan Role User

Pengubahan role dilakukan dari halaman `/system/access` dengan dropdown ringkas. Satu akun dapat memiliki lebih dari satu role; role yang sudah terpasang ditampilkan sebagai label dan dapat ditambahkan atau dilepas sebelum disimpan.

- Root dapat mengubah role user dan memberikan seluruh role, termasuk `root`.
- Super Administrator (`super admin`) dapat mengubah role user, tetapi tidak dapat memberikan role `root`.
- Role selain Root dan Super Administrator tidak dapat mengubah role user.
- Sistem harus mempertahankan setidaknya satu akun Root aktif; role Root pada satu-satunya akun Root aktif tidak dapat dilepas.
- Keterangan tugas setiap role ditampilkan satu kali pada bagian informasi role (dapat dibuka/tutup), bukan diulang pada setiap baris user.

Aturan otorisasi tetap ditegakkan di backend; pembatasan pada antarmuka hanya membantu pengalaman pengguna dan bukan pengganti pemeriksaan permission.

## Navigasi Untuk Akun Multi-Role

Menu navigasi akun multi-role menggabungkan tujuan halaman dari seluruh role yang terpasang, bukan memilih satu role lalu mengabaikan role lainnya. Setiap tujuan halaman ditampilkan satu kali berdasarkan tujuan navigasinya. Navbar bawah selalu menyediakan empat slot menu utama dan satu slot **Lainnya**. Urutan daftar gabungan adalah seluruh menu role dengan prioritas tertinggi, dilanjutkan seluruh menu role berikutnya sesuai urutan prioritas, lalu menu global. Empat item pertama menjadi menu utama; sisanya tersedia berurutan di **Lainnya**. Rute yang benar-benar sama hanya ditampilkan satu kali. Halaman khusus tiap role tetap dipertahankan meskipun memiliki alias umum yang mirip, agar rangkaian menu setiap role tidak terpotong.

Preferensi navigasi personal tidak boleh menghilangkan menu default yang seharusnya mengisi empat slot utama. Pada akun multi-role, preferensi lama tidak boleh mengubah urutan blok role: seluruh menu role prioritas tertinggi harus tampil sebelum role berikutnya, dan menu global selalu terakhir. Preferensi personal tetap dapat digunakan pada akun satu role.

Pemeriksaan akses namespace halaman juga harus memeriksa seluruh role akun, bukan hanya role prioritas untuk menentukan dashboard. Permission endpoint tetap menjadi otoritas akses backend. Contoh: akun TU + Super Admin memperoleh menu kerja TU dan menu teknis Super Admin tanpa duplikasi; akun Guru + Wali Kelas menggunakan workspace guru dengan fitur wali kelas.

## Siklus Hidup Akun

- Super Administrator mengelola akun operasional melalui `/admin/access`: tambah, ubah username, edit role, reset password, dan nonaktifkan. UI tidak menyediakan hapus permanen.
- Root mengelola akun sistem melalui bagian pengelolaan akun pada `/system/access`, termasuk mengubah username akun aktif dan melihat akun aktif maupun soft-deleted untuk penghapusan permanen.
- API `DELETE /auth/users/:id` memeriksa role Root di backend; permission `user.manage` saja tidak cukup.
- Penghapusan permanen tetap menjaga histori operasional dan audit: jika relasi historis masih mereferensikan akun, transaksi ditolak dan akun tetap dipertahankan.
- Username hanya dapat diubah oleh Root atau Super Administrator. Backend menormalisasi username menjadi huruf kecil, memvalidasi format 3-50 karakter, memeriksa benturan dengan username maupun email akun lain, dan mencatat perubahan sebelum/sesudah ke Audit Log. Super Administrator tidak dapat mengubah username akun Root.
- Akun Developer dilindungi dari perubahan username, penonaktifan, dan penghapusan permanen; penghapusan Root tetap tunduk pada aturan minimal satu Root aktif.


## Matriks Hak Akses Root (View/Write)

Root mengelola matriks permission melalui halaman **Akses** (`/system/access`), pada bagian **Matriks Hak Akses**. Matriks mengambil role, permission, dan modul aktual dari database; nama role tidak dibuat ulang oleh antarmuka.

- Baris mewakili modul, kolom mewakili role yang tersedia di database.
- Setiap role memiliki dua kontrol berdampingan: **View** untuk membaca/membuka fitur dan **Write** untuk mengubah data atau menjalankan tindakan.
- Write menyiratkan View. Mengaktifkan Write otomatis mengaktifkan View; menonaktifkan View juga menonaktifkan Write.
- Jika suatu modul tidak memiliki permission baca terpisah, kontrol View dapat tidak tersedia; hak tindakan tetap ditampilkan pada Write.
- Perubahan disimpan saat kontrol diubah. Jika penyimpanan gagal, antarmuka mengembalikan nilai sebelumnya dan menampilkan pemberitahuan.
- Kolom Root merupakan referensi tetap dan tidak dapat diubah melalui matriks. Root memperoleh seluruh permission yang terdaftar saat migrasi grant penuh dijalankan.
- Permission yang belum masuk kelompok modul standar tetap ditampilkan sebagai baris terpisah (`other-<permission-key>`), sehingga katalog permission tambahan tidak hilang dari pengelolaan.

Pemetaan modul saat ini meliputi Akun & Sesi, Keuangan, Kenaikan & Kelulusan, Rekomendasi Kenaikan, Keputusan Kenaikan, Data Akademik, Kalender Akademik, Jadwal, Perencanaan Pembelajaran, Nilai Siswa, Izin Siswa, Agenda, Jurnal Mengajar, Jurnal Kelas, Monitoring Jurnal Sekolah, Presensi, Status Kelas, Persuratan, Kop Surat, Notifikasi, Pelaporan, Audit, Persetujuan, dan Pemulihan Sistem. Permission khusus seperti persetujuan, monitoring jurnal lintas sekolah, serta scope jurnal milik sendiri/kelas binaan tetap dipetakan tersendiri; jangan menganggap Write generik menggantikan aturan scope tersebut.

API matriks hanya untuk Root: `GET /api/auth/role-permissions` membaca konfigurasi, sedangkan `PATCH /api/auth/role-permissions` memperbarui assignment permission. Pemeriksaan Root tetap dilakukan di backend. Perubahan assignment permission maupun role menaikkan versi otorisasi user terdampak dan mencabut refresh token aktif; access token dengan versi lama langsung ditolak oleh JWT guard.

### Persistensi Seeder

Seeder tidak lagi menghapus assignment RolePermission hanya karena assignment tersebut tidak ada pada baseline seed. Dengan demikian, pilihan matriks yang disimpan Root tidak terhapus saat proses seeding berikutnya. Seeder tetap dapat menambahkan permission baseline yang memang didefinisikan. Permission baru perlu dimasukkan ke katalog dan baseline seed yang sesuai; migrasi grant penuh hanya mengisi permission yang sudah ada saat migrasi dijalankan.


## Keamanan Endpoint Keuangan dan Sesi

- Seluruh endpoint `/finance/*` memerlukan permission `finance.read`; tidak ada endpoint transaksi keuangan yang dapat diakses publik. Baseline permission diberikan kepada Operator Sekolah dan TU, sementara Root memperoleh gabungan permission baseline.
- Setiap access token memuat `authVersion`. JWT guard membandingkannya dengan versi terkini pada database sehingga token lama langsung tidak berlaku setelah role atau matriks permission akun berubah. Refresh token aktif user terdampak juga dicabut dalam transaksi yang sama.


## Registrasi dan Kenaikan/Kelulusan

- Endpoint `POST /auth/register` bukan lagi endpoint publik. Registrasi akun hanya dapat dilakukan oleh akun yang memiliki permission `user.manage`; endpoint ini tidak digunakan oleh frontend publik.
- Endpoint rekomendasi kenaikan/kelulusan menggunakan permission terpisah untuk baca, rekomendasi wali kelas, dan finalisasi keputusan Operator Sekolah. Pemeriksaan role, penugasan wali kelas, serta cakupan kelas/tahun ajaran tetap diterapkan di controller dan service sebagai lapisan tambahan.
