# Manual Guide Pengguna EduFlow Berdasarkan Role

Dokumen ini merupakan panduan penggunaan EduFlow untuk role:

- Root
- Super Administrator (`super admin`)
- Operator Sekolah
- Tata Usaha (`tu`)
- Guru
- Wali Kelas
- Kepala Sekolah
- Orang Tua/Wali Murid

Super Administrator adalah role baru untuk pengelolaan akses, monitoring sistem, helpdesk, audit, dan backup/recovery sesuai kewenangan. Role ini bukan untuk kegiatan KBM.

Super Administrator menemukan daftar akun di halaman **Akun & Akses**, sedangkan Operator Sekolah membukanya melalui menu **Akun & Akses**. Super Administrator menggunakan satu tabel sebagai pusat daftar dan pengelolaan akun, tanpa daftar pengguna ganda. Tambah akun dan tindakan per akun (ubah role, reset password, nonaktifkan, dan hapus permanen) dibuka melalui modal. Operator Sekolah mendapat tampilan baca/cetak sesuai kewenangannya. Daftar memuat nama, username, email, role, login terakhir, status akun, dan tanggal dibuat; akun terkunci tetap ditampilkan dengan status Terkunci. Preview/cetak menggunakan PrintPreview bersama dengan F4 sebagai ukuran awal, opsi A4, tinggi baris cetak yang konsisten (maksimal dua baris isi), footer tanggal dan nomor halaman, serta opsi Download Excel.

Panduan Bimbingan Konseling (`bk`) dibahas pada panduan role BK.

> Catatan: menu yang tampil mengikuti role dan permission akun. Seorang pengguna hanya dapat melihat data sesuai kewenangan dan cakupan penugasannya.

---

## 1. Panduan Umum Semua Pengguna

### 1.1 Login

1. Buka alamat EduFlow sekolah.
2. Masukkan username atau email.
3. Masukkan password.
4. Tekan **Masuk**.
5. Sistem akan mengarahkan pengguna ke dashboard sesuai role.

Tujuan dashboard setiap role:

| Role | Dashboard |
| --- | --- |
| Root | `/system/dashboard` |
| Operator Sekolah | `/opsek/dashboard` |
| Guru | `/teacher/dashboard` |
| Wali Kelas | `/teacher/dashboard` |
| Kepala Sekolah | `/principal/dashboard` |
| Orang Tua | `/parent/dashboard` |

Jika akun memakai password default, pengguna wajib membuat password baru sebelum melanjutkan.

### 1.2 Lupa Password

1. Pada halaman login, pilih menu lupa password.
2. Masukkan username atau email akun.
3. Kirim permintaan reset.
4. Permintaan akan diterima oleh petugas yang berwenang.
5. Setelah password dikembalikan ke password default, login kembali.
6. Buat password baru saat diminta.

Reset password akan mencabut sesi aktif sebelumnya.

### 1.3 Profil dan Keamanan Akun

Menu **Profil** selalu berada pada bagian paling kanan navigasi utama.

Dari halaman Profil, pengguna dapat:

- melihat identitas akun;
- mengganti foto profil;
- mengganti password;
- mengaktifkan atau mengganti akun Telegram;
- melihat sesi login yang masih aktif;
- keluar dari semua perangkat.

Jangan membagikan password, kode aktivasi Telegram, atau akses perangkat kepada pengguna lain.

### 1.4 Mengaktifkan Telegram

1. Buka **Profil**.
2. Pilih aktivasi Telegram.
3. Sistem membuat token aktivasi dan membuka bot Telegram EduFlow.
4. Jalankan perintah `/start <token>` pada bot.
5. Kembali ke EduFlow dan periksa status Telegram.

Telegram dipakai untuk menerima pengingat atau ringkasan sesuai role. ID Telegram tidak diisi manual oleh operator.

### 1.5 Inbox/Notifikasi

Badge atau titik pada menu **Inbox** menandakan ada notifikasi pribadi yang belum dibaca.

Langkah umum:

1. Buka **Inbox**.
2. Pilih notifikasi yang ingin dibaca.
3. Periksa isi, waktu, dan tindakan yang diminta.
4. Buka fitur terkait apabila notifikasi membutuhkan tindak lanjut.

### 1.6 Ganti Tema

EduFlow mendukung mode terang dan gelap. Preferensi tema tersimpan pada browser yang digunakan.

### 1.7 Akses Ditolak

Jika pengguna membuka alamat milik role lain, sistem akan menampilkan peringatan lalu mengarahkan kembali ke dashboard role pengguna. Hubungi pengelola sistem apabila menu yang seharusnya tersedia tidak muncul.

---

# 2. Manual Guide Super Administrator

## 2.1 Fungsi Super Administrator

Role `super admin` adalah pengelola aplikasi dan support teknis di tingkat sekolah. Role ini menjadi jembatan antara pengguna sekolah dan `root`; Super Admin tidak mengubah infrastruktur global tanpa koordinasi dengan root.

Tanggung jawab utama:

- mengelola akun dan reset password;
- mengatur akses pengguna dan reset password;
- memantau kesehatan aplikasi, queue, worker, dan layanan pendukung;
- menangani bantuan guru/orang tua dan meneruskan insiden ke root;
- menjalankan atau meminta backup/recovery sesuai prosedur;
- membaca audit aktivitas aplikasi.

Menu utama Super Admin tersedia di namespace `/admin/*`. Namespace `/system/*` dan `/operations/*` khusus Root.

## 2.2 Menu Utama Super Admin

- **Akun & Akses** (`/admin/access`): pengelolaan pengguna, role, reset akses, dan daftar akun aktif.
- **Monitoring Sistem** (`/admin/operations`): health check, queue, worker, dan status layanan.
- **Helpdesk** (`/admin/notifications`): notifikasi operasional dan tindak lanjut bantuan pengguna.
- **Audit** (`/admin/audit`): jejak aktivitas aplikasi.
- **Profil** (`/admin/profile`): akun dan keamanan pribadi.

## 2.3 Batas Tanggung Jawab

Super Admin tidak menangani input Dapodik, kalender, penyusunan jadwal, generate agenda, presensi, atau kegiatan KBM. Root tetap memegang keputusan infrastruktur, server, database global, dan recovery tingkat developer.

# 2. Manual Guide Root

## 3.1 Fungsi Root

Root adalah role support teknis dan super admin sistem. Root tidak digunakan untuk pekerjaan akademik harian.

Tanggung jawab utama:

- memeriksa kesehatan sistem;
- memonitor queue dan worker;
- menangani failed job;
- mengelola user, role, dan permission;
- mengelola integrasi Telegram;
- membaca audit trail;
- menjalankan backup dan recovery;
- membantu reset akses pengguna.

## 3.2 Menu Utama Root

- **Sistem**: ringkasan kondisi aplikasi.
- **Ops**: health check, queue, worker, dan failed job.
- **Akses**: user, role, dan permission.
- **Telegram**: konfigurasi webhook bot.
- **Audit**: jejak aktivitas sistem.
- **Inbox**: notifikasi operasional.
- **Profil**: akun dan keamanan pribadi.

## 3.3 Pemeriksaan Sistem Harian

1. Login sebagai Root.
2. Buka **Sistem** atau `/system/dashboard`.
3. Pastikan frontend, backend, database, Redis, worker, dan layanan pendukung terdeteksi normal.
4. Buka **Ops**.
5. Periksa antrean job dan failed job.
6. Periksa Inbox untuk kegagalan penting atau permintaan reset password.
7. Catat dan tindak lanjuti anomali melalui audit atau log operasional.

## 2.4 Menangani Failed Job

1. Buka **Ops**.
2. Pilih antrean atau failed job.
3. Baca jenis job, waktu kegagalan, dan pesan error.
4. Pastikan penyebab awal sudah diperbaiki, misalnya konfigurasi provider atau koneksi layanan.
5. Jalankan retry hanya jika aman.
6. Periksa kembali status job setelah retry.

Jangan melakukan retry berulang tanpa memahami penyebab kegagalan karena dapat menimbulkan pengiriman ganda.

## 2.5 Mengelola User dan Hak Akses

1. Buka **Akses** atau `/system/access`.
2. Cari pengguna berdasarkan nama, username, atau email.
3. Periksa role yang dimiliki.
4. Tambah atau ubah role sesuai tugas resmi pengguna.
5. Pastikan permission tidak melebihi kebutuhan pekerjaan.
6. Simpan perubahan.
7. Minta pengguna login ulang jika perubahan belum terlihat.

Prinsip penting:

- role adalah kumpulan permission;
- berikan akses minimum yang diperlukan;
- jangan memakai akun Root untuk operasional akademik;
- wali kelas tetap harus memiliki role guru;
- perubahan akses penting harus dapat ditelusuri melalui audit.

## 2.6 Reset Password Pengguna

1. Buka **Akses**.
2. Cari pengguna.
3. Pilih tindakan reset password.
4. Konfirmasi reset ke password default.
5. Informasikan kepada pengguna melalui kanal yang aman.
6. Pengguna wajib mengganti password saat login berikutnya.

## 2.7 Mengelola Telegram Webhook

1. Buka **Telegram** atau `/system/telegram`.
2. Periksa apakah konfigurasi bot tersedia.
3. Lihat status webhook.
4. Pasang ulang webhook jika belum aktif atau URL berubah.
5. Gunakan informasi webhook untuk mendiagnosis error.
6. Jangan menampilkan atau membagikan token bot.

## 2.8 Audit Trail

Gunakan menu **Audit** untuk memeriksa:

- perubahan hak akses;
- perubahan data penting;
- tindakan approval;
- revisi jadwal;
- aktivitas recovery;
- tindakan operasional yang perlu ditelusuri.

Gunakan filter waktu, pengguna, atau jenis aksi agar pencarian lebih cepat.

## 2.9 Backup dan Recovery

Sebelum recovery:

1. Pastikan masalah benar-benar membutuhkan pemulihan data.
2. Verifikasi backup yang akan digunakan.
3. Catat waktu, alasan, dan penanggung jawab tindakan.
4. Hindari menjalankan restore saat transaksi sekolah masih aktif.
5. Setelah restore, periksa database, login, agenda, presensi, dan job queue.

Recovery bersifat sensitif dan hanya dilakukan oleh petugas teknis yang memahami dampaknya.

---

# 3. Manual Guide Tata Usaha

## 3.1 Fungsi TU

TU menangani administrasi data sekolah, bukan konfigurasi operasional KBM.

Tanggung jawab TU:
- mengelola master data administratif sekolah sesuai permission;
- menyiapkan dan mengimpor data guru serta siswa;
- memeriksa rekap dan laporan administrasi;
- membantu pembaruan data administratif yang menjadi kewenangannya.

TU tidak mengubah kalender pendidikan, jam pelajaran, jadwal, generate agenda, presensi, maupun konfigurasi KBM. Pengaturan tersebut menjadi kewenangan Operator Sekolah.

## 3.2 Menu Utama TU

- **Home** (`/tu/dashboard`): ringkasan jumlah guru, siswa, rombel, dan mata pelajaran pada tahun ajaran berjalan, beserta checklist administrasi.
- **Master Data** (`/tu/data`): master kelas dan mata pelajaran.
- **Import Data** (`/tu/import-data`): import data guru dan siswa.
- **Laporan** (`/tu/reports`): rekap administrasi.
- **Pesan** dan **Profil**: notifikasi serta pengaturan akun.

### Daftar Siswa Aktif dan Pratinjau Cetak (TU)

1. Pada dashboard TU, klik kartu **Siswa Aktif** untuk membuka daftar.
2. Daftar ditampilkan dalam kelompok kelas; pada desktop gunakan grid empat kolom, sedangkan layar kecil menyesuaikan jumlah kolom.
3. Gunakan pencarian nama atau NIS untuk menyaring daftar. Ringkasan hanya mengambil siswa aktif dengan enrollment aktif pada tahun ajaran berjalan.
4. Panel **Pratinjau Cetak** berada di sisi kanan. Periksa navigasi halaman, misalnya **Halaman 1/5**, sebelum mencetak.
5. Kertas cetak menggunakan ukuran F4 (210 × 330 mm). Tombol **Cetak** membuka dialog cetak browser; pastikan skala 100% dan matikan header/footer browser bila diperlukan.

Komponen pratinjau cetak dibuat generik di `components/print/print-preview.tsx` agar dapat dipakai ulang oleh modul laporan atau daftar lain dengan mengirimkan kumpulan halaman.


## 3.3 Import Data

1. Buka menu **Import Data**.
2. Pilih Guru atau Siswa.
3. Siapkan file Excel sesuai template kolom.
4. Periksa format dan hasil validasi.
5. Jalankan import dan tinjau ringkasan created, updated, skipped, serta error.

Import hanya tersedia bagi pengguna yang memiliki permission `academic.manage`. Akses ini tidak memberikan hak mengubah jadwal atau kalender pendidikan.

# 4. Manual Guide Operator Sekolah

## 3.1 Fungsi Operator Sekolah

Operator Sekolah mengelola konfigurasi dan operasional akademik, meliputi:

- tahun ajaran dan semester;
- kelas atau rombongan belajar;
- mata pelajaran;
- data guru dan siswa;
- penugasan guru;
- wali kelas;
- kalender pendidikan;
- jam pelajaran;
- jadwal sekolah;
- generate agenda harian;
- monitoring kesiapan operasional;
- Notification Center operasional.

## 3.2 Menu Utama Operator

- **Beranda**: kesiapan data dan operasional akademik.
- **Master**: pusat data administrasi akademik.
- **Jadwal**: susunan jadwal dan generate agenda.
- **Inbox**: notifikasi pribadi dan operasional.
- **Profil**: akun dan preferensi.

Route penting:

| Halaman | Fungsi |
| --- | --- |
| `/opsek/data` | Menu utama master administrasi |
| `/opsek/guru` | Data guru, akun, role, penugasan, mapel, dan wali kelas |
| `/opsek/akademik` | Tahun ajaran, kelas, mapel, dan jam pelajaran |
| `/opsek/akademik/kalender` | Kalender pendidikan |
| `/opsek/schedules` | Jadwal sekolah dan generate agenda |
| `/opsek/import-data` | Import Guru.xlsx dan Siswa.xlsx |

## 3.3 Urutan Setup Tahun Ajaran

Lakukan konfigurasi dalam urutan berikut:

1. Buat atau pilih tahun ajaran.
2. Pastikan semester Ganjil dan Genap tersedia.
3. Buat atau salin master kelas.
4. Atur jam pelajaran dan kegiatan tetap.
5. Atur kalender pendidikan.
6. Tambahkan mata pelajaran.
7. Import atau lengkapi data guru dan siswa.
8. Hubungkan guru dengan akun login.
9. Atur status penugasan dan mapel ampu guru.
10. Tetapkan wali kelas.
11. Susun jadwal.
12. Periksa konflik dan kelengkapan jadwal.
13. Generate agenda harian.

## 3.4 Mengelola Tahun Ajaran dan Semester

1. Buka **Master** → area akademik.
2. Pilih pengelolaan tahun ajaran.
3. Masukkan format berurutan, misalnya `2026/2027`.
4. Simpan.
5. Pastikan semester Ganjil dan Genap dibuat oleh sistem.

Tahun ajaran baru tidak otomatis menyalin jadwal, agenda, presensi, atau penugasan guru lama.

Gunakan **Salin Master Tahun Ajaran** jika ingin menyalin:

- kelas;
- susunan jam pelajaran;
- aktivitas slot.

Setelah menyalin master, jadwal dan penugasan guru tetap harus disiapkan untuk tahun ajaran baru.

## 3.5 Mengelola Kelas

1. Buka `/opsek/akademik`.
2. Pilih tahun ajaran.
3. Tambahkan tingkat dan rombel yang diperlukan.
4. Simpan.
5. Pastikan urutan kelas tampil VII, VIII, IX kemudian A, B, C, dan seterusnya.

Kelas tidak dapat dihapus jika sudah memiliki siswa, histori enrollment, jadwal, atau agenda.

## 3.6 Mengelola Mata Pelajaran

1. Buka `/opsek/akademik`.
2. Tambahkan mata pelajaran nasional atau muatan lokal.
3. Simpan.
4. Hubungkan mata pelajaran dengan guru melalui halaman manajemen guru.

Mata pelajaran yang sudah dipakai jadwal atau agenda tidak dapat dihapus.

## 3.7 Mengelola Jam Pelajaran

1. Buka `/opsek/akademik`.
2. Pilih tahun ajaran.
3. Buka area jam pelajaran.
4. Tambahkan nomor jam, waktu mulai, waktu selesai, dan jenis slot.
5. Tentukan apakah slot dapat digunakan untuk jadwal pelajaran.
6. Simpan.

Kegiatan tetap seperti Upacara, Senam, Istirahat, atau Sholat Berjamaah dapat dibuat sebagai slot non-pelajaran.

Slot yang sudah dipakai tidak dapat dihapus agar histori tetap aman.

## 3.8 Mengelola Kalender Pendidikan

1. Buka `/opsek/akademik/kalender`.
2. Pilih tahun ajaran.
3. Tambahkan event seperti libur, ujian, asesmen, kegiatan sekolah, atau hari non-KBM.
4. Isi judul dan rentang tanggal.
5. Aktifkan **Blokir pembuatan agenda** untuk tanggal tanpa pembelajaran reguler.
6. Simpan.

Perubahan kalender tidak otomatis menghapus agenda yang sudah dibuat. Periksa agenda bila kalender diubah setelah proses generate.

Untuk kegiatan **Upacara**, cukup masukkan event dengan judul yang memuat kata “Upacara” pada tanggal pelaksanaannya. Saat generate agenda, sistem otomatis menerapkan pergeseran tetap pada minggu tersebut: jadwal Senin bergeser satu jam pelajaran lebih awal dan jadwal Kamis satu jam pelajaran lebih akhir. Tidak perlu mengatur hari asal atau tujuan. Agenda Senin pada jam ke-1 dilewati karena tidak ada jam ke-0.

Pengaturan **Apel Pagi** berada pada halaman Kalender Pendidikan di bawah pilihan tahun ajaran. Operator dapat mengaktifkan atau menonaktifkannya serta mengatur waktu mulai dan selesai. Jika aktif, agenda pada tanggal tanpa upacara digeser sebesar durasi apel; misalnya apel 06.50–07.10 menggeser seluruh waktu pelajaran 20 menit. Pada tanggal upacara, pergeseran apel tidak diterapkan. Aturan berlaku saat agenda digenerate; agenda yang sudah ada tidak otomatis diganti.

## 3.9 Import Data Guru dan Siswa

1. Buka `/opsek/import-data`.
2. Pilih jenis data Guru atau Siswa.
3. Gunakan file dengan struktur template yang ditentukan.
4. Unggah file Excel.
5. Periksa hasil validasi.
6. Koreksi data yang ditolak.
7. Jalankan import.
8. Periksa kembali data hasil import.

Import massal hanya untuk `Guru.xlsx` dan `Siswa.xlsx`. Kelas, mata pelajaran, role, mapel ampu, wali kelas, dan jadwal diatur melalui aplikasi agar dapat diaudit.

## 3.10 Membuat atau Melengkapi Akun Guru

1. Buka `/opsek/guru`.
2. Pilih guru atau tambahkan data guru baru.
3. Lengkapi nama, NIP, NUPTK, nomor HP, email, dan foto jika tersedia.
4. Isi username atau email untuk login.
5. Pilih role guru.
6. Pilih tahun ajaran penugasan.
7. Tentukan status penugasan.
8. Pilih mata pelajaran yang diampu.
9. Bila menjadi wali kelas, pilih kelas binaan.
10. Simpan.

Aturan:

- wali kelas harus tetap memiliki role guru;
- satu guru dapat mengampu lebih dari satu mata pelajaran;
- mapel ampu menentukan mata pelajaran yang boleh ditugaskan;
- jadwal menentukan kelas dan jam mengajar sebenarnya;
- Telegram diaktifkan sendiri oleh pengguna melalui Profil.

## 3.11 Menyusun Jadwal

1. Buka `/opsek/schedules`.
2. Pilih tahun ajaran dan semester.
3. Pilih guru beserta mata pelajarannya.
4. Pilih tingkat kelas.
5. Pilih hari.
6. Klik slot jam yang akan digunakan.
7. Pilih satu atau beberapa rombel untuk setiap slot.
8. Simpan jadwal.

Sistem akan menolak bentrok guru atau bentrok kelas.

Gunakan tabel jadwal untuk:

- memilih kelas;
- melihat kondisi jadwal pada tanggal tertentu;
- memfilter hari;
- mengedit jadwal;
- membuat revisi dengan tanggal mulai berlaku;
- mengisi alasan revisi;
- melihat atau membatalkan histori revisi.

## 3.12 Pergeseran Jadwal Upacara dan Apel Pagi

Kaldik tahunan menjadi acuan kegiatan khusus saat Operator melakukan generate agenda. Untuk upacara, pilih **Upacara Hari Nasional** pada dropdown **Jenis kegiatan**, lalu isi nama kegiatan dan tanggal pelaksanaan. Sistem menggunakan jenis kegiatan ini sebagai penanda resmi sehingga tidak bergantung pada ejaan nama kegiatan. Hari pelaksanaan dibaca langsung dari tanggal yang dipilih; tidak perlu memilih hari asal atau hari tujuan.

### Aturan upacara

- Jika upacara ditandai pada hari selain Senin, jadwal Senin pada minggu tersebut bergeser satu nomor jam lebih awal dan jadwal pada hari upacara bergeser satu nomor jam lebih lambat.
- Hari tujuan tidak dikunci ke Kamis; bisa Selasa, Rabu, Kamis, Jumat, Sabtu, atau hari lain yang ditandai di Kaldik.
- Jika pergeseran Senin menghasilkan jam ke-0, agenda jam pelajaran pertama dilewati; sistem tidak membuat nomor jam ke-0.
- Jika upacara tetap pada hari Senin, tidak ada pergeseran antarhari.
- Hari lain tetap mengikuti jadwal normal, kecuali ada konfigurasi apel pagi.
- Upacara Hari Nasional harus dicatat sebagai kegiatan satu tanggal. Sistem otomatis membuatnya tidak memblokir agenda pelajaran.

### Mengatur apel pagi

1. Buka **Master → Kalender Pendidikan** melalui `/opsek/akademik/kalender`.
2. Pilih tahun ajaran.
3. Pada panel **Apel Pagi**, aktifkan opsi jika sekolah melaksanakan apel rutin.
4. Atur waktu mulai dan selesai sesuai kebijakan sekolah, misalnya 06.50–07.10.
5. Simpan pengaturan.

Jika apel pagi aktif, seluruh waktu pelajaran pada tanggal tanpa upacara digeser sesuai durasi apel. Contohnya, apel 06.50–07.10 memiliki durasi 20 menit sehingga jam pelajaran 07.00–07.35 menjadi 07.20–07.55. Pada tanggal upacara, pergeseran apel tidak diterapkan.

### Saat generate agenda

1. Pastikan Kaldik dan konfigurasi apel pagi untuk tahun ajaran sudah benar.
2. Buka `/opsek/schedules`.
3. Pilih kelas atau semua kelas, lalu tentukan rentang tanggal.
4. Jalankan **Generate Agenda**.

Sistem membaca Kaldik dan pengaturan apel pagi untuk menghitung waktu agenda secara otomatis. Aturan ini diterapkan ketika agenda dibuat; mengubah Kaldik atau pengaturan apel setelah agenda terbentuk tidak otomatis mengganti agenda yang sudah ada. Generate ulang tidak boleh dilakukan sembarangan jika agenda sudah memiliki presensi atau aktivitas pembelajaran.

## 3.13 Generate Agenda Harian

1. Buka `/opsek/schedules`.
2. Pilih kelas atau gunakan opsi semua kelas VII–IX.
3. Isi tanggal mulai dan tanggal selesai.
4. Pastikan kalender pendidikan sudah benar.
5. Klik **Generate Agenda Kelas** atau **Generate Semua Kelas VII-IX**.
6. Periksa hasil generate dan tanggal yang dilewati.

Agenda tidak dibuat pada tanggal yang diblokir oleh kalender pendidikan.

## 3.14 Checklist Sebelum KBM

Sebelum kegiatan belajar berjalan, pastikan:

- tahun ajaran dan semester benar;
- kelas tersedia;
- siswa sudah terdaftar pada kelas;
- guru aktif memiliki mapel ampu;
- wali kelas sudah ditetapkan;
- slot jam sekolah lengkap;
- kalender pendidikan lengkap;
- jadwal tidak bentrok;
- agenda harian sudah dibuat;
- akun guru dapat login;
- Telegram pengguna penting sudah aktif.

## 3.15 Monitoring dan Notification Center

Operator dapat memeriksa:

- pengiriman notifikasi;
- status pending, terkirim, atau gagal;
- job operasional;
- kebutuhan retry;
- notifikasi presensi atau agenda yang belum selesai.

Sebelum retry, pastikan kegagalan tidak disebabkan oleh data penerima yang salah atau provider yang masih bermasalah.

## 3.16 Perintah Telegram Operator

Setelah Telegram aktif, operator dapat menggunakan:

- `/kbm` atau `/today` untuk ringkasan KBM hari ini;
- `/review` untuk melihat antrean perangkat ajar dan nilai yang menunggu review.

Perintah ini bersifat on-demand dan tidak menambah badge Inbox.

---

# 4. Manual Guide Guru

## 4.1 Fungsi Guru

Guru menggunakan EduFlow untuk:

- melihat agenda dan jadwal pribadi;
- menerima reminder sebelum kelas;
- membuka kelas;
- mengisi dan submit presensi;
- menindaklanjuti permintaan koreksi;
- mengelola perangkat ajar;
- mengelola nilai siswa;
- membaca notifikasi pribadi.

Guru hanya dapat mengakses kelas dan mata pelajaran yang ditugaskan kepadanya.

## 4.2 Menu Utama Guru

- **Hari Ini**: agenda dan prioritas hari berjalan.
- **Jadwal**: jadwal mengajar pribadi.
- **Presensi**: membuka kelas dan mengisi presensi.
- **Inbox**: reminder, koreksi, dan keputusan review.
- **Profil**: akun, password, Telegram, foto, dan sesi.

## 4.3 Melihat Agenda Hari Ini

1. Login sebagai Guru.
2. Buka **Hari Ini**.
3. Periksa kelas, mata pelajaran, jam mulai, dan status agenda.
4. Pilih agenda yang akan dilaksanakan.
5. Perhatikan reminder atau peringatan presensi yang belum selesai.

## 4.4 Melihat Jadwal Pribadi

1. Buka **Jadwal** atau `/teacher/schedules`.
2. Pilih hari atau periode jika filter tersedia.
3. Periksa kelas, mata pelajaran, dan jam mengajar.
4. Gunakan jadwal yang tampil sebagai acuan karena sistem sudah memperhitungkan revisi jadwal yang berlaku.

Guru tidak dapat mengubah jadwal sekolah dari halaman ini. Laporkan kesalahan kepada Operator Sekolah.

## 4.5 Alur Presensi Kelas

Alur normal:

```text
Reminder diterima
  -> Guru membuka agenda kelas
  -> Presensi dibuat/dibuka
  -> Guru mengisi status siswa
  -> Guru memeriksa data
  -> Guru submit
  -> Ringkasan diproses sistem
```

Langkah penggunaan:

1. Buka **Presensi** atau `/teacher/attendance`.
2. Pilih agenda kelas yang sedang berlangsung.
3. Tekan tombol untuk membuka kelas atau memulai presensi.
4. Periksa daftar siswa.
5. Isi status setiap siswa sesuai kondisi sebenarnya.
6. Tambahkan catatan jika diperlukan.
7. Pastikan tidak ada siswa yang terlewat.
8. Tekan **Submit**.
9. Periksa konfirmasi bahwa presensi berhasil dikirim.

Jangan submit data perkiraan. Koreksi harus mengikuti alur koreksi agar perubahan tercatat.

## 4.6 Menangani Permintaan Koreksi Presensi

1. Buka **Inbox**.
2. Pilih notifikasi permintaan koreksi.
3. Baca alasan dan bagian yang harus diperbaiki.
4. Buka presensi terkait.
5. Perbaiki data sesuai kondisi sebenarnya.
6. Isi catatan koreksi bila diminta.
7. Submit ulang.
8. Periksa status terbaru.

## 4.7 Perangkat Ajar

Perangkat ajar dapat meliputi:

- Program Tahunan;
- Program Semester;
- KKTP;
- Perencanaan Pembelajaran;
- buku atau referensi KBM.

Alur umum:

```text
Guru membuat atau mengunggah dokumen
  -> Draft
  -> Guru submit
  -> Kepala Sekolah review
  -> Disetujui atau diminta revisi
  -> Jika revisi, guru memperbaiki dan submit ulang
```

Langkah penggunaan:

1. Buka area perangkat ajar dari dashboard Guru.
2. Pilih tahun ajaran, semester, dan mata pelajaran.
3. Buat atau unggah dokumen.
4. Simpan sebagai Draft jika belum selesai.
5. Periksa kelengkapan dokumen.
6. Submit untuk review.
7. Pantau status melalui halaman perangkat ajar atau Inbox.
8. Bila diminta revisi, baca catatan Kepala Sekolah, perbaiki, lalu submit ulang.

## 4.8 Mengelola Nilai Siswa

1. Buka area Penilaian.
2. Pilih kelas, mata pelajaran, semester, dan komponen penilaian.
3. Masukkan nilai siswa.
4. Simpan sebagai Draft jika belum lengkap.
5. Periksa kembali nilai dan siswa yang belum terisi.
6. Submit sesuai alur yang tersedia.
7. Pantau hasil review atau permintaan revisi di Inbox.
8. Gunakan tombol **Preview Bulanan** atau **Preview Semester** untuk memeriksa rekap nilai kelas/mapel yang sedang dipilih.
9. Jika preview sudah sesuai, klik **Download Excel**.

Guru hanya dapat mengelola nilai pada kelas dan mata pelajaran yang diampu.

File Excel nilai harian berisi sheet `Rekap`, `Komponen`, dan `Catatan` agar daftar siswa tetap ringkas tetapi detail komponen serta nilai yang belum lengkap tetap terlihat.

Nilai yang sudah disetujui dan dikunci tidak dapat diubah melalui proses biasa.

## 4.9 Notifikasi Guru

Inbox Guru dapat berisi:

- reminder sebelum kelas;
- presensi belum disubmit;
- permintaan koreksi presensi;
- perangkat ajar diminta revisi atau disetujui;
- nilai diminta revisi atau disetujui;
- pengumuman akademik.

Guru tidak dapat melihat log pengiriman seluruh sekolah, data penerima lain, status provider global, failed job, atau tombol retry queue.

## 4.10 Rutinitas Harian Guru

Sebelum mengajar:

1. Periksa **Hari Ini** dan **Inbox**.
2. Pastikan jadwal dan ruang kelas benar.
3. Siapkan materi dan perangkat ajar.

Saat pelajaran:

1. Buka agenda kelas.
2. Mulai kelas dan isi presensi.
3. Lengkapi catatan kegiatan jika tersedia.

Setelah pelajaran:

1. Periksa kembali presensi.
2. Submit presensi.
3. Pastikan tidak ada agenda yang tertinggal.
4. Tindak lanjuti notifikasi koreksi atau review.

---

# 5. Manual Guide Wali Kelas

## 5.1 Fungsi Wali Kelas

Wali Kelas adalah tugas tambahan seorang Guru. Akun Wali Kelas tetap menggunakan pekerjaan harian Guru, dengan tambahan akses baca dan monitoring kelas binaan.

Wali Kelas dapat:

- menjalankan seluruh pekerjaan Guru sesuai penugasan mengajar;
- melihat siswa kelas binaan;
- memantau presensi kelas binaan;
- melihat ringkasan akademik siswa;
- menindaklanjuti masalah kelas;
- membaca laporan dan notifikasi yang terkait kelas binaan.

## 5.2 Menu Utama Wali Kelas

- **Hari Ini**
- **Jadwal**
- **Presensi**
- **Binaan**
- **Inbox**
- **Profil**

Menu **Binaan** mengarah ke `/homeroom/students`.

## 5.3 Melihat Kelas Binaan

1. Buka **Binaan**.
2. Periksa identitas kelas dan tahun ajaran.
3. Lihat daftar siswa aktif.
4. Pilih siswa untuk melihat ringkasan yang tersedia.
5. Gunakan data hanya untuk kepentingan pembinaan kelas.

Wali Kelas hanya dapat melihat kelas yang secara resmi ditetapkan kepadanya.

## 5.4 Monitoring Presensi Kelas

1. Buka **Binaan**.
2. Pilih ringkasan presensi.
3. Periksa siswa yang sering tidak hadir, terlambat, atau memiliki catatan.
4. Pastikan data berasal dari presensi yang sudah disubmit.
5. Lakukan tindak lanjut sesuai kebijakan sekolah.
6. Koordinasikan koreksi data dengan Guru pengampu atau Operator jika ditemukan kesalahan.

Wali Kelas tidak mengubah presensi mata pelajaran yang bukan tanggung jawabnya tanpa alur yang sah.

## 5.5 Monitoring Nilai dan Perkembangan Siswa

1. Pilih siswa pada kelas binaan.
2. Buka ringkasan nilai atau laporan akademik.
3. Periksa kelengkapan nilai tiap mata pelajaran.
4. Identifikasi siswa yang memerlukan tindak lanjut.
5. Koordinasikan dengan Guru mata pelajaran.
6. Gunakan laporan sebagai bahan komunikasi dengan orang tua.

## 5.6 Tindak Lanjut Kelas

Gunakan informasi kelas binaan untuk:

- memastikan presensi lengkap;
- mengingatkan siswa terkait kehadiran;
- mengoordinasikan nilai yang belum lengkap;
- menyampaikan informasi akademik;
- menindaklanjuti kendala kelas;
- menyiapkan ringkasan untuk rapat atau komunikasi orang tua.

Jaga kerahasiaan data siswa dan hindari membagikan laporan melalui kanal yang tidak resmi.

## 5.7 Pekerjaan Mengajar

Untuk pekerjaan mengajar, Wali Kelas mengikuti panduan Guru:

- melihat jadwal pribadi;
- membuka kelas;
- mengisi presensi;
- mengelola perangkat ajar;
- mengelola nilai;
- menindaklanjuti Inbox.

Status sebagai Wali Kelas tidak membatasi kelas lain yang memang diajar berdasarkan jadwal.

---

# 6. Manual Guide Kepala Sekolah

## 6.1 Fungsi Kepala Sekolah

Kepala Sekolah menggunakan EduFlow untuk monitoring, review, approval, dan pengambilan keputusan.

Tanggung jawab utama:

- memonitor pelaksanaan KBM;
- melihat kelas kosong dan presensi belum submit;
- memeriksa kendala dan guru pengganti;
- mereview perangkat ajar;
- menyetujui atau meminta revisi nilai semester;
- memonitor performa guru;
- melihat laporan sekolah;
- membaca audit supervisi;
- menerima notifikasi keputusan penting.

## 6.2 Menu Kepala Sekolah

Navigasi utama:
- **Beranda**: prioritas dan ringkasan kondisi sekolah.
- **KBM**: monitoring pelaksanaan pembelajaran harian.
- **Performa Guru**: monitoring kinerja operasional guru dan Pusat Supervisi.
- **Persetujuan Surat**: keputusan atas surat keluar yang diajukan TU.

Menu Lainnya:
- **Pesan**: inbox dan notifikasi Kepala Sekolah.
- **Monitoring Siswa**: presensi, kondisi siswa, dan ringkasan nilai harian.
- **Review Perangkat Ajar**: antrean perangkat ajar yang benar-benar diajukan guru.
- **Laporan dan Export**: unduh rekap operasional Excel/PDF.
- **Jurnal Kelas**: membaca jurnal lintas kelas.
- **Jejak Aktivitas**: menelusuri aktivitas dan keputusan yang tercatat.
- **Profil**: pengaturan profil akun.

| Halaman | Fungsi |
| --- | --- |
| `/principal/dashboard` | Beranda dan prioritas |
| `/principal/kbm` | Monitoring KBM harian |
| `/principal/teacher-performance` | Performa guru dan Pusat Supervisi |
| `/principal/persuratan` | Persetujuan surat keluar |
| `/principal/student-reports` | Monitoring presensi, kondisi, dan nilai siswa |
| `/principal/review` | Review perangkat ajar yang diajukan |
| `/principal/journals` | Membaca jurnal kelas lintas kelas |
| `/principal/exports` | Unduh laporan Excel/PDF |
| `/principal/audit` | Jejak aktivitas dan keputusan |
| `/principal/notifications` | Inbox Kepala Sekolah |

## 6.3 Pemeriksaan Dashboard Harian

1. Login sebagai Kepala Sekolah.
2. Buka **Beranda**.
3. Periksa prioritas dengan urutan:
   - kelas kosong;
   - presensi belum disubmit;
   - kendala KBM;
   - checklist yang belum lengkap;
   - kebutuhan guru pengganti.
4. Buka item prioritas untuk melihat detail.
5. Tindak lanjuti melalui pihak yang bertanggung jawab.
6. Setelah prioritas aman, periksa statistik pendukung.

## 6.4 Monitoring KBM

1. Buka `/principal/kbm`.
2. Pilih tanggal bila diperlukan.
3. Periksa status kelas dan agenda.
4. Identifikasi kelas kosong, agenda belum dibuka, atau presensi belum submit.
5. Periksa catatan kendala dan guru pengganti.
6. Koordinasikan tindak lanjut dengan Operator atau Guru.

## 6.5 Review Perangkat Ajar

1. Buka **Review Perangkat Ajar** atau `/principal/review`.
2. Pilih dokumen berstatus menunggu review.
3. Periksa guru, mata pelajaran, tahun ajaran, dan jenis dokumen.
4. Baca atau unduh dokumen.
5. Nilai kelengkapan dan kesesuaian.
6. Pilih salah satu tindakan:
   - **Approve/Setujui** bila layak;
   - **Minta Revisi** bila perlu perbaikan.
7. Bila meminta revisi, tulis catatan yang spesifik dan dapat ditindaklanjuti.
8. Simpan keputusan.

Guru akan menerima keputusan melalui Inbox.

## 6.6 Monitoring Performa Guru

1. Buka **Performa Guru** atau `/principal/teacher-performance`.
2. Pilih periode.
3. Periksa indikator seperti:
   - pelaksanaan agenda;
   - ketepatan submit presensi;
   - kelengkapan perangkat ajar;
   - status review;
   - kelengkapan nilai;
   - kendala atau tindak lanjut.
4. Buka detail guru jika diperlukan.
5. Gunakan data sebagai bahan supervisi, bukan satu-satunya dasar penilaian.

## 6.7 Laporan Siswa dan Sekolah

1. Buka `/principal/student-reports`.
2. Pilih kelas, siswa, atau periode.
3. Periksa ringkasan presensi dan nilai.
4. Gunakan filter untuk mempersempit laporan.
5. Bila perlu, buka `/principal/exports`.
6. Pilih format Excel atau PDF yang tersedia.
7. Pastikan laporan hanya dibagikan kepada pihak berwenang.

## 6.8 Jejak Aktivitas

1. Buka `/principal/audit`.
2. Filter berdasarkan waktu, guru, atau jenis aktivitas.
3. Periksa histori review, approval, revisi, atau tindak lanjut.
4. Gunakan audit untuk memastikan proses keputusan dapat ditelusuri.

## 6.9 Inbox Kepala Sekolah

Inbox dapat berisi:

- perangkat ajar menunggu persetujuan;
- nilai menunggu persetujuan;
- kelas kosong;
- guru belum submit presensi;
- koreksi presensi penting;
- penugasan guru pengganti;
- ringkasan operasional;
- pengumuman akademik.

Kepala Sekolah tidak menangani payload queue, provider global, failed job teknis, atau tombol retry.

## 6.10 Perintah Telegram Kepala Sekolah

Setelah Telegram aktif:

- gunakan `/kbm` atau `/today` untuk ringkasan KBM hari ini;
- gunakan `/review` untuk antrean perangkat ajar dan nilai.

---

# 7. Manual Guide Orang Tua/Wali Murid

## 7.1 Fungsi Orang Tua

Orang Tua menggunakan EduFlow untuk melihat informasi anak yang terhubung dengan akun, seperti:

- ringkasan anak;
- presensi;
- nilai atau laporan akademik yang tersedia;
- riwayat informasi;
- pengumuman sekolah;
- notifikasi pribadi.

Orang Tua hanya dapat melihat data anaknya sendiri.

## 7.2 Menu Utama Orang Tua

- **Anak**: dashboard dan ringkasan anak.
- **Inbox**: notifikasi presensi dan pengumuman.
- **Riwayat**: laporan atau histori yang tersedia.
- **Info**: informasi sekolah.
- **Profil**: akun, password, Telegram, dan sesi.

Route utama:

- `/parent/dashboard`
- `/parent/reports`
- `/parent/info`

## 7.3 Melihat Ringkasan Anak

1. Login sebagai Orang Tua.
2. Buka **Anak**.
3. Pilih anak jika akun terhubung dengan lebih dari satu siswa.
4. Periksa kelas, ringkasan presensi, dan informasi akademik.
5. Buka detail yang diperlukan.

Jika data anak tidak muncul atau salah, hubungi sekolah. Jangan membuat akun lain untuk mencoba mengakses data.

## 7.4 Melihat Presensi

1. Buka **Anak** atau **Riwayat**.
2. Pilih periode.
3. Periksa status kehadiran.
4. Baca catatan jika tersedia.
5. Hubungi Wali Kelas melalui kanal resmi sekolah apabila ada data yang perlu diklarifikasi.

Orang Tua tidak dapat mengubah presensi secara langsung.

## 7.5 Melihat Nilai atau Laporan

1. Buka **Riwayat** atau `/parent/reports`.
2. Pilih anak dan periode.
3. Periksa nilai atau ringkasan yang sudah tersedia.
4. Gunakan informasi sebagai bahan pendampingan belajar.
5. Hubungi Guru/Wali Kelas melalui prosedur sekolah bila membutuhkan penjelasan.

Nilai yang masih Draft atau belum dipublikasikan mungkin belum muncul.

## 7.6 Inbox Orang Tua

Inbox Orang Tua dapat memuat:

- ringkasan presensi anak;
- informasi ketidakhadiran;
- pengumuman akademik;
- informasi sekolah yang ditujukan kepada wali murid.

Notifikasi hanya diterima bila data kontak wali sesuai dengan akun login dan terhubung dengan siswa.

## 7.7 Melihat Informasi Sekolah

1. Buka **Info** atau `/parent/info`.
2. Pilih pengumuman.
3. Periksa tanggal, isi, dan instruksi.
4. Ikuti kanal resmi bila pengumuman memerlukan konfirmasi lanjutan.

## 7.8 Keamanan Data Anak

- Jangan membagikan screenshot nilai atau data pribadi anak secara terbuka.
- Gunakan akun sendiri, bukan akun milik siswa atau wali lain.
- Segera ganti password jika akun diduga digunakan orang lain.
- Gunakan **Keluar dari semua perangkat** melalui Profil bila kehilangan perangkat.

---

# 8. Ringkasan Alur Antar-Role

## 8.1 Alur Persiapan Akademik

```text
Root memastikan sistem dan akses siap
  -> Operator menyiapkan tahun ajaran, kelas, guru, siswa, Kaldik, dan jadwal
  -> Operator generate agenda
  -> Guru melihat agenda dan melaksanakan KBM
```

## 8.2 Alur Presensi

```text
Sistem mengirim reminder Guru
  -> Guru membuka kelas
  -> Guru mengisi presensi
  -> Guru submit
  -> Wali Kelas/Kepala Sekolah memonitor
  -> Orang Tua menerima ringkasan yang ditujukan kepadanya
```

## 8.3 Alur Perangkat Ajar

```text
Guru membuat Draft
  -> Guru submit
  -> Kepala Sekolah review
  -> Approve atau Minta Revisi
  -> Guru menerima notifikasi
  -> Jika revisi, Guru memperbaiki dan submit ulang
```

## 8.4 Alur Nilai

```text
Guru mengisi nilai
  -> Simpan Draft
  -> Submit
  -> Pemeriksaan kelengkapan
  -> Kepala Sekolah approve atau minta revisi
  -> Nilai final dikunci
  -> Laporan tersedia sesuai kewenangan
```

---

# 9. Troubleshooting Pengguna

## 9.1 Tidak Bisa Login

Periksa:

- username atau email benar;
- Caps Lock tidak aktif;
- password sesuai;
- jaringan perangkat tersedia;
- akun belum dinonaktifkan.

Gunakan fitur lupa password jika diperlukan.

## 9.2 Menu Tidak Muncul

Kemungkinan penyebab:

- role belum diberikan;
- permission belum sesuai;
- penugasan tahun ajaran belum dibuat;
- akun perlu login ulang;
- data scope belum terhubung, misalnya guru belum terhubung dengan jadwal atau wali kelas belum ditetapkan.

Hubungi Operator untuk masalah penugasan akademik atau Root untuk masalah akses teknis.

## 9.3 Jadwal Guru Tidak Muncul

Periksa bersama Operator:

- akun login sudah terhubung dengan profil Guru;
- status penugasan aktif;
- mata pelajaran sudah ditetapkan;
- jadwal menggunakan Guru yang benar;
- tahun ajaran dan tanggal efektif revisi sesuai.

## 9.4 Agenda atau Presensi Tidak Tersedia

Periksa:

- agenda sudah digenerate;
- tanggal tidak diblokir Kalender Pendidikan;
- jadwal berlaku pada tanggal tersebut;
- agenda terhubung dengan Guru yang login;
- kelas dan enrollment siswa aktif.

## 9.5 Notifikasi Tidak Masuk Telegram

Periksa:

- Telegram sudah aktif di Profil;
- bot sudah menerima `/start <token>`;
- akun Telegram yang digunakan benar;
- notifikasi memang ditujukan kepada pengguna;
- Root telah memastikan webhook aktif.

## 9.6 Data Salah

Jangan membuat data pengganti untuk menutupi kesalahan. Laporkan kepada role yang berwenang:

- jadwal, kelas, guru, siswa, Kaldik: Operator Sekolah;
- presensi: Guru pengampu melalui alur koreksi;
- kelas binaan: Wali Kelas dan Operator;
- perangkat ajar atau nilai: Guru dan Kepala Sekolah;
- akun, role, permission, atau sistem: Root.

---

# 10. Kontrol dan Kepatuhan

Setiap pengguna wajib:

- memakai akun sendiri;
- menjaga kerahasiaan password;
- mengakses data hanya untuk tugas resmi;
- memeriksa data sebelum submit atau approve;
- menggunakan alur koreksi resmi;
- tidak membagikan data siswa secara sembarangan;
- keluar dari perangkat bersama setelah selesai;
- melaporkan dugaan akses tidak sah.

Seluruh tindakan penting dapat dicatat dalam audit trail sesuai konfigurasi sistem.


## Kaldik — Kalender Pendidikan

1. Pilih tahun ajaran. Kalender selalu disusun dari **Juli sampai Juni**; gunakan tombol panah untuk berpindah bulan.
2. Klik tanggal pada kalender atau tombol **Tambah Kegiatan**. Tanggal yang diklik otomatis menjadi tanggal kegiatan.
3. Pilih jenis kegiatan dan isi nama kegiatan.
4. Pilih pola tanggal: **Satu hari** untuk peringatan, **Rentang** untuk libur beberapa hari, atau **Beberapa tanggal** untuk tanggal tidak berurutan.
5. Isi keterangan dan tentukan apakah kegiatan memblokir pembuatan agenda. **Upacara Hari Nasional** dikenali dari dropdown jenis kegiatan, bukan dari nama yang diketik.
6. Tekan **Simpan Kegiatan**. Untuk mengedit, klik kegiatan di kalender/daftar; untuk menghapus, gunakan tombol **Hapus**.
7. Pengaturan **Apel Pagi** tetap tersedia di sisi kalender dan disimpan per tahun ajaran.

## Jurnal Harian dan Jurnal Kelas (Rancangan)

### Guru — Jurnal Harian
1. Buka **Hari Ini**, lalu pilih agenda mengajar yang benar.
2. Periksa kelas, mapel, waktu, dan agenda.
3. Isi materi; lengkapi tujuan, aktivitas, hasil, refleksi, dan kendala jika relevan.
4. Isi presensi pada alur Presensi yang terpisah.
5. Simpan draft selama dikerjakan, lalu pilih **Kirim Jurnal** setelah materi wajib terisi.
6. Periksa status. Agenda tanpa jurnal tetap ditandai belum diisi.

### Wali Kelas — Jurnal Kelas
1. Buka **Binaan** atau **Jurnal Kelas**, lalu pilih tanggal/periode.
2. Periksa daftar pelajaran, guru, status jurnal, dan ringkasan presensi sesuai akses.
3. Buka detail jurnal untuk membaca materi/catatan.
4. Tambahkan catatan khusus kelas untuk kondisi kelas, kedisiplinan, atau kejadian penting.
5. Catatan wali kelas tidak mengubah jurnal guru mapel.

Operator memantau kelengkapan lintas kelas; kepala sekolah membaca rekap untuk monitoring. Tidak semua jurnal harus menunggu approval kepala sekolah. Ini rancangan UX sampai implementasi dan UAT selesai.


## Mengatur Matriks Hak Akses (Root)

Fitur ini hanya tersedia untuk akun Root. Buka **Akses** (`/system/access`), lalu cari bagian **Matriks Hak Akses** di bawah pengelolaan akun.

1. Periksa nama modul pada kolom paling kiri.
2. Pilih kolom role yang akan diatur.
3. Gunakan **View** untuk memberi hak melihat modul dan **Write** untuk memberi hak mengubah atau menjalankan tindakan.
4. Write otomatis mencakup View. Jika View dimatikan, Write ikut dimatikan.
5. Perubahan disimpan otomatis ketika kontrol diubah. Tunggu notifikasi berhasil/gagal sebelum melanjutkan.
6. Kolom Root bersifat tetap dan tidak dapat diubah dari matriks.

Gunakan prinsip akses minimum: berikan hanya permission yang dibutuhkan oleh tugas role. Hak khusus seperti persetujuan, monitoring jurnal seluruh sekolah, serta jurnal milik sendiri/kelas binaan memiliki permission dan batas scope tersendiri. Mengaktifkan Write pada suatu modul tidak boleh dianggap memperluas scope data di luar penugasan pengguna.

Perubahan hak akses disimpan di database. Sesi yang sedang aktif mungkin masih menggunakan klaim permission dari token lama; jika menu atau akses belum berubah, perbarui sesi dengan login kembali. Jika penyimpanan gagal, periksa notifikasi dan ulangi setelah koneksi pulih.


## 6.11 Batas Kewenangan dan Supervisi Kepala Sekolah

Dashboard Kepala Sekolah mempertahankan monitoring KBM harian sebagai prioritas utama. Ringkasan agenda, kelas kosong, presensi yang belum disubmit, kendala KBM, guru pengganti, dan checklist tetap tersedia. Angka ringkasan berasal dari data operasional yang tercatat; halaman tidak boleh menampilkan angka contoh atau status pengajuan yang tidak berasal dari antrean sebenarnya.

Kepala Sekolah menjalankan fungsi pemantauan, supervisi, evaluasi, pembinaan, dan persetujuan sesuai kewenangan. Hak membaca data lintas sekolah tidak otomatis memberikan hak untuk mengubah data sumber.

Batas peran yang wajib dijaga:

- Guru tetap mengisi agenda pembelajaran, presensi, jurnal mengajar, dan penilaian sesuai penugasannya.
- Wali Kelas mengisi jurnal kelas dan rekomendasi siswa pada kelas binaannya.
- Operator Sekolah mengelola master data, kalender pendidikan, jadwal, dan pemrosesan administratif.
- TU menjalankan administrasi persuratan dan administrasi sekolah sesuai hak aksesnya.
- Kepala Sekolah memantau lintas kelas/guru, mereview perangkat ajar, melakukan persetujuan yang memang tersedia pada alur aplikasi, serta menindaklanjuti hasil supervisi.
- Root dan Super Administrator tidak memperoleh kewenangan KBM hanya karena memiliki akses teknis atau administratif.

Menu pemantauan dan evaluasi pada beranda mengarahkan KS ke halaman yang sudah tersedia: laporan siswa, performa guru, jurnal kelas, persetujuan surat, export laporan, dan audit. Menu tersebut bukan klaim bahwa EduFlow telah memiliki modul program sekolah, anggaran, sarana-prasarana, atau instrumen supervisi formal yang belum diimplementasikan.

Pada halaman Review, hanya antrean perangkat ajar yang benar-benar diajukan guru yang ditampilkan. Persetujuan nilai semester dan tindak lanjut lain tidak boleh ditampilkan sebagai antrean aktif sebelum endpoint, status, dan alur persetujuannya terintegrasi.

Keputusan kenaikan kelas/kelulusan tetap harus mengikuti rapat dewan guru dan prosedur sekolah. Rekomendasi Wali Kelas merupakan bahan pertimbangan; pemrosesan enrollment oleh Operator Sekolah adalah tindakan administratif dan tidak menggantikan keputusan pendidikan yang sah.


### 6.12 Pusat Supervisi Kepala Sekolah

Kepala Sekolah memiliki akses khusus untuk mencatat hasil observasi supervisi pembelajaran dan memantau tindak lanjutnya. Catatan memuat guru yang disupervisi, tanggal, fokus observasi, temuan faktual, rekomendasi atau arahan pembinaan, penanggung jawab, target tindak lanjut, status, serta catatan perkembangan.

Status tindak lanjut terdiri dari:
- Belum ditindaklanjuti.
- Dalam proses.
- Selesai.

Hak akses pencatatan dan pembaruan menggunakan permission principal.supervision.read dan principal.supervision.manage yang diberikan kepada role Kepala Sekolah. Root dan Super Administrator tidak memperoleh kewenangan supervisi pembelajaran melalui fitur ini. Operator Sekolah juga tidak otomatis memperoleh kewenangan mencatat atau mengubah hasil supervisi.

Pusat Supervisi merupakan sarana pencatatan dan pemantauan internal EduFlow. Fitur ini tidak diklaim sebagai pengganti instrumen supervisi akademik resmi, penilaian kinerja formal, atau prosedur pembinaan yang ditetapkan kementerian dan satuan pendidikan. Keputusan pembinaan tetap menjadi tanggung jawab Kepala Sekolah sesuai ketentuan yang berlaku.
