## 2026-12-31 — Pengamanan Aktivasi Portal Wali

- Mengganti akses ringkasan berdasarkan nomor HP/email dengan sesi Portal yang hanya diterbitkan setelah OTP Telegram berhasil diverifikasi.
- Menambahkan kode aktivasi wali massal, penghubung Telegram melalui webhook yang sudah ada, OTP lima menit, batas permintaan dan percobaan, serta sesi Portal delapan jam.
- Kode aktivasi, token penghubung, OTP, dan token sesi disimpan sebagai hash; kode aktivasi berlaku 90 hari dan tautan Telegram 15 menit.

## 2026-12-31 — Persiapan Email Portal Wali dan Siswa

- Menambahkan kolom email unik pada data siswa; email wali menggunakan kolom Guardian.email yang sudah tersedia.
- Import data siswa mendukung email_siswa/email_student dan email_wali/guardian_email, melakukan normalisasi huruf kecil serta validasi format.
- Import mewajibkan email untuk siswa dan wali baru. Email lama dipertahankan ketika file import tidak menyertakan nilai email; data historis yang belum lengkap harus dilengkapi sebelum aktivasi Portal.

## 2026-12-30 — Standardisasi Akses Kenaikan/Kelulusan dan Registrasi

- Endpoint rekomendasi kenaikan/kelulusan memakai permission terpisah untuk membaca, menyimpan rekomendasi wali kelas, dan finalisasi keputusan Operator Sekolah; pemeriksaan role dan scope kelas tetap dipertahankan.
- Endpoint registrasi akun tidak lagi publik dan mensyaratkan permission pengelolaan user karena tidak digunakan oleh frontend publik.

## 2026-12-30 — Konsistensi Akses Namespace Root

- Root hanya dapat membuka namespace sistem Root pada pemeriksaan akses frontend; tidak lagi otomatis lolos ke namespace Guru, Operator, KS, atau role operasional lain.
- Navigasi akun yang memiliki role Root hanya menampilkan menu sistem Root, meskipun terdapat assignment role tambahan. Pembatasan ini menyelaraskan navigasi dengan larangan akses KBM/Kaldik pada backend.

## 2026-12-30 — Konsolidasi Komponen Dashboard
- Menyatukan kartu statistik, prioritas, langkah kerja, dan fokus pada komponen UI reusable yang digunakan dashboard Operator, Kepala Sekolah, BK, dan Guru.
- Menambahkan varian compact/regular, tone warna, serta tautan opsional agar tampilan dan perilaku kartu konsisten.

## 2026-12-30 — Konsistensi konfigurasi timezone backend
- Memusatkan parsing `SCHOOL_TIMEZONE_OFFSET_MINUTES` pada helper bersama yang memvalidasi bilangan bulat dalam rentang UTC−12 hingga UTC+14 dan menggunakan WIB (420 menit) sebagai fallback untuk nilai kosong/tidak valid.
- Menyamakan perhitungan tanggal sekolah pada agenda, kalender, master akademik, presensi, jurnal, audit, portal orang tua, laporan, reminder worker, dan seed UAT.
- Menambahkan pengujian otomatis untuk nilai default, offset valid, UTC, offset negatif, serta konfigurasi yang tidak valid.

## 2026-12-11
- Teacher assessments: collapse optional per-student quiz opportunity exceptions by default so the main quiz editor stays focused.
- Principal student reports: add a semester filter beside the Report Siswa heading, default to the current school year/semester, load only that school year's classes, and use the selected semester date range for the report.

## 2026-12-10 - Penggabungan Jam Mata Pelajaran pada Monitoring Jurnal KS

- Agenda mata pelajaran dan guru yang sama pada jam pelajaran berturut-turut digabung menjadi satu baris dengan rentang waktu dan jumlah JP.
- Materi, status jurnal, dan presensi dari seluruh jam yang digabung tetap dirangkum pada baris tersebut.

## 2026-12-10 - Penyempurnaan Ukuran dan Garis Timeline

- Ukuran penanda waktu Riwayat Aktivitas disamakan dengan Riwayat Login dan Notifikasi.
- Garis timeline dirender pada wadah isi yang mengikuti tinggi seluruh daftar, sehingga tetap tersambung hingga entri paling bawah saat daftar dapat digulir.

## 2026-12-10 - Warna Timeline per Kategori Riwayat

- Timeline Riwayat Aktivitas menggunakan warna biru, Riwayat Login ungu, dan Riwayat Notifikasi jingga.
- Warna diterapkan konsisten pada garis timeline dan penanda waktu tanpa menambahkan card.

## 2026-12-10 - Timeline Semua Kategori Riwayat

- Riwayat Login dan Riwayat Notifikasi mengikuti tampilan timeline tanpa kartu, konsisten dengan Riwayat Aktivitas.
- Penanda waktu dan garis timeline disatukan secara visual; informasi status dan detail tetap tersedia.

## 2026-12-10 - Riwayat Lebih Ringkas

- Menghapus label aksi dan badge status yang berulang pada seluruh kategori riwayat; status tetap ditampilkan sebagai teks ringkas.
- Mengurangi ketebalan huruf, ukuran teks judul, jarak, dan padding agar informasi riwayat lebih padat dibaca.

## 2026-12-10 - Tampilan Timeline Riwayat Aktivitas

- Item riwayat aktivitas ditampilkan tanpa kartu terpisah, dengan satu garis timeline vertikal yang menyambung antaraktivitas.
- Kategori Riwayat Login dan Riwayat Notifikasi tetap dipisahkan seperti sebelumnya.

## 2026-12-10 - Penyajian Riwayat Aktivitas yang Ramah Pengguna

- Riwayat aktivitas menampilkan nama pelaku, bukan UUID akun, untuk pengguna non-Root. Akun yang sudah tidak tersedia ditampilkan sebagai Akun tidak ditemukan; aktivitas otomatis ditandai sebagai Sistem.
- Root tetap dapat melihat UUID pelaku untuk kebutuhan pemeriksaan teknis.
- Nama aktivitas dan jenis data diterjemahkan ke istilah yang mudah dipahami, termasuk persetujuan dan permintaan perbaikan Rencana Mengajar.
- Nama template notifikasi dan kanal pengiriman ditampilkan dengan label yang lebih jelas.

## 2026-12-09 - Evaluasi Akademik Kepala Sekolah

- Menambahkan halaman baca-saja Evaluasi Akademik untuk KS dengan filter tahun ajaran dan semester.
- Menampilkan ringkasan capaian, distribusi nilai, rekap per kelas dan mata pelajaran, serta perbandingan semester dalam satu tahun ajaran berdasarkan penilaian EduFlow berstatus terkirim/dikunci. Nilai dinormalisasi terhadap nilai maksimum dan bobot penilaian.
- Endpoint dibatasi untuk akun yang memiliki role Kepala Sekolah; tidak menyediakan aksi input atau perubahan nilai.
- Data ini bukan data e-Rapor resmi; integrasi/import e-Rapor tetap menjadi tahap terpisah.

## 2026-12-09 — Standar kontras tombol global

- Variant tombol sekunder outline dan ghost memakai latar netral, border tegas, dan teks yang mudah dibaca pada light mode maupun dark mode.
- Tombol tutup dialog bersama memakai ikon X merah tegas dengan kontras yang jelas pada kedua tema.
- Tombol aksi utama/simpan tetap memakai warna utama atau hijau sesuai konteks; tombol danger tetap merah untuk aksi destruktif.
- State hover, focus, dan disabled tetap memiliki pembeda visual yang jelas.


## 2026-12-09
- Mempertegas tombol tutup (X merah tebal) dan tombol Batal pada modal pengaturan navigasi, termasuk peningkatan kontras di dark mode.
## 2026-12-09 — Urutan gabungan menu navbar multi-role

- Navbar menyusun seluruh menu role dari prioritas tertinggi ke terendah, lalu menambahkan menu global di bagian paling akhir.
- Empat menu pertama menjadi menu utama; seluruh menu sisanya tetap tersedia berurutan di Lainnya.
- Hanya rute yang benar-benar identik yang dideduplikasi; halaman khusus tiap role tetap dipertahankan walaupun memiliki alias umum yang mirip.
- Preferensi lama tidak lagi mengacak urutan blok menu pada akun multi-role; urutan role dan menu global mengikuti prioritas sistem. Preferensi personal tetap berlaku pada akun satu role.

## 2026-12-09 — Pemulihan jumlah item navbar multi-role

- Preferensi navigasi lama yang hanya menyimpan Beranda sebagai menu utama kini dinormalisasi dengan melengkapi slot dari menu utama default role prioritas tertinggi. Navbar kembali menampilkan empat menu utama dan satu Lainnya, sementara menu role tambahan tetap berada di Lainnya.

## 2026-12-09 — Konsistensi navbar dan urutan role multi-role

- Menu Beranda untuk role tambahan tidak lagi dapat dipromosikan ke navbar utama oleh preferensi navigasi tersimpan. Beranda role dengan prioritas tertinggi tetap menjadi satu-satunya Beranda di navbar utama; Beranda role berikutnya tetap tersedia di Lainnya mengikuti urutan menu role.
- Urutan role pada sapaan akun dan label role dashboard kini mengikuti prioritas yang sama dengan navigasi: Root, Super Administrator, Operator Sekolah, Kepala Sekolah, Guru, Wali Kelas, TU, BK, Orang Tua, lalu Siswa.

## 2026-12-08 — Indikator proses pratinjau DOCX

- Tombol pratinjau menampilkan spinner dan teks proses selama konversi DOCX berlangsung. Tombol dinonaktifkan sementara untuk mencegah klik berulang yang memicu permintaan konversi ganda.
- Indikator diterapkan pada pratinjau berkas baru, lampiran tersimpan di halaman Guru (termasuk kartu pengajuan dan riwayat), serta review Kepala Sekolah. Tombol berubah menjadi biru selama proses agar status lebih mudah terlihat.

## 2026-12-08 — Perbaikan lapisan dan pratinjau DOCX

- Lapisan dialog pratinjau lampiran disesuaikan ke z-index 130, sedikit di atas header aplikasi (z-index 120), tanpa nilai ekstrem.
- DOCX yang baru dipilih maupun yang sudah tersimpan dapat langsung dipratinjau: backend mengonversinya sementara dengan LibreOffice headless dan mengirim PDF ke browser tanpa mengunggah atau menyimpan hasil konversi secara permanen. File sementara di server dibersihkan setelah konversi.

## 2026-12-08 — Pratinjau lampiran Perangkat Ajar

- Pratinjau lampiran pada halaman Guru → Perangkat Ajar dibuka di panel pratinjau dalam halaman, bukan memicu unduhan atau membuka tab baru.
- Format pratinjau langsung: DOCX, PDF, JPG/JPEG, PNG, dan WebP. DOCX dikonversi sementara menjadi PDF; PDF ditampilkan melalui penampil dokumen, sedangkan gambar ditampilkan dengan ukuran menyesuaikan area pratinjau.
- DOCX, PDF, dan gambar yang baru dipilih dapat dipratinjau sebelum disimpan; konversi DOCX berlangsung sementara di backend.
- Berkas yang baru dipilih maupun lampiran yang sudah tersimpan menggunakan panel pratinjau yang sama.

## 2026-12-07 — Pembatasan hak akses Kalender Pendidikan (Kaldik)

- Pengelolaan input, perubahan, dan penghapusan kegiatan Kaldik dibatasi khusus Operator Sekolah.
- Kalender Pendidikan tersedia dalam mode baca untuk role sekolah non-Root melalui menu Kalender Pendidikan.
- Root dikecualikan dari akses Kaldik; pembatasan diterapkan pada permission backend dan role permission seed/migrasi.
- Halaman baca tidak menampilkan kontrol tambah, ubah, hapus, maupun pengaturan apel pagi.

## 2026-12-04 — Pagination hasil penilaian kuis

- Daftar hasil dan riwayat percobaan siswa pada panel penilaian kuis dibatasi 10 percobaan per halaman.
- Navigasi halaman menampilkan rentang data dan jumlah percobaan, sehingga guru lebih mudah menelusuri hasil tanpa daftar yang terlalu panjang.

## 2026-12-04 — Perbaikan lapisan notifikasi Toast

- Menaikkan lapisan Toast global di atas top header sticky agar notifikasi tidak tertutup header pada halaman seperti Penilaian Guru.

## 2026-12-03 — Penyempurnaan pengecualian kuis per siswa

- Tampilan guru kini mendukung pengaturan jumlah percobaan, waktu mulai, waktu akhir, dan alasan pengecualian untuk setiap siswa.
- Pengecualian tetap dapat diperbarui setelah kuis dipublikasikan, sehingga guru dapat mengatur kuis susulan tanpa mengubah jadwal siswa lain.
- Input tanggal/waktu menggunakan waktu lokal perangkat dan dikirim sebagai timestamp yang konsisten.
- Form pengecualian tidak lagi menampilkan seluruh siswa sekaligus; guru memilih siswa melalui dropdown dan hanya form siswa terpilih yang ditampilkan.
- Daftar kuis siswa menampilkan jadwal efektif yang berlaku untuk siswa tersebut.

## 2026-12-03 — Provisioning akun login siswa untuk Kuis Online

- Menambahkan pratinjau dan aksi eksplisit di Master Administrasi → Akun Login Siswa untuk menyiapkan akun bagi siswa aktif berstatus akademik ACTIVE dengan NIS valid.
- Username menggunakan NIS, role hanya `siswa`, password awal mengikuti `DEFAULT_USER_PASSWORD`, dan relasi akun ke data siswa dibuat dalam satu transaksi.
- Akun tertaut, NIS kosong/tidak valid/duplikat, serta konflik username dilewati dan dilaporkan; akun yang sudah ada tidak ditimpa.
- Menambahkan audit log per akun baru serta dokumentasi endpoint, aturan provisioning, dan alur portal siswa.

## 2026-12-02 — Fondasi data Kuis Online

- Menetapkan mode penilaian `MANUAL` dan `ONLINE` pada komponen `Assessment`; mode manual tetap menjadi default agar alur lama tidak berubah.
- Menambahkan model konfigurasi kuis, soal, opsi, override kesempatan/waktu per siswa, percobaan, dan jawaban. Kebijakan nilai akhir mendukung nilai tertinggi, terakhir, atau pertama.
- Menambahkan relasi akun login opsional pada data siswa sebagai fondasi akses kuis melalui akun masing-masing tanpa membuat kredensial otomatis.
- Menambahkan dokumen rancangan alur, aturan percobaan, integritas jawaban, dan kebutuhan akses siswa pada `docs/quiz-online.md`.

## 2026-11-25 — Penyegaran ringkasan Setup Jadwal dan Jadwal Kelas

- Memperbesar dan mempertegas ringkasan pilihan guru, tahun ajaran, semester, dan kelas dengan highlight yang konsisten pada mode terang maupun gelap.
- Menata ulang panel Jadwal Kelas agar pemilihan rombel, informasi wali kelas, ringkasan jadwal mingguan, filter, dan daftar jadwal lebih rapat serta mudah dipindai.
- Mengurangi padding dan ruang kosong yang tidak perlu tanpa mengubah alur edit, hapus, filter tanggal/hari, maupun generate agenda.

## 2026-11-25 — Perapian navigasi dan filter Setup Jadwal

- Tab Agenda Kelas dan Setup Jadwal tidak lagi menempel saat halaman digulir.
- Ringkasan Guru Terpilih tetap sticky di bawah header saat mengatur jadwal.
- Filter tanggal kondisi dan Filter hari digabung dalam panel tepat di atas tabel jadwal kelas, dengan tata letak responsif dan dukungan dark mode.

## 2026-11-25 — Slot non-pelajaran mengikuti Data Master

- Pada Setup Jadwal, slot non-pelajaran (istirahat, jeda keagamaan, upacara, dan senam) kini hanya ditampilkan sebagai informasi dan tidak dapat diedit atau ditetapkan per rombel.
- Penentuan label kegiatan pada matriks jadwal global mengikuti definisi slot waktu di Data Master, bukan aktivitas per rombel.
- Pemilihan rombel tetap tersedia hanya untuk slot yang dapat diisi jadwal pelajaran.

## 2026-11-25 — Penyempurnaan halaman jadwal global

- Menampilkan keterangan kode guru pada matriks Jadwal Global Sekolah, tidak hanya pada preview cetak.
- Mengembalikan tombol “Kembali ke dashboard” ke header utama halaman dan menghapus tombol duplikat dari card jadwal kelas.
- Merapikan kolom waktu dengan perataan tengah vertikal/horizontal, lebar tetap, dan angka tabular agar rentang waktu mudah dibaca.

## 2026-11-25 — Konsistensi nomor jam dan lebar matriks jadwal

- Mengubah judul kolom menjadi “Jam ke” dan menghilangkan nomor fallback berbasis urutan baris yang menyebabkan nomor jam istirahat bertabrakan dengan jam pelajaran.
- Mengambil nomor jam dari `periodNumber` atau nama slot (misalnya Kokurikuler ke-3) sehingga slot kegiatan tanpa nomor tidak menggeser urutan.
- Menetapkan layout tabel fixed dan lebar kolom Jam ke/Waktu agar lebar kolom rombel konsisten pada setiap hari, termasuk Jumat.

# Changelog

## 2026-11-25 — Koreksi format cetak jadwal global

- Mengubah ukuran awal preview jadwal global menjadi F4 Landscape.
- Menentukan label kegiatan dari tipe slot waktu untuk seluruh hari: istirahat, upacara, dan senam bersama; pilihan istirahat/sholat tetap mengikuti pengaturan rombel. Sel kegiatan dengan label sama digabung horizontal dan dipusatkan pada matriks serta preview cetak.
- Mengurutkan kelompok tingkat VII, VIII, lalu IX; label rombel di bawah header tingkat hanya menampilkan huruf/identitas rombel.
- Mengembalikan gaya tombol kembali ke dashboard ke bentuk semula dengan panah; hanya posisi yang dirapikan ke kanan.

## 2026-11-25 — Penyempurnaan matriks dan cetak jadwal global

- Mengganti label tombol menjadi **Preview & Cetak**; matriks dan dokumen cetak menampilkan header tingkat dengan nama rombel pada baris terpisah.
- Menggabungkan sel kegiatan yang sama (istirahat dan kegiatan keagamaan) secara horizontal, serta memberi warna berbeda pada kolom tingkat VII, VIII, dan IX.
- Menyusun legenda kode guru secara vertikal dalam lima kolom.
- Menyeragamkan posisi tombol kembali ke Dashboard ke kanan atas area header halaman dan card daftar utama.

## 2026-11-25 — Perapian halaman jadwal dan header halaman global

- Menghilangkan tombol kembali ke Dashboard yang berulang di card Jadwal Kelas; navigasi kembali tetap tersedia pada header halaman.
- Menghapus Preview Cetak khusus Jadwal Kelas beserta state dan komponen pendukungnya; Preview Cetak Global tetap tersedia.
- Membentangkan card Jadwal Global Sekolah selebar area konten agar matriks menggunakan satu baris penuh.
- Memperbarui style global `page-hero` yang dipakai komponen `PageHeader`, dengan latar gradasi biru-sian yang lebih menarik dan tetap disesuaikan untuk dark mode.

## 2026-11-25 — Jadwal global sekolah dan ringkasan akademik

- Menambahkan tampilan matriks jadwal global lintas rombongan belajar, dengan kode guru dan legenda nama guru, serta preview cetak ukuran A3 landscape dan ekspor Excel.
- Menetapkan penugasan mata pelajaran per tahun ajaran sebagai satu-satunya sumber ringkasan mapel guru; data relasi lama tidak lagi digunakan sebagai fallback.

## 2026-11-25 — Penyempurnaan ringkasan data dan jadwal sekolah

- Menyempurnakan ringkasan guru dengan menampilkan mata pelajaran berdasarkan penugasan tahun ajaran aktif, memperluas kolom informasi dengan menghilangkan kolom email, serta menempatkan kontrol kembali dan preview cetak pada bagian kanan atas card.
- Menyeragamkan posisi navigasi kembali ke Dashboard pada halaman ringkasan agar berada di area kontrol kanan atas card.
- Menambahkan ringkasan jumlah jadwal per hari dan preview cetak jadwal mingguan pada pengelolaan jadwal Operator Sekolah.

Changelog hanya memuat perubahan besar yang berdampak pada fitur, alur kerja, keamanan, atau pengalaman pengguna. Beberapa pekerjaan yang saling terkait dapat digabungkan dalam satu entri lintas hari. Rincian teknis dan perubahan kecil dapat ditelusuri melalui riwayat Git serta dokumentasi domain terkait.

## 2026-11-19–24 — Pengelolaan akun, kalender, dan Bagan Organisasi

- **Pengelolaan akun dan keamanan akses:** pengubahan username dengan validasi dan Audit Log; pengelolaan akun Root dipusatkan di `/system/access`; penghapusan permanen dibatasi untuk Root dengan perlindungan akun dan relasi historis; akun Root dan Developer dikecualikan dari daftar akun aktif operasional.
- **Kalender akademik dan audit:** penyelarasan tampilan kalender bulanan/tahunan, termasuk ukuran sel, grid tanggal, legenda, ringkasan aktivitas, dan penanda tanggal hari ini.
- **Bagan Organisasi dan penugasan Wali Kelas:** penyempurnaan editor kartu/konektor, pengaturan posisi dan alignment, tampilan foto profil, serta perbaikan pencarian dan pengelolaan data penugasan aktif.

## 2026-11-18

- Mengubah Bagan Organisasi menjadi bagan hierarki dengan konektor antarjabatan dan pengaturan atasan langsung. Kartu menampilkan foto, nama, dan NIP; Operator dapat mengganti foto dari bagan, yang menyinkronkan foto profil Guru dan akun terkait. Tombol pengelolaan, tambah jabatan, batal, dan simpan diperjelas dengan status interaksi.
- Merapikan navigasi Bagan Organisasi: ikon memakai ikon School yang sesuai, jumlah navbar tetap lima item (empat menu utama dan Lainnya), dan Bagan Organisasi ditempatkan paling bawah di menu Lainnya. Super Administrator multi-role dapat membuka halaman; hanya Root yang dikecualikan.
- Memberikan akses lihat Bagan Organisasi kepada Super Administrator yang ditugaskan di sekolah, termasuk akun multi-role Super Administrator + role operasional. Root tetap dikecualikan; pengelolaan bagan tetap memerlukan role Operator Sekolah.
- Menampilkan menu **Bagan Organisasi** secara langsung pada navigasi utama untuk role operasional, bukan menyembunyikannya di menu Lainnya.
- Menyatukan daftar dan pengelolaan akun Super Administrator dalam satu tabel agar tidak ada dua daftar pengguna yang berulang. Merenggangkan tinggi baris, membuat tombol Kelola berikon dan tetap terlihat saat tabel digulir horizontal, serta menata ulang modal agar nyaman di layar ponsel dan desktop. Tambah akun dan kelola role/reset password/nonaktifkan/hapus dibuka melalui modal; ringkasan, filter, dan kontrol tabel dibuat lebih ringkas. Operator Sekolah tetap mendapat tampilan baca/cetak sesuai kewenangannya.
- Daftar akun memuat username, email, role, login terakhir, status, dan tanggal dibuat; tersedia pencarian/filter, preview cetak F4/A4, serta unduh Excel. Endpoint baca-saja untuk Operator Sekolah tetap dibatasi sesuai role.

## 2026-11-17

- Mengurutkan label role pada sapaan menjadi Super Administrator, Operator Sekolah, lalu TU; mengganti nama tampilan Super Admin Sekolah menjadi Super Administrator tanpa mengubah identifier role database `super admin`.

- Menyamakan nama role Super Admin Sekolah menjadi `super admin` pada pengelolaan akun, seed, UAT, dan permission database; migrasi mempertahankan penugasan user serta permission saat mengganti nama role lama `admin`. Tombol Reset Password memakai warna biru, Nonaktifkan netral, dan Hapus tetap merah.

- Memperbaiki akar masalah timezone EduFlow: kolom waktu dinormalisasi menjadi `TIMESTAMPTZ(3)` dengan mempertahankan instant historis UTC, PostgreSQL serta container aplikasi menggunakan `Asia/Jakarta`, dan batas tanggal tahun ajaran/semester serta kalender Audit Trail dihitung konsisten dalam WIB.

- Memperjelas sumber badge kalender Audit Trail dengan rincian hitungan Audit Log, Riwayat Login, dan Notification Log per tanggal; menambahkan area scroll pada Riwayat Login serta menampilkan identifier email/username yang dipakai saat login. Form login menegaskan dukungan username maupun email.

- Merapikan Audit Trail: tombol tanggal terpilih kembali berukuran kotak mengikuti tinggi sel, rincian dipisah menjadi Audit Log, Riwayat Login, dan Notification Log, serta urutan navigasi Audit dan Helpdesk ditukar.

- Memperjelas Audit Trail dengan menampilkan detail notification log (status, kanal, penerima, isi pesan, percobaan, dan error), menyelaraskan filter tanggal notifikasi dengan tanggal efektifnya, serta membuat tombol tanggal aktif berbentuk kotak tanpa mengubah layout kalender.

- Memperbaiki varian tombol `Hari ini` pada kalender Audit Trail agar sesuai dengan varian komponen Button yang tersedia.
- Mengganti filter tanggal Audit Trail dengan kalender bulanan berbadge jumlah aktivitas, navigasi bulan/tahun, tombol Hari ini, dan rincian aktivitas serta login berdasarkan tanggal terpilih.
- Menambahkan endpoint agregasi kalender audit per tanggal agar indikator kalender menghitung seluruh data bulan terkait, tidak hanya 100/200 log terbaru.

## 2026-11-16

- Akun login guru baru kini menggunakan username berbasis nama dengan format titik (contoh `budi.santoso`); jika nama sama, sistem menambahkan angka (`budi.santoso2`). NIP tetap tersimpan sebagai identitas guru dan username akun lama tidak diubah.

- Menyederhanakan Pengelolaan Akun: form tambah user dan keterangan role dibuat collapse, daftar akun memakai baris ringkas di desktop dan card minimal di mobile, sedangkan edit role serta aksi akun dibuka hanya saat diperlukan.

- Mengurutkan daftar akun dan seluruh dropdown role berdasarkan prioritas operasional: Kepala Sekolah, Super Admin, Operator, TU, Guru, Guru BK, Wali Kelas, lalu Root. Akun ber-role Orang Tua tidak ditampilkan di halaman pengelolaan akun; pengelolaannya tetap melalui menu Operator/TU.

- Memperbaiki provisioning akun login guru massal dengan menghitung hash password sekali di luar transaksi dan menaikkan batas waktu transaksi agar tidak gagal pada timeout default Prisma.

## 2026-11-16

- Memastikan setiap profil guru aktif memiliki akun login: pembuatan guru baru otomatis membuat `User` ber-role `guru`, dan halaman Akses menyediakan provisioning aman untuk guru lama yang belum terhubung ke akun.
- Provisioning akun guru menggunakan username/email unik, mempertahankan akun dan role yang sudah ada, serta memakai password awal default EduFlow agar guru menggantinya saat login pertama.



- Memusatkan seluruh pengelolaan akun sekolah, termasuk akun guru, pada `/admin/access` untuk Super Admin. Daftar dibuat ringkas dengan pencarian dan pagination 10 akun per halaman memakai komponen Pagination global; panel khusus `TeacherAdminPanel` dihapus karena fungsinya tumpang tindih dengan pengelolaan akun.

- Memfokuskan halaman akses Root untuk provisioning akun Super Admin Sekolah dan Operator Sekolah; Root tetap memiliki kendali penuh untuk mengubah role, reset password, menonaktifkan, dan menghapus akun. Administrasi sekolah sehari-hari tetap berada pada Super Admin/role terkait.

- Menolak akses ke rute lama `/opsek/jurnal` dan `/opsek/journals` dengan halaman Akses Ditolak; monitoring jurnal hanya tersedia melalui menu TU.
- Menyamakan pagination preview Guru, Rombel, dan Mata Pelajaran dengan standar preview Siswa: 22 baris A4 Landscape, 30 A4 Portrait, dan 34 F4 Portrait, dengan pagination yang dihitung ulang saat ukuran kertas berubah.

- Memindahkan menu monitoring Jurnal Kelas dari Operator Sekolah ke TU. TU mendapat akses baca lintas kelas untuk rekap jurnal harian, status jurnal, agenda, presensi, dan catatan wali kelas tanpa hak mengubah data jurnal.
- Menyederhanakan filter Monitoring Jurnal menjadi dua dropdown bertahap: Tingkat lalu Rombel; dropdown rombel aktif setelah tingkat dipilih.

- Menampilkan prompt instalasi PWA mulai dari halaman `/login` dan halaman internal; prompt tidak ditampilkan pada landing (`/`).
- Mengaktifkan panel daftar guru pada `/system/access` tanpa menampilkan kartu panduan nonaktif/hapus yang khusus untuk konteks operator; daftar mengambil seluruh guru aktif melalui endpoint khusus dengan permission `user.manage`, tanpa membuka endpoint akademik kepada role lain.
- Menyeragamkan tombol hapus master kelas, mata pelajaran, dan jam pelajaran di `/tu/data` dengan warna danger merah serta mendokumentasikan standar warna aksi destruktif.

## 2026-10-29
- Menambahkan CI pada pull request dan push ke `main` untuk validasi Prisma serta build backend/frontend.
- Memperketat Compose production: secret wajib tidak lagi memakai fallback development, PostgreSQL tidak publish port host, dan frontend/backend hanya bind ke loopback.
- Menambahkan preflight environment deployment untuk menolak placeholder/secret lemah, origin non-HTTPS, dan password database yang tidak konsisten; deployment berhenti sebelum mengubah service bila konfigurasi tidak valid.
- Memperbarui template `.env.example` root dan dokumentasi konfigurasi Compose production.

## 2026-10-29

- Menambahkan alur koreksi presensi ekstrakurikuler setelah submit di halaman guru; perubahan status memerlukan alasan dan disimpan dalam audit trail.
- Menjadikan `prisma:uat` menjalankan seed permission dasar terlebih dahulu agar akun UAT pada database development baru memiliki hak akses sesuai role.

## 2026-10-28

- Merancang ulang Kaldik menjadi kalender bulanan interaktif: klik tanggal untuk membuka dialog tambah kegiatan, klik kegiatan untuk mengedit, dan navigasi bulan dalam urutan tahun ajaran Juli–Juni.
- Menyediakan pola tanggal satu hari, rentang tanggal, dan beberapa tanggal tidak berurutan; mendukung penyuntingan dan penghapusan kegiatan dari dialog serta daftar kegiatan.
- Mempertahankan penanda Upacara Hari Nasional, pengaturan Apel Pagi, aturan blokir agenda, dan konsistensi tampilan dark/light mode.
- Melengkapi frontend API client untuk baca, tambah, ubah, dan hapus kegiatan Kaldik.


## 2026-10-30

- Menambahkan role baru `admin` sebagai Super Admin Sekolah untuk monitoring sistem, pengelolaan akun, helpdesk, audit, backup, dan recovery sesuai permission.
- Memisahkan tanggung jawab `root` sebagai developer/infrastruktur, `admin` sebagai jembatan support sekolah, dan `operator_sekolah` sebagai pengelola operasional KBM.
- Menambahkan dashboard `/admin/dashboard`, akun `uat.admin`, dan skenario UAT terkait.

## 2026-10-28

- Menambahkan konfigurasi apel pagi per tahun ajaran dengan status aktif/nonaktif dan waktu mulai/selesai yang fleksibel; generate agenda menggeser waktu pelajaran sesuai durasi apel dan melewati pergeseran apel pada tanggal upacara.
- Menambahkan jenis kegiatan khusus “Upacara Hari Nasional” pada Kaldik; penyesuaian jadwal mengenali kode jenis kegiatan, tidak bergantung pada ejaan nama, dan otomatis mengatur pergeseran jadwal mingguan.
- Mengganti label formulir Kaldik dari “event” menjadi “kegiatan” dan memperbaiki kontras komponen kalender agar mengikuti dark/light mode.
- Memperbarui manual operator untuk konfigurasi apel pagi dan aturan generate agenda berdasarkan Kaldik.

## 2026-10-27

- Memperbarui `docs/manual-guide-roles.md` dengan panduan penggunaan pergeseran jadwal mingguan: konfigurasi hari asal/tujuan, perubahan jam agenda, rekonsiliasi agenda yang sudah digenerate, dan batas minggu berlakunya.

- Menambahkan kartu rincian Cloudflare R2 di `/operations` dan endpoint `GET /api/operations/storage/usage`, termasuk jumlah objek, total ukuran, sumber data, waktu pemeriksaan, indikator data parsial, serta dokumentasi terkait.
- Memperjelas health card R2 dengan tautan `Lihat rincian` dan menghapus kartu duplikat; status R2 kini bergantung pada hasil pemeriksaan storage, bukan label `Terhubung` statis.
- Menambahkan waktu pemuatan terakhir dan indikator loading pada refresh Dashboard Operasional.
- Memperkuat konfirmasi Restore Backup dengan nama/ukuran file dan konfirmasi ketik `RESTORE`; dashboard dimuat ulang setelah restore berhasil.
- Menambahkan panel `/operations` untuk preview objek Cloudflare R2 berdasarkan rentang tanggal modifikasi dan prefix, membuat backup ZIP plus manifest untuk diunduh, dan menghapus rentang dengan konfirmasi eksplisit, validasi jumlah/ukuran ulang, batas operasi, dan audit trail.
- Memperluas storage provider R2 dengan listing objek per rentang waktu, download objek untuk archive, dan batch delete; menambahkan endpoint API, tipe frontend, helper download POST, serta konfigurasi batas backup `R2_BACKUP_MAX_BYTES`.
- Mendokumentasikan endpoint, batas ukuran/jumlah, timezone UTC, permission, dan prosedur backup/penghapusan R2 di `docs/api-endpoints.md`, `docs/backup-recovery.md`, dan `docs/permission-matrix.md`.
- Menetapkan pergeseran upacara otomatis berdasarkan tanggal event Upacara di Kaldik, tanpa pengaturan hari asal/tujuan oleh operator.
- Menambahkan konfigurasi apel pagi per tahun ajaran dengan waktu fleksibel dan menerapkannya pada saat generate agenda; agenda yang sudah dibuat tidak otomatis diganti.
- Memperbaiki tipe hasil helper pergeseran jadwal agar `effectivePeriodNumber` opsional dikenali TypeScript dan build backend dapat dilanjutkan.

## 2026-07-24

- Merapikan porsi desktop `/principal/dashboard` agar card `Meja Keputusan` dan `Antrian KS` lebih seimbang, dengan antrian diberi lebar minimum dan angka antrian dibuat stabil.
- Merapikan desktop `/principal/kbm`: card `Guru` dan `Siswa` dibuat sejajar dua kolom, sementara `Daftar Perhatian Teratas` naik menjadi grid tiga kolom di layar lebar.
- Memperbaiki posisi banner install PWA agar pada lebar transisi desktop-kecil tetap berada di atas bottom navbar dan baru pindah ke kanan bawah pada layar desktop penuh.
- Menukar prioritas bottom navbar Kepala Sekolah agar `Guru` tampil langsung dan `Siswa` masuk `Lainnya`, serta merapikan `/principal/teacher-performance` dengan panel cari/filter yang lebih informatif dan grid guru dua kolom di desktop.
- Menyesuaikan metrik kecil pada card guru di `/principal/teacher-performance` agar memenuhi lebar card dan tetap rapi di mobile.
- Merapikan tombol filter guru pada `/principal/teacher-performance` agar label berada di atas, angka sejajar di bawah, dan ukuran card tetap compact di mobile.
- Memusatkan kontrol jarak konten authenticated dari top header pada satu properti `padding-top` di `.mobile-app-content main`, sekaligus mengurangi padding kiri-kanan shell agar card lebih lega terutama di mobile.
- Menambahkan kontrol global `--mobile-card-gap` dan `--mobile-card-gap-tight` agar jarak antar card/section authenticated lebih mudah disetel lintas modul.

## 2026-07-23

- Memperbaiki kontras teks role pada user chip topbar mobile agar lolos WCAG AA dan merapikan render opsi form perangkat ajar guru.
- Menambahkan endpoint ringkasan `/academic/me/dashboard` agar dashboard guru tidak perlu memuat 4 endpoint list penuh hanya untuk angka beranda.
- Mengoptimasi dashboard guru untuk Lighthouse: logo topbar/login memakai `next/image`, icon manifest memakai SVG kecil, dan section ringkasan guru diberi ruang tetap untuk menekan CLS.
- Membuat `/teacher/schedules` default collapse per hari, dengan hari berjalan otomatis terbuka bila ada jadwal, serta memberi badge `Hari ini`, tone aktif, hover, dan indikator panah atas/bawah seperti toggle agar card terlihat bisa diklik.
- Merapikan `/teacher/assessments`: komponen nilai yang terbuka bisa ditutup dengan klik ulang, form `Buat Komponen Nilai` default collapse dengan ringkasan informatif, tombol `Buat Draft` dipindahkan ke bawah form dan disable sampai data wajib lengkap, serta default semester mengikuti semester berjalan lewat helper global.
- Menyamakan default semester perangkat ajar guru agar mengikuti helper semester berjalan yang sama dengan jadwal dan nilai harian.
- Menambahkan export Excel nilai harian guru untuk report bulanan/semesteran dengan preview rekap sebelum download, serta sheet `Rekap`, `Komponen`, dan `Catatan` agar tabel tetap informatif tetapi efisien.
- Mengubah editor skor nilai harian menjadi expand inline di dalam item komponen nilai yang dibuka agar guru tidak perlu scroll jauh ketika daftar komponen banyak.
- Mengelompokkan tabel `/opsek/schedules` menjadi collapsible per hari saat filter `Semua Hari` dengan default tertutup, sementara filter hari spesifik tetap memakai tabel biasa.
- Menambahkan label kanan pada `Jadwal mengajar mingguan` guru dan menggabungkan jam pelajaran berurutan menjadi badge seperti `Jam ke-1, 2`.
- Menyiapkan agenda UAT hari ini untuk skenario presensi ulang, termasuk agenda khusus `UAT Foto Kelas` agar guru bisa menguji pengambilan foto kelas dari browser HP.
- Menambahkan kompresi foto kelas di browser sebelum upload dengan target di bawah 1 MB, menampilkan informasi ukuran hasil kompresi, dan membatasi upload backend maksimal 1 MB.
- Memperkaya `/principal/kbm` agar KS dapat mengeklik kategori kelas hari ini dan melihat detail agenda: materi/catatan KBM, checklist presensi, kendala, guru pengganti, serta link foto kelas dari storage.
- Menambahkan watermark waktu dan lokasi pada foto kelas yang diambil dari browser HP, menyimpan metadata GPS/waktu di Attendance, serta membuat detail agenda KS collapse/expand agar daftar kelas tetap ringkas di mobile.
- Menambahkan aturan presensi terlambat: submit hari yang sama setelah toleransi ditandai terlambat pada monitoring KS, sedangkan submit beda tanggal diblokir dan guru harus mengajukan presensi terlambat ke KS/operator.
- Menyesuaikan foto kelas agar object baru di storage memakai disposition `inline` untuk preview browser, serta menaikkan kualitas/dimensi kompresi agar ukuran hasil foto tidak terlalu kecil.
- Merapikan detail Pantauan Kelas Hari Ini di desktop menjadi grid 4 kolom agar KS dapat memantau lebih banyak kelas tanpa scroll panjang.
- Menambahkan kompresi otomatis foto profil di browser sebelum upload; backend tetap membatasi foto profil maksimal 2 MB sebagai pagar akhir.
- Membuat koordinat lokasi foto kelas pada monitoring KS dapat diklik untuk membuka titik Google Maps.
- Memperbaiki installability PWA mobile dengan icon PNG 192/512, cache service worker baru, dan prompt install EduFlow yang aman dari bottom navbar; tombol `Nanti` menunda prompt selama 1 jam.

## 2026-07-22

- Menyeragamkan layout inbox semua role menjadi dua card: kategori di kiri dan isi notifikasi di kanan, dengan kategori standar seperti email: `Inbox`, `Terkirim`, dan `Gagal`.
- Menambahkan daftar `Terkirim` personal untuk aksi guru/KS/orang tua yang menghasilkan notifikasi, termasuk badge `Dibaca` atau `Belum dibaca` berdasarkan `readAt` penerima.
- Membatasi notifikasi izin/sakit siswa agar tidak masuk inbox Kepala Sekolah; alur review tetap berada pada operator sekolah dan wali kelas.
- Mengganti label bottom navbar `Inbox` menjadi `Pesan` untuk semua role tanpa mengubah route dan badge notifikasi.
- Mengganti simbol bottom navbar menjadi ikon lucide yang lebih representatif untuk siswa, guru, KBM, riwayat, jadwal, nilai, laporan, pesan, dan menu lainnya; ikon guru dibedakan dari ikon profil, dan KBM dibedakan dari Review.
- Menetapkan aturan global tone bottom navbar berdasarkan posisi item 1-5, sehingga warna selalu berbeda walaupun isi menu tiap role tidak sama.

## 2026-07-21

- Menambahkan radius bawah halus pada header aplikasi mobile agar visualnya selaras dengan bottom navbar tanpa membuat header terasa seperti card besar.
- Memperjelas monitoring traffic API root ops dengan mempertahankan ringkasan `Error/menit` dan menampilkan detail error API terbaru, termasuk pemisahan 4xx/5xx.
- Merapikan report siswa KS agar dropdown kelas lebih proporsional, tombol `Terapkan Filter` sejajar di kanan baris filter, serta menyamakan tinggi label metric card agar nilai KBM desktop tetap sejajar.

## 2026-07-17

- Memperhalus transisi login mobile: setelah autentikasi berhasil halaman menahan status "Membuka beranda" dan memakai redirect `replace` ke dashboard role agar form login tidak sempat muncul lagi sebelum dashboard selesai dimuat.
- Memperbaiki `/system/access` agar root tidak lagi memanggil daftar guru akademik ketika panel guru tidak ditampilkan, sehingga halaman User & Hak Akses tidak terkena 403 dari endpoint `/academic/teachers`.
- Menyembunyikan card edukasi nonaktif/hapus permanen guru dari `/system/access` karena konteks tersebut milik operator saat mengelola data guru, bukan root support teknis.
- Merapikan bottom navbar mobile agar role dengan banyak menu tetap maksimal lima item utama; route yang jarang dipakai dipindahkan ke popover `Lainnya`/`Setting` tanpa menghapus akses halaman.
- Menyesuaikan navbar wali kelas agar modul harian guru (`Jadwal`, `Presensi`, `Nilai`) tampil langsung, sedangkan `Kelas Binaan` dan `Izin/Sakit` masuk ke `Lainnya`.
- Merapikan layout desktop `/teacher/dashboard`: ringkasan agenda dibuat lebih simetris dan aksi lanjutan diisi beberapa card relevan agar grid tidak terlihat kosong.
- Membersihkan shortcut dashboard statis yang menduplikasi navbar utama; card yang mengulang menu langsung diubah menjadi info non-clickable atau dihapus, sementara link ke menu tersembunyi `Lainnya`/`Setting` tetap dipertahankan.
- Memperbarui style bottom navbar mobile dengan container blur, tone warna per item, icon bubble, badge notifikasi yang lebih rapi, dan active state yang tetap terbaca di light/dark mode.
- Menyesuaikan active state bottom navbar agar frame ikon+label tetap seragam lebarnya antar item, bukan mengikuti panjang label.
- Menampilkan badge notifikasi pada parent menu `Lainnya` untuk guru/wali kelas karena Inbox berada di dalam popover menu tersebut.
- Merapikan menu titik tiga mobile topbar agar toggle tema dan tombol keluar tersusun vertikal dengan lebar menu yang konsisten.
- Menaikkan z-index bottom navbar, popover `Lainnya`, dan menu titik tiga mobile agar selalu tampil di atas card halaman.
- Merapikan dropdown titik tiga mobile agar toggle tema dan tombol keluar tetap menempel di bawah tombol pada semua lebar layar.

## 2026-07-16

- Menstandarkan kontrak response backend bertahap melalui `docs/api-contract.md`, helper `ok()`, dan error response global berisi `statusCode`, `message`, `error`, `correlationId`, `path`, `method`, serta `timestamp`.
- Membersihkan pemisahan role operasional: root difokuskan untuk support teknis, sedangkan operator sekolah dan wali kelas tetap menangani izin/sakit, inbox operasional, dan tindak lanjut akademik.
- Memperkaya dashboard operasional root dengan metrik teknis seperti latency database/Redis, queue aktif/failed, pending notification, ukuran file, dan status Cloudflare R2.
- Menambahkan fallback dan status warning untuk Cloudflare R2: upload/preview bisa tetap aktif walaupun detail usage Cloudflare Analytics atau list bucket belum tersedia.
- Menambahkan tone status global pada `components/ui/card` untuk success, danger, warning, dan default, lalu menerapkannya pada health card operasional.
- Menempatkan ringkasan runtime root ops di bagian paling atas Dashboard Operasional dengan card biru ringan yang tetap kontras di dark dan light mode.
- Mengganti ikon navbar Telegram root menjadi ikon paper-plane agar lebih mudah dikenali.
- Mengoptimasi isi beranda root dan operator agar lebih berfungsi sebagai papan kerja: ringkasan support teknis, batas peran root, prioritas operasional, dan alur setup tahun ajaran.
- Mengoptimasi beranda guru dengan aksi cepat kontekstual serta membersihkan efek glow/shadow berwarna agar dark mode lebih bersih.
- Mengoptimasi beranda orang tua dengan panduan cepat status hari ini, ajukan izin, dan riwayat anak, serta merapikan kontras parent portal di dark mode.
- Merapikan beranda Kepala Sekolah, TU, dan BK agar isi halaman lebih jelas serta card/link tetap terbaca bersih di dark mode.
- Merapikan detail presensi guru dan report siswa KS agar microcopy lebih jelas, empty state lebih membantu, dan form/card tetap terbaca di dark mode.
- Merapikan halaman admin jadwal agar tabel, generate agenda, form create/edit, dan kontrol tanggal tetap jelas di dark mode.
- Merapikan perangkat ajar, review KS, pengajuan izin/sakit, serta komponen UI dasar (`Button`, `Badge`, `FormField`, `Table`, `Search`, `Pagination`, `Dialog`, `LoadingState`, `EmptyState`, `MetricCard`, `Toast`, `PageHeader`) agar lebih konsisten dan terbaca di dark mode.
- Merapikan tampilan master data dan kelas binaan wali kelas agar memakai komponen UI global, empty/loading state seragam, serta card/tabel tetap kontras di dark mode.
- Merapikan manajemen guru/operator agar panel pilih guru, identitas, role, penugasan tahun ajaran, wali kelas, dan aksi reset/simpan lebih konsisten dengan komponen UI global serta dark mode.
- Merapikan import data dan monitoring performa guru agar panel upload, ringkasan import, filter periode, pencarian guru, kartu risiko, dan aktivitas terbaru lebih konsisten serta terbaca di dark mode.
- Merapikan input nilai harian guru agar form komponen nilai, daftar komponen, editor skor siswa, dan field catatan memakai pola UI global serta tetap jelas di dark mode.
- Merapikan notification center dan inbox personal agar tab, tabel, kartu notifikasi, status kanal, retry, dan empty/error state konsisten lintas role serta terbaca di dark mode.
- Merapikan halaman Profil lintas role agar identitas, foto profil, aktivasi Telegram, ubah sandi, dan sesi aktif memakai komponen UI global serta konsisten di dark mode.
- Merapikan admin access root agar form user, daftar user, reset/nonaktif/hapus user, pencarian guru, dan aksi nonaktif/hapus guru memakai komponen UI global serta tone dark mode yang konsisten.
- Merapikan lima area sisa sebelum pilot: admin akademik, Telegram root, export report, dashboard operasional/KS, dan halaman profil minor; ikon navbar Telegram diganti menjadi SVG paper-plane yang lebih sesuai.
- Memecah `academic.service.ts` menjadi facade tipis dan mengekstrak logika domain ke service kecil: master akademik, kalender akademik, jadwal, generate agenda, manajemen agenda, guru akademik, portal guru, dan siswa akademik.
- Mendokumentasikan struktur baru Academic Module di `docs/architecture.md`, `docs/academic-planning.md`, dan `docs/infrastructure.md`.
- Merapikan dokumentasi dengan menggabungkan `attendance-state.md` ke `attendance-workflow.md`, `testing.md` ke `operational-scenarios.md`, serta `security.md` dan `operations.md` ke `infrastructure.md` agar referensi inti tidak terlalu tersebar.
- Rename dokumen ambigu: `admin-workflow.md` menjadi `operator-workflow.md`, `api-mvp.md` menjadi `api-endpoints.md`, dan `scenarios.md` menjadi `operational-scenarios.md`.

## 2026-07-15

- Melakukan refactor frontend bertahap agar halaman besar lebih mudah dirawat: master akademik, jadwal, guru, dashboard operasional, notification center, akses admin, report siswa, presensi guru, nilai harian, parent portal, performa guru, dan shell mobile.
- Menambahkan dan mulai memakai komponen UI global: `Button`, `Badge`, `Card`, `Dialog`, `FormField`, `Table`, `Search`, `Pagination`, `LoadingState`, dan `EmptyState`.
- Memecah frontend API client menjadi transport, tipe API, dan modul endpoint domain seperti auth, notification, reporting, operations, academic, planning, grades, schedule, import/export, dan parent.
- Merapikan helper akademik backend untuk jadwal, revisi efektif, assignment efektif, generate agenda, coverage agenda, reminder guru, dan payload `DailyAgenda`.
- Menambahkan fondasi monitoring root ops untuk CPU/RAM, uptime backend, request/error rate, latency, notification queue, attendance queue, dan dokumentasi operasi.
- Menetapkan kontrak response JSON backend melalui `docs/api-contract.md` dan mulai menyeragamkan response action auth ke `{ data, message }`.
- Menyederhanakan deploy production agar self-hosted runner tidak tertahan terlalu lama, tetap mendukung build paksa, migration/seed manual, cleanup Docker build cache, dan smart deploy.

## 2026-07-14

- Memecah dashboard role menjadi modul khusus untuk Root, Operator, Kepala Sekolah, Guru/Wali Kelas, Parent, TU, dan BK.
- Memindahkan prompt aktivasi Telegram, copy fallback monitoring, dan komponen dashboard bersama agar `role-dashboard.tsx` menjadi orkestrator role.
- Memecah frontend API client dari `lib/api.ts` menjadi `api-client`, `api-types`, dan modul endpoint domain tanpa mengubah kontrak import lama.
- Menambahkan namespace route dan komponen UI global awal untuk presensi guru, report siswa KS, notification center, pengajuan izin/sakit, dan review wali kelas/operator.
- Menambahkan `docs/frontend-ui.md` sebagai panduan pemakaian komponen reusable.

## 2026-07-13

- Menambahkan data, akun, dan skenario UAT melalui `npm run prisma:uat --workspace backend` serta dokumentasi `docs/uat.md`.
- Menstabilkan tanggal UAT dan dashboard agar mengikuti kalender sekolah melalui `SCHOOL_TIMEZONE_OFFSET_MINUTES`.
- Merapikan dashboard guru, dashboard KS, KBM harian, report siswa, perangkat ajar, presensi guru, guru pengganti, dan portal wali murid berdasarkan hasil UAT.
- Mengaktifkan alur izin/sakit wali murid lengkap: pengajuan parent, review wali kelas/operator, inbox, status presensi otomatis, dan notifikasi.
- Menjadikan badge inbox dan notifikasi summary presensi lebih konsisten untuk semua role.
- Memperbaiki endpoint kelas binaan wali kelas dan tampilan report parent/principal agar aman di desktop maupun mobile.
- Memisahkan navigasi dan namespace root/operator: root memakai `/system/*`, operator memakai `/opsek/*`, sedangkan route KS siswa dipindahkan ke `/principal/student-reports`.
- Menyusun dashboard KS sebagai meja keputusan cepat, sementara detail operasional KBM berada di `/principal/kbm` dan export laporan di `/principal/exports`.

## 2026-07-10

- Mengaktifkan integrasi Telegram bot: webhook backend, aktivasi `/start <token>`, penyimpanan `User.telegramId`, worker Telegram, dan balasan personal.
- Menambahkan konfigurasi environment Telegram, dokumentasi aktivasi, retry notifikasi, command `/help`, `/kbm`, `/today`, dan `/review`.
- Menambahkan halaman `/opsek/telegram` untuk root: cek konfigurasi, set/hapus webhook, lihat URL webhook final, response `getWebhookInfo`, user terhubung, dan log notifikasi Telegram.
- Menampilkan prompt aktivasi Telegram pada beranda role, dengan tombol langsung menuju bot dan opsi ganti akun Telegram dari Profil.
- Menambahkan reminder Telegram guru 5 menit sebelum agenda pertama guru hari itu, termasuk dedupe jadwal berurutan dan dukungan guru pengganti.
- Memperbaiki overflow mobile pada form create jadwal dan panel teknis Telegram.
- Membuat dashboard KS lebih compact dan memprioritaskan kelas kosong, belum submit, kendala KBM, checklist kurang, serta guru pengganti.

## 2026-07-09

- Merapikan landing page dan login: carousel hero lebih stabil, infinite loop halus, background login lebih hidup, dark mode, dan panel lupa password yang lebih jelas.
- Menambahkan alur lupa password berbasis request username valid yang masuk ke inbox root/operator untuk reset password.
- Menambahkan penanda revisi perangkat ajar KS dengan prioritas tinggi/sedang/rendah dan tampilan revisi pada guru.
- Menambahkan kontrol KBM harian: coverage agenda, checklist submit presensi, kendala KBM, dan guru pengganti per agenda.
- Menambahkan report siswa KS, modul nilai harian guru, dan integrasi nilai harian ke detail report siswa.

## 2026-07-03

- Menambahkan namespace route untuk wali kelas, orang tua, TU, BK, dan Kepala Sekolah agar route global tidak bercampur antar role.
- Menambahkan guard frontend ringan untuk peringatan akses ditolak dan redirect sesuai role.
- Menetapkan akun `guru + wali_kelas` tetap masuk ke dashboard guru dengan menu tambahan `Binaan`.
- Mengaktifkan `/homeroom/students` dan endpoint kelas binaan untuk ringkasan presensi, kontak wali murid, serta siswa perlu perhatian.
- Memperketat permission endpoint akademik internal/presensi dan merapikan monitoring performa guru KS.

## 2026-06-30

- Memindahkan foto profil dan Telegram ke level `User` agar semua role dapat mengelola profil sendiri.
- Menyinkronkan foto guru dengan foto profil akun guru, termasuk backfill data lama dari `Teacher` ke `User`.
- Melengkapi halaman Profil dengan upload foto lokal, token aktivasi Telegram, ubah password, daftar sesi, metadata perangkat, dan aksi keluar dari semua perangkat.
- Menambahkan endpoint profil, foto, ubah password, token Telegram, dan confirm link Telegram.
- Membersihkan notifikasi operasional lama, menambahkan tab Inbox root/operator, dan memperjelas batas implementasi aktivasi Telegram di dokumentasi.

## 2026-06-22

- Memperbaiki migration deployment agar Prisma selalu memakai schema monorepo `apps/backend/prisma/schema.prisma`.
- Memisahkan akses root dan operator: `/opsek/akses` khusus root, operator memakai `/opsek/dashboard`, `/opsek/schedules`, dan `/opsek/data`.
- Menata namespace role-aware untuk Inbox, Profil, master data, jadwal, dan halaman operasional.
- Memindahkan data akademik/keuangan dari `2026/2027` ke `2025/2026` dan menyediakan `2026/2027` kosong untuk setup tahun ajaran baru.
- Menambahkan export/import PostgreSQL tanpa akun root, backup/restore root, permission `system.recovery.manage`, dan panel backup operasi.
- Memperbaiki pilihan tahun ajaran aktif pada form jadwal, data master, perangkat ajar, semester otomatis, dan revisi jadwal efektif per tanggal.
- Memisahkan permission `/operations`: health memakai `reporting.read`, queue memakai `reporting.manage`, backup/restore memakai `system.recovery.manage`.

## 2026-06-21

- Menambahkan CI/CD v1 dengan GitHub Actions self-hosted runner, Dockerfile frontend/backend, `scripts/deploy.sh`, `scripts/healthcheck.sh`, dan helper deploy.
- Mendokumentasikan pola deployment `/api/backend`, `BACKEND_INTERNAL_API_URL`, VPS, log deploy, dan summary deployment.
- Memperbaiki workflow deploy agar menggunakan source production server, Docker build context benar, dan gagal bila repo production memiliki perubahan lokal.
- Memisahkan port PostgreSQL/Redis lokal ke `docker-compose.local.yml` agar production tidak bentrok dengan port host.
- Menambahkan smart deploy, cleanup Docker image lama, endpoint frontend `GET /api/health`, dan retry healthcheck frontend/backend.
- Memindahkan beranda Operator Sekolah ke `/opsek/dashboard`, menghapus route `/admin/dashboard`, dan memisahkan namespace admin sistem untuk pengembangan berikutnya.

## 2026-11-17 — Standar aksi destruktif dan sapaan multi-role

- Tombol hapus/reset/buang menggunakan gaya danger yang konsisten di light mode dan dark mode serta meminta konfirmasi sebelum aksi dijalankan.
- Tombol Refresh Status Telegram menggunakan gaya netral karena merupakan aksi penyegaran, bukan aksi utama.
- Label role mengikuti data backend dan diformat Title Case; `tu` dan `bk` ditampilkan sebagai `TU` dan `BK`. Role database `super admin` diperlakukan sebagai nama baru dari role lama `admin` untuk pemetaan navigasi, dan pemeriksaan pengelolaan role memakai nama `super admin`.
- Memperbaiki pemeriksaan akses namespace `/admin` agar role database `super admin` dikenali sebagai role internal `admin` setelah login.
- Merapikan navbar akun multi-role: menu dengan tujuan halaman yang sama (Pesan/Helpdesk, Profil, Laporan, Audit, Operasional, dan Import Data) hanya ditampilkan sekali; submenu dari beberapa role digabung ke satu menu Lainnya.

## 2026-11-18 — Integrasi Daftar Akun ke Akun & Akses

- Menggabungkan akses daftar akun ke menu **Akun & Akses** agar navbar tidak memiliki menu terpisah. Pada halaman Super Administrator, satu tabel menjadi pusat daftar sekaligus pengelolaan akun; form tambah dan tindakan per akun dibuka melalui modal. Operator Sekolah membuka daftar baca/cetak melalui menu Akun & Akses.
- Menonjolkan ringkasan total akun dan akun terkunci pada bagian daftar.
- Menata kapasitas halaman cetak daftar akun berdasarkan ukuran kertas; rincian penghitungan tinggi baris diperbarui pada catatan konsistensi tinggi baris di bawah.


## 2026-11-18 — Konsistensi tinggi baris cetak daftar akun

- Menyamakan tinggi setiap baris tabel cetak menjadi 5,5 mm dengan isi maksimal dua baris agar baris pendek dan panjang tetap sejajar.
- Menghitung kapasitas per halaman berdasarkan tinggi fisik kertas dan ruang yang disediakan untuk margin, judul, header tabel, serta footer, bukan jumlah baris perkiraan yang terpisah.

## 2026-11-18
- Dialog pada layar mobile kini berada di tengah area konten dan bergeser ke atas untuk memberi ruang setinggi navigasi bawah, sehingga tidak tertutup navbar.
- Tinggi tombol pada modal diseragamkan, dengan jarak horizontal dan vertikal yang lebih lega.
- Kartu Pengelolaan Akun diselaraskan ukuran tipografi, padding, dan tinggi tombolnya dengan kartu Daftar Akun Aktif.

## 2026-11-18 — Bagan Struktur Organisasi Sekolah

- Menambahkan menu Profil Sekolah untuk seluruh role operasional selain Root dan Super Administrator.
- Menambahkan halaman Bagan Struktur Organisasi dengan pengelolaan khusus Operator Sekolah dan tampilan baca untuk role lainnya.
- Kepala Sekolah diambil otomatis dari akun ber-role `kepala_sekolah`; jabatan lain dapat diisi dari daftar guru atau nama pegawai non-guru.
- Menyimpan susunan pada pengaturan sekolah, mendukung jabatan tambahan, penugasan rangkap, dan membatasi jabatan Wakil Kepala Sekolah maksimal tiga. Penetapan jabatan tidak mengubah role akun.

- Perbaikan bagan struktur organisasi: pastikan pembaruan komponen frontend ikut terdeteksi dan dibangun pada deployment agar tampilan hierarki terbaru tersaji.
- Merapikan proporsi bagan organisasi: kartu Kepala Sekolah dipusatkan dan dibatasi lebarnya; kartu turunan memakai lebar minimum agar teks tidak terlipat vertikal, dengan area bagan yang dapat digulir horizontal bila cabang banyak.
- Pengecilan ulang bagan organisasi sesuai umpan balik: kartu dibatasi 280 px, foto 56 px, padding dan tipografi diperkecil, serta susunan cabang dipusatkan.
- Penyesuaian visual bagan mengikuti referensi poster organisasi sekolah: kartu ringkas maksimal 210 px, avatar 44 px, tipografi lebih kecil, dan jarak antarbagan dirapatkan.
- Bagan struktur organisasi beralih ke canvas bebas: zoom in/out, geser area, grid titik saat edit, drag kartu, dan garis penghubung otomatis mengikuti posisi serta atasan. Koordinat kartu disimpan bersama struktur organisasi.
- Posisi awal bagan canvas otomatis disusun per tingkat hierarki, dengan Kepala Sekolah di tengah dan level bawahan pada baris berikutnya.
- Mode edit bagan: klik satu kartu untuk membuka formulir kartu itu saja; tekan dan tahan 0,4 detik lalu geser untuk memindahkan kartu. Tersedia pengaturan lebar kartu seragam dan node Peserta Didik di bagian akhir bagan.
- Bagan organisasi: tersedia preview cetak A3 landscape dan alur simpan PDF melalui dialog cetak browser dengan garis SVG tetap vektor.
- Bagan organisasi: proxy API mendukung PUT untuk penyimpanan; pengaturan ukuran kartu lebar/tinggi dan jarak baris; posisi kartu snap ke grid serta otomatis sejajar pada baris/kolom terdekat.

## 2026-11-18
- Bagan Struktur Organisasi: kanvas menyesuaikan lebar area layar dengan skala dasar responsif, tetap mendukung zoom dan pan, serta menyimpan posisi kartu Peserta Didik agar dapat dipindahkan, serta titik awal dan akhir setiap konektor dapat diseret secara terpisah dan tersimpan. Pengelolaan bagan dibatasi pada desktop/tablet; mobile tetap untuk melihat bagan.

- 2026-11-18: Perbaiki penyimpanan koordinat seluruh kartu bagan agar posisi hasil layout dan drag tetap konsisten setelah disimpan; perbaiki drag konektor dengan menaikkan layer titik kontrol di atas kartu, memperbesar area sentuh, dan mengoreksi skala gerak horizontal kartu.

- 2026-11-18: Perbaiki drag titik konektor (parser kunci relasi dan pointer capture), sediakan pengaturan atasan langsung untuk kartu Peserta Didik, turunkan tinggi minimum kartu menjadi 50 px dengan tampilan ringkas, dan poles visual kartu serta kanvas bagan.

- 2026-11-18: Penyempurnaan bagan organisasi: ujung konektor otomatis snap ke titik tengah sisi kartu terdekat agar garis mudah dirapikan dan dibuat lurus; kartu jabatan memakai palet warna berbeda per kelompok; bagan menampilkan kartu Wali Kelas untuk setiap rombel pada tahun ajaran yang sedang berlaku, lengkap dengan nama guru, foto, dan NIP bila tersedia. Kartu wali kelas ditata otomatis dalam beberapa baris dan dihubungkan ke Peserta Didik.

- 2026-11-18: Tata letak Wali Kelas dipindahkan ke bawah seluruh koordinator dan tepat di atas Peserta Didik dengan susunan portrait empat kolom yang bertambah tinggi mengikuti jumlah rombel; ukuran foto seluruh kartu diseragamkan dan isi kartu dipusatkan agar tetap rapi saat lebar kartu diubah.

- 2026-11-18: Konektor kelompok Wali Kelas kini berasal langsung dari Kepala Sekolah; tinggi kanvas dan area preview cetak dihitung dinamis berdasarkan posisi jabatan, jumlah baris Wali Kelas, serta kartu Peserta Didik.

- 2026-11-18: Garis penghubung Wali Kelas dipindahkan ke atas kartu; cabang turun dari jalur horizontal menuju sisi atas setiap kartu.


### Bagan Struktur Organisasi Sekolah
- Preview cetak bagan menggunakan A4 portrait di dalam preview aplikasi yang sama dengan modul lain, tanpa membuka jendela baru.
- Relasi Peserta Didik dapat diarahkan langsung ke kartu Wali Kelas tertentu dan disimpan sebagai pengaturan bagan.
- Garis cabang Wali Kelas tampil putus-putus saat mode edit dan menyediakan titik tarik untuk mengatur kedua ujung konektor.
- Tinggi area canvas mengikuti tinggi konten bagan agar bagian bawah tidak terpotong.


### Bagan Struktur Organisasi Sekolah
- Menghapus panel tambah posisi organisasi dari atas canvas.
- Menambahkan toolbar gambar ringkas di kanan atas canvas: mode pilih/geser, gambar garis, dan gambar kotak.
- Garis dan kotak yang digambar disimpan bersama pengaturan konektor bagan dan ikut tampil pada preview cetak.

### Bagan Struktur Organisasi Sekolah
- Toolbar editor bagan diubah menjadi panel vertikal dengan mode tangan sebagai alat default untuk menggeser kanvas.
- Alat kotak kini menambahkan kartu jabatan baru yang dapat diedit seperti kartu organisasi lainnya.
- Alat garis memakai klik bertahap: titik awal dan tujuan otomatis menempel pada titik tengah sisi kartu; klik area kosong menambahkan titik sudut tanpa mengakhiri proses menggambar.
- Menambahkan hapus untuk kartu jabatan dan shape, serta undo/redo untuk perubahan tata letak dan elemen bagan.
- Scroll biasa menggeser kanvas, sedangkan Ctrl/Command + scroll mengatur zoom. Pemindahan kartu tidak lagi memerlukan tekan-tahan.

## 2026-11-19 — Penyempurnaan editor bagan organisasi
- Nama jabatan dapat diketik manual; jabatan yang sudah dibuat tersedia kembali sebagai saran pilihan pada input nama jabatan.
- Garis/shape dapat dipilih dengan mode panah, diberi penanda visual saat terpilih, serta diedit dengan menggeser titik ujung tanpa membuat garis duplikat.
- Saat menggambar garis, pratinjau garis mengikuti pointer sebelum titik akhir dipilih.
- Panel edit kartu diberi ruang vertikal dengan menggeser kartu-kartu di bawahnya agar bidang isian tidak tertutup.

## 2026-11-19 — Koreksi konektor bagan organisasi
- Klik kartu tujuan saat menggambar konektor kini dikenali dari elemen kartu aktual agar segmen terakhir tetap tersimpan.
- Lapisan pemilihan garis tidak lagi menutupi kartu; hanya jalur garis dan titik kendali yang menerima klik sehingga kartu tetap dapat dibuka dan diedit.
- Garis baru dan garis terpilih menggunakan garis hitam solid dengan ketebalan seragam; titik ujung tetap menjadi penanda saat pengeditan.
- ID segmen dibuat lebih unik untuk mencegah tabrakan ketika beberapa titik dibuat berurutan dengan cepat.


## 2026-11-19 — Perbaikan tipe geometri kartu bagan organisasi
- Menambahkan lebar kartu pada hasil deteksi kartu berbasis koordinat agar konsisten dengan deteksi elemen DOM saat menyelesaikan konektor.
- Memperbaiki kegagalan pemeriksaan TypeScript pada proses build frontend.


## 2026-11-19 — Penyempurnaan editor bagan organisasi
- Memperbaiki deteksi batas kartu tujuan berdasarkan posisi aktual elemen pada kanvas saat menyelesaikan garis.
- Menggunakan ID unik untuk setiap segmen agar klik beruntun tidak menimpa segmen garis sebelumnya.
- Semua kartu jabatan dapat diedit, termasuk Nama dan NIP meskipun terhubung ke data Guru/Pegawai; Peserta Didik tetap dikecualikan.
- Menyeragamkan garis menjadi hitam dengan ketebalan yang sama; seluruh garis tampil putus-putus saat mode Kelola Struktur dan solid saat tampilan biasa.
- Memusatkan foto dengan ukuran tetap pada kartu jabatan dan mengecilkan handle konektor biru menjadi setengah ukuran sebelumnya.


## 2026-11-19 — Koreksi interaksi card Wali Kelas dan geometri kartu
- Mengembalikan tata letak foto horizontal seperti semula, dengan foto dan teks disejajarkan di tengah vertikal.
- Menetapkan tinggi kartu organisasi secara eksplisit agar titik konektor bawah konsisten dengan geometri kartu.
- Menjadikan card Wali Kelas dapat dipilih dan dipindahkan dalam mode pilih; posisi manual disimpan bersama metadata konektor.
- Menambahkan dukungan penghapusan visual card Wali Kelas tanpa menghapus data rombel akademik sumber.


## 2026-11-19 — Konektor manual bagan organisasi
- Menonaktifkan seluruh garis hierarki otomatis, termasuk konektor otomatis untuk Wali Kelas dan Peserta Didik; hubungan antarobjek kini dibuat dengan satu alat garis manual.
- Menghapus pilihan Atasan Langsung dari editor kartu dan menghilangkan ketergantungan tata letak kartu pada parentId.
- Tata letak awal kartu menggunakan grid berdasarkan urutan jabatan, sementara posisi yang sudah disimpan tetap dipertahankan.
- Titik sudut garis manual menggunakan grid 10 px dan auto-align horizontal/vertikal saat mendekati garis lurus untuk menghasilkan sambungan yang presisi.
- Ujung garis tetap diarahkan ke sisi kartu saat garis diselesaikan pada kartu tujuan.


## 2026-11-19 — Fokus konektor manual bagan organisasi
- Menghapus seluruh rendering garis hierarki otomatis, termasuk konektor untuk rombel Wali Kelas dan Peserta Didik.
- Mengosongkan parentId saat menyimpan posisi agar relasi hierarki lama tidak dipakai kembali.
- Normalisasi konektor hanya menerima objek dengan key shape:, sehingga garis hierarki lama tidak diimpor sebagai garis manual.
- Mengubah proses gambar garis menjadi satu polyline utuh: mulai dari kartu, tambahkan titik sudut di kanvas, lalu akhiri pada kartu tujuan.
- Deteksi dan snapping ujung garis memakai batas DOM aktual untuk card jabatan, Wali Kelas, dan Peserta Didik; titik sudut mendekati horizontal/vertikal dirapikan dan di-grid.
- Garis manual disimpan sebagai satu objek dengan daftar titik, sehingga segmen tidak saling menimpa dan bisa dipilih/dihapus sebagai satu garis.


## 2026-11-19 — Snap garis dan auto alignment konektor
- Mengizinkan titik awal maupun akhir konektor manual menempel pada segmen garis manual yang sudah ada, dengan proyeksi ke titik terdekat pada segmen.
- Mengaktifkan auto alignment ortogonal: titik sudut mengikuti arah segmen sebelumnya dan ujung garis otomatis membentuk belokan horizontal/vertikal saat diperlukan.
- Memperhalus grid snapping menjadi 5 px dan memperluas toleransi alignment agar jalur lebih konsisten.

## 2026-11-19 — Penyempurnaan konektor bagan organisasi
- Mengecilkan lingkaran biru penanda ujung konektor menjadi 50% tanpa memperkecil area klik/drag.
- Menambahkan auto-correct pada penyambungan dua kartu: sudut terakhir digeser ke sumbu tujuan bila selisihnya kecil, serta titik duplikat dan titik segaris yang tidak diperlukan dibersihkan agar garis tidak melewati titik sambung.

## 2026-11-19 — Perapian kartu bagan organisasi
- Memisahkan perhitungan layout dan auto-alignment kartu ke `card-layout.ts` agar mudah ditelusuri dan diuji terpisah dari komponen kanvas.
- Memindahkan editor kartu jabatan dan editor wali kelas ke modal, sehingga form tidak lagi memperbesar atau menutupi kartu di bagan.
- Menyamakan ukuran kartu jabatan, wali kelas, dan peserta didik mengikuti pengaturan lebar/tinggi kartu.
- Menjaga jarak vertikal minimum antarbaris agar tidak tumpang tindih; baris terakhir yang jumlah kartunya tidak penuh diratakan di tengah.
- Mengaktifkan snap grid dan auto-alignment horizontal/vertikal saat memindahkan kartu, termasuk kartu wali kelas dan peserta didik.

## 2026-11-25
- **Setup Jadwal:** Mempertahankan form dan panel jadwal kelas berdampingan mulai breakpoint desktop `lg`, dengan lebar kolom form dibatasi agar panel kartu tidak terdorong ke bawah pada area konten desktop yang lebih sempit.
- **Setup Jadwal:** Pengisian jadwal kini menggunakan matriks mingguan. Operator dapat memilih rombel langsung pada slot lintas hari tanpa berpindah melalui dropdown hari; slot nonpelajaran tetap tampil sebagai informasi read-only mengikuti Data Master. Mengganti guru pengampu mengosongkan pilihan slot sebelumnya agar penugasan tidak tercampur.
- 2026-11-25: Tata letak Setup Jadwal diubah menjadi satu kolom vertikal; panel kelas ditempatkan di bawah editor agar tidak berdampingan.
- **Setup Jadwal:** Matriks mingguan ditata dua kolom pada layar lebar; panel Jadwal Kelas dirapikan dengan area judul dan tanggal berdampingan, pemilihan rombel selebar panel, serta ringkasan harian yang lebih ringkas.
- **Setup Jadwal:** Form Create Jadwal diringkas menjadi dua baris dua kolom pada desktop: Tahun Ajaran dan Semester, lalu Guru Pengampu dan Pilih Kelas. Ringkasan konteks guru, mapel, semester, dan tingkat dibuat sticky saat matriks digulir.
- **Agenda Kelas:** Pisahkan navigasi Agenda Kelas dan Setup Jadwal dengan tab sticky; Agenda Kelas menjadi tampilan awal. Panel Generate Agenda dipindahkan ke bagian atas agar dapat dijangkau tanpa melewati tabel jadwal kelas.
- **Jadwal Sekolah:** Jadwal Global Sekolah dipindahkan ke tab Agenda Kelas. Perbaiki konteks sticky navigasi dengan menghindari scroll container horizontal pada app frame dan menempatkan tab di bawah top bar. Jadwal tetap terikat pada semester masing-masing.


## 2026-11-25 — Penyempurnaan ringkasan dan daftar jadwal
- **Ringkasan Pilihan:** Mengurangi tinggi, padding, ukuran teks, dan bayangan pada sticky agar tetap terbaca tanpa mendominasi form.
- **Daftar Jadwal:** Menambahkan keterangan konteks, jumlah jadwal yang tampil, panduan penggunaan tanggal berlaku dan filter hari, serta penjelasan aksi Edit/Hapus dan penanda revisi.
- **Daftar Jadwal:** Memastikan daftar dan ringkasan mingguan hanya menampilkan jadwal dari tahun ajaran, semester, dan rombel yang sedang dipilih.


## 2026-11-25 — Pengaturan tanggal semester
- Memindahkan pengaturan tanggal mulai dan selesai Semester Ganjil/Genap ke Master Administrasi → Kelas & Mata Pelajaran khusus Operator Sekolah (Opsek). Menu TU dan area lain tidak menampilkan pengaturan ini.
- Perubahan tanggal semester divalidasi agar berada di dalam tahun ajaran dan tidak bertumpang tindih dengan semester lainnya.
- Perubahan disimpan melalui backend dengan audit log; tampilan mendukung dark mode dan perangkat mobile.


## 2026-11-25 — Validasi periode Generate Agenda
- Generate Agenda satuan menolak tanggal di luar periode semester yang dikonfigurasi.
- Generate Agenda massal hanya membuat agenda pada tanggal yang termasuk periode semester dan melaporkan hari di luar periode.
- Cek cakupan agenda menghitung kebutuhan hanya pada tanggal dalam periode semester serta menampilkan jumlah hari di luar periode.


## 2026-11-26 — Matriks hak akses Root

- Menambahkan matriks permission berbasis role dan modul pada halaman Akses Root, dengan kontrol View dan Write berdampingan.
- Write mencakup View; menonaktifkan View sekaligus menonaktifkan Write. Role Root ditampilkan sebagai referensi tetap dan tidak dapat diubah dari matriks.
- Menambahkan endpoint Root-only `GET/PATCH /api/auth/role-permissions` untuk membaca dan memperbarui assignment permission secara tervalidasi dan transaksional.
- Menambahkan pemetaan permission per modul serta baris dinamis untuk permission yang belum dikelompokkan.
- Seeder mempertahankan assignment RolePermission hasil pengaturan Root agar tidak terhapus pada seeding berikutnya; migrasi memberikan seluruh permission yang sudah ada kepada role Root.
- Mendokumentasikan batas scope data dan permission khusus seperti approval serta monitoring jurnal lintas sekolah.


## 2026-11-27 - Navigasi bawah personal

- Menambahkan pengaturan susunan bottom navigation per pengguna, tersimpan di database dan berlaku lintas perangkat.
- Pengguna dapat memindahkan menu antara Menu Utama dan Lainnya serta mengubah urutan dengan drag-and-drop atau kontrol Naik/Turun.
- Menu utama dibatasi maksimal empat item dan halaman awal role tetap dikunci pada posisi pertama.
- Menu yang tampil tetap mengikuti daftar navigasi yang diizinkan untuk role aktif; menu baru yang tersedia otomatis masuk ke Lainnya.


## 2026-11-27 - Perbaikan pengaturan navigasi personal

- Memperbaiki dropdown Lainnya agar dapat digulir dan tidak memotong daftar panjang pada akun multi-role.
- Menempatkan tombol Atur Navigasi di bagian atas dropdown.
- Memungkinkan penggantian otomatis slot menu utama yang penuh, sehingga pemindahan menu dari Lainnya tidak tampak gagal.

## 2026-12-02 — Implementasi alur Kuis Online

- Menambahkan endpoint guru untuk menyimpan, memublikasikan, mengatur pengecualian percobaan per siswa, dan melihat hasil kuis.
- Menambahkan endpoint siswa untuk daftar kuis, memulai atau melanjutkan percobaan, menyimpan jawaban, dan submit dengan koreksi objektif di server.
- Menambahkan editor kuis pada detail penilaian guru dan halaman Kuis Saya untuk akun siswa yang telah ditautkan.
- Menambahkan role navigasi siswa; akun siswa harus ditautkan ke data Student sebelum dapat mengakses kuis.

- Menambahkan koreksi manual jawaban isian oleh guru dan sinkronisasi nilai akhir ke komponen penilaian.

- Menambahkan endpoint administrasi untuk menautkan akun khusus siswa dan memberikan role siswa secara terkontrol.

- Memperbaiki penyimpanan jawaban kosong agar guru dapat mengoreksi isian yang tidak dijawab, serta menutup percobaan yang telah melewati batas waktu.


## 2026-12-02 - Dashboard Siswa

- Menambahkan beranda role siswa di `/student/dashboard` sebagai tujuan login default.
- Menampilkan nama dan username dari profil akun serta ringkasan dan tiga kuis terbaru dari endpoint kuis siswa.
- Mempertahankan halaman `/student/quizzes` dan menambahkan navigasi Beranda/Kuis Saya.
- Menandai jadwal, agenda, nilai, dan pengumuman sebagai integrasi lanjutan; tidak menampilkan data contoh atau tautan fitur yang belum tersedia.

## 2026-12-02
- Menambahkan alur rekomendasi kenaikan kelas oleh wali kelas dan pencatatan keputusan rapat dewan guru oleh Opsek.
- Menambahkan riwayat rekomendasi/keputusan per enrollment, termasuk tanggal dan catatan rapat.
- Finalisasi membuat enrollment baru untuk siswa naik/tinggal kelas, menutup enrollment lama, dan mempertahankan seluruh identitas serta riwayat siswa.
- Menambahkan dokumentasi student-promotion.md.

- Menambahkan `Student.academicStatus` untuk membedakan siswa aktif, alumni, pindah, dan nonaktif tanpa memindahkan identitas ke tabel lain.
- Finalisasi keputusan LULUS mengubah status akademik siswa menjadi ALUMNI, sementara akun login dan relasi Student-User tetap dipertahankan; keputusan naik/tinggal kelas menetapkan status ACTIVE.

## 2026-12-02
- Menambahkan tahap awal E-Rapor pada portal siswa di `/student/rapor`.
- Rapor menampilkan nilai per mapel dari komponen penilaian SUBMITTED/LOCKED, rekap presensi yang disubmit, capaian pembelajaran dari jurnal guru, serta rekap ekstrakurikuler per tahun ajaran/semester.
- Menyediakan akses rapor berdasarkan seluruh riwayat enrollment untuk akun siswa dan alumni; data diambil berdasarkan identitas akun yang login.
- Menambahkan menu Rapor Saya pada navigasi dan dashboard siswa.
- Mendokumentasikan formula rekap sementara dan batasan tahap awal pada `docs/student-report-cards.md`.

## 2026-12-03 — Pengamanan finalisasi nilai uraian kuis

- Jawaban uraian yang dikosongkan siswa tetap dibuatkan rekam jawaban agar dapat diperiksa guru.
- Koreksi manual harus mencakup semua soal uraian sebelum skor percobaan dihitung dan disinkronkan ke Penilaian Harian.
- Tampilan hasil kuis meminta guru mengisi nilai seluruh uraian, dengan nilai 0 untuk jawaban yang tidak memperoleh nilai.
- Panel hasil juga menampilkan placeholder untuk percobaan lama yang belum memiliki rekam jawaban uraian, sehingga data historis tetap dapat dikoreksi.


## 2026-12-04 — Pagination Input Penilaian dan F4 Landscape global

- Daftar siswa pada Input Penilaian guru dibatasi 10 siswa per halaman, dilengkapi navigasi dan informasi rentang data. Nilai serta catatan yang sudah diinput tetap tersimpan pada draft saat berpindah halaman.
- Menyediakan opsi F4 (Folio) Landscape pada komponen Print Preview bersama sehingga tersedia konsisten di seluruh fitur yang menggunakan preview/cetak terpusat. Ukuran cetak ditetapkan 330 × 215 mm.

## 2026-12-04 — Editor soal kuis dan navigasi pengerjaan

- Editor soal kuis online menggunakan pola ruang kerja seperti Wayground: panel daftar pertanyaan di sisi kiri, area edit satu soal, navigasi Sebelumnya/Berikutnya, serta aksi tambah, hapus, dan ubah urutan soal.
- Tampilan pengerjaan siswa diubah menjadi satu soal per tampilan dengan navigasi Sebelumnya/Berikutnya dan indikator progres. Jawaban tetap dipertahankan saat berpindah soal.


## 2026-12-04 — Pengacakan soal kuis per siswa

- Menambahkan pilihan urutan Normal atau Acak per siswa pada pengaturan kuis.
- Mode acak mengacak soal dalam kategori jenis soal yang sama dan menyediakan pengaturan per soal untuk mempertahankan posisi soal yang saling berkaitan.
- Menyimpan urutan soal pada setiap percobaan agar konsisten saat siswa melanjutkan pengerjaan.

## 2026-12-07 — Tautan ringkasan tugas akademik guru

- Indikator Revisi Ajar, Disetujui, Menunggu KS, dan Draft Nilai pada dashboard guru dapat dibuka sebagai tautan menuju daftar terkait.
- Halaman Perangkat Ajar dan Penilaian mendukung filter status dari tautan dashboard, serta menyediakan aksi untuk kembali menampilkan seluruh data.

## 2026-12-07 — Penyederhanaan Dashboard Guru

- Menghapus tautan teks “Dashboard guru” di bagian bawah halaman Presensi Ekskul karena sudah tersedia tombol “Kembali ke dashboard” pada header. Menghilangkan tautan lama yang mengarah ke rute tidak valid; tautan tindakan cepat Dashboard Guru tetap dipertahankan.


## 2026-12-07 — Agenda Bulanan Guru

- Menambahkan tampilan Agenda Bulanan pada menu Agenda guru tanpa mengubah alur Agenda Harian dan presensi.
- Menyediakan pemilih bulan, filter pekan kalender sekolah Senin–Sabtu dengan Minggu sebagai jeda, serta panel agenda mingguan yang dapat dibuka dan ditutup.
- Agenda Bulanan hanya menampilkan DailyAgenda yang sudah digenerate; jadwal rutin yang belum memiliki agenda tidak ditampilkan.
- Pembagian pekan mengikuti kalender sekolah Senin–Sabtu, dengan Minggu sebagai jeda, sehingga jumlah pekan dinamis sesuai bulan (Desember 2026 memiliki lima pekan); daftar menampilkan tanggal, jam, mata pelajaran, kelas, guru pengganti, dan status agenda/presensi.
- Menambahkan dukungan rentang tanggal pada endpoint agenda pribadi agar data satu bulan dimuat dalam satu permintaan dan tetap dibatasi pada guru yang login.

- Perbaikan Agenda Bulanan: pengelompokan pekan mengikuti kalender sekolah Senin–Sabtu dengan Minggu sebagai jeda; rentang pekan pertama ikut dimuat meskipun dimulai pada bulan sebelumnya.


## 2026-12-07
- Menambahkan definisi Pekan Sekolah pada Kaldik: rentang tanggal fleksibel, nomor pekan bulanan dan semester, status efektif/tidak efektif, serta keterangan kegiatan.
- Agenda Bulanan guru menggunakan definisi pekan dari Kaldik dan tetap hanya menampilkan agenda harian yang sudah digenerate.
- Mempertahankan kegiatan Kaldik yang sudah ada; definisi pekan disimpan terpisah dari event agar data libur/ujian/kegiatan tidak tercampur dengan pembagian pekan.


## 2026-12-08 — Konsistensi UI lintas halaman

- Menyelaraskan komponen dasar Button, Card, SurfaceCard, PageHeader, MetricCard, Table, FormField, Badge, EmptyState, dan Container agar memakai ukuran, jarak, radius, border, dan tipografi yang lebih konsisten.
- Header halaman menggunakan permukaan netral berbasis token tema, bukan gradasi dekoratif, agar hierarki konten lebih jelas dan konsisten di light/night mode.
- Memperbaiki ukuran kontrol, fokus keyboard, ruang konten mobile, dan pola tabel scroll horizontal tanpa mengubah alur maupun logika fitur.
- Menyatukan warna permukaan dan teks komponen bersama dengan token tema agar lebih mudah dipelihara pada kedua mode.

## 2026-12-08 — Perjelas ringkasan jadwal dan agenda guru
- Dashboard guru membedakan agenda harian yang sudah digenerate dari sesi jadwal rutin mingguan.
- Pesan kondisi kosong menjelaskan bahwa jadwal rutin tidak otomatis menjadi agenda harian atau presensi.

## 2026-12-08 — Tampilkan jadwal mingguan pada dashboard guru
- Dashboard guru menampilkan tabel jadwal rutin Senin–Sabtu secara lengkap, termasuk hari tanpa jadwal.
- Hari berjalan diberi highlight dan label Hari ini; agenda harian hasil generate tetap ditampilkan terpisah.

## 2026-12-08 — Pindahkan tabel jadwal mingguan ke halaman Jadwal Guru

- Tabel jadwal Senin–Sabtu beserta penanda hari ini ditampilkan pada `/teacher/schedules`, bukan dashboard.
- Dashboard kembali fokus pada ringkasan dan agenda harian; Preview & Cetak serta unduh Excel tetap tersedia pada halaman jadwal.

## 2026-12-08 — Kelompokkan jadwal guru per hari

- Halaman teacher/schedules menampilkan tabel terpisah untuk setiap hari yang memiliki jadwal, mengikuti pola matriks per hari pada halaman Opsek.
- Setiap tabel menampilkan waktu, jam pelajaran, mata pelajaran, kelas, dan ruang; hari ini diberi penanda.

- Tampilan jadwal mengajar guru disusun dalam dua grid pada layar menengah ke atas. Seluruh pratinjau cetak terpusat menampilkan identitas EduFlow dan tanggal cetak di pojok kiri bawah setiap halaman.

- Jadwal mengajar mingguan guru selalu menampilkan Senin–Sabtu, termasuk hari tanpa sesi. Grid dua kolom menggunakan tinggi baris seragam agar kartu kiri dan kanan sejajar.

## 2026-12-09 — Visibilitas tombol sekunder
- Memperjelas seluruh tombol varian `outline` dengan latar abu-abu lembut, border lebih tegas, dan kontras teks yang lebih baik pada light mode.
- Menjaga tampilan dark mode serta status hover dan disabled agar tombol sekunder tetap mudah dikenali di berbagai modul.

## 2026-12-09 — Isolasi beranda akun multi-role
- Dashboard Guru dan Kepala Sekolah memiliki tujuan navigasi yang terpisah; tautan Beranda dari role Guru membuka dashboard Guru meskipun Kepala Sekolah menjadi role utama akun.
- Beranda role tambahan diberi label sesuai role (misalnya Beranda Guru atau Beranda Kepala Sekolah) pada navbar dan kategori Atur Navigasi agar tidak tertukar.

## 2026-12-09 — Pertahankan menu setiap role pada akun multi-role
- Kategori Atur Navigasi tidak lagi menghilangkan menu suatu role hanya karena role lain memiliki tujuan yang sama atau alias URL yang sama.
- Navbar gabungan mempertahankan rute khusus setiap role dan memberi label pembeda pada menu yang serupa, misalnya Pesan Guru dan Pesan Kepala Sekolah.
- Pengaturan posisi menu tetap berbasis rute masing-masing role.


## 2026-12-09 — Urutan navbar akun multi-role
- Navbar utama hanya menampilkan menu role dengan prioritas tertinggi; menu role tambahan ditempatkan berurutan di bagian Lainnya setelah seluruh menu role utama.
- Menu global seperti Bagan Organisasi dan Kalender Pendidikan ditempatkan paling akhir setelah menu semua role.
- Label Beranda Guru/Kepala Sekolah dan label pembeda menu role hanya digunakan pada akun multi-role; akun satu role tetap menggunakan label Beranda.


## 2026-12-09 — Preferensi navigasi independen per role

- Preferensi Atur Navigasi kini disimpan sebagai urutan menu terpisah untuk setiap role pada akun pengguna.
- Pengaturan satu role tidak mengubah role lain; API hanya mengizinkan pembaruan untuk role yang memang dimiliki akun.
- Editor menampilkan kontrol Naik/Turun di dalam kategori role masing-masing, dengan Beranda setiap role tetap di posisi pertama.
- Navbar menggabungkan hasil preferensi sesuai prioritas role, membatasi empat menu utama, menjaga Beranda role tambahan tetap di Lainnya, dan menempatkan fitur global setelah seluruh menu role.


### Penyempurnaan modal Atur Navigasi

- Tombol Tutup pada modal diganti menjadi ikon X.
- Tombol Batal menggunakan warna netral dan tombol Simpan menggunakan warna hijau.
- Kategori menu role pada akun multi-role dibuat collapse secara default agar daftar tidak langsung memanjang; kategori dapat dibuka satu per satu.


## 2026-12-09   Penguatan dashboard dan kewenangan Kepala Sekolah

- Monitoring KBM harian tetap menjadi prioritas pertama dashboard KS dan tidak dihilangkan.
- Menambahkan ringkasan kondisi sekolah dari data reporting aktual: agenda, guru mengajar, siswa tercatat, dan kendala KBM.
- Memperluas akses evaluasi ke laporan siswa, supervisi guru, jurnal kelas, persetujuan surat, laporan, dan audit.
- Menghapus kartu antrean nilai semester dan tindak lanjut yang sebelumnya hanya berupa placeholder dan belum terhubung ke alur persetujuan.
- Memperjelas batas kewenangan: KS memantau dan mensupervisi; Guru/Wali Kelas mengisi data pembelajaran; Opsek/TU menjalankan administrasi sesuai tugas.
- Memperbarui panduan role dan dokumentasi UI Kepala Sekolah.


## 2026-12-09

### Added
- Pusat Supervisi Kepala Sekolah untuk mencatat observasi, temuan, rekomendasi pembinaan, penanggung jawab, target, dan status tindak lanjut.
- Riwayat supervisi dan pembaruan perkembangan tindak lanjut, dilengkapi audit trail.
- Permission khusus principal.supervision.read / principal.supervision.manage untuk Kepala Sekolah; tidak diberikan kepada Root, Super Administrator, atau Operator Sekolah.


## 2026-12-09 - Penyederhanaan navigasi dan beranda Kepala Sekolah

- Menghapus enam kartu pintasan evaluasi dari Beranda KS karena seluruh halaman sudah tersedia melalui navigasi; mengurangi duplikasi dan kepadatan halaman.
- Beranda tetap memprioritaskan agenda yang perlu perhatian, ringkasan kondisi sekolah, dan antrean perangkat ajar yang benar-benar menunggu review.
- Menghapus tautan antrean KBM/kendala yang berulang pada panel antrean; detail tetap tersedia di panel prioritas dan menu KBM.
- Memperjelas label menu menjadi Performa Guru, Monitoring Siswa, Review Perangkat Ajar, Laporan dan Export, serta Jejak Aktivitas.
- Menata panduan KS agar hanya mendokumentasikan alur yang sudah tersedia; menghapus petunjuk approval nilai semester yang belum diimplementasikan.

## 2026-12-10 — Sinkronisasi daftar prioritas KBM KS
- Menghapus batas tampilan enam agenda pada daftar perhatian agar seluruh tujuh agenda belum submit dapat ditampilkan.
- Menyamakan filter belum submit dengan perhitungan backend, termasuk status submit dan keberadaan data presensi.
- Mempertahankan susunan kartu dan grid responsif yang sudah ada; tidak mengubah layout desktop maupun mobile.

## 2026-12-10 — Pagination Performa Guru
- Mengganti tombol muat lebih banyak menjadi pagination enam guru per halaman agar daftar lebih ringkas, terutama di perangkat mobile.
- Memprioritaskan urutan berdasarkan submit terlambat, kelas kosong, belum submit, dan tingkat submit; alfabet hanya pemecah seri terakhir.


## 2026-12-10 — Penjelasan kategori Performa Guru KS
- Mengganti label ringkasan “Ada catatan submit” menjadi “Ada catatan” agar lebih netral dan konsisten dengan filter.
- Menambahkan penjelasan kriteria kategori Perlu perhatian, Ada catatan, dan Aman pada panel Fokus Bacaan KS.
- Mempertahankan aturan klasifikasi dan perhitungan jumlah guru yang sudah berjalan.


## 2026-12-10 — Perapian filter Performa Guru KS
- Menghapus panel Fokus Bacaan KS karena ringkasan kategori sudah tersedia pada kartu filter di atasnya.
- Memadatkan kartu filter kategori; label berada di kiri dan jumlah guru di kanan agar tinggi kartu lebih ringkas.


## 2026-12-10 — Mengembalikan kriteria kategori Performa Guru KS
- Mengembalikan penjelasan kriteria Perlu perhatian, Ada catatan, dan Aman di bawah kartu filter.
- Tetap menghapus panel ringkasan Fokus Bacaan KS yang menduplikasi jumlah kategori; kartu filter tetap ringkas.


## 2026-12-10 — Penyempurnaan layout Monitoring Jurnal KS
- Memperjelas tampilan filter Tingkat, Rombel, dan Tanggal dengan border, latar, indikator dropdown, serta fokus yang konsisten.
- Merapikan hierarki filter, ringkasan kelas, tabel agenda, dan panel catatan agar lebih mudah dipindai serta tetap responsif.
- Mempertahankan alur pemilihan rombel, pemantauan jurnal/presensi, dan pencatatan wali kelas.


## 2026-12-10 — Penyederhanaan pilihan rombel Monitoring Jurnal
- Pilihan rombel menampilkan label singkat seperti A, B, dan C tanpa awalan tingkat.
- Menormalkan penulisan tingkat (termasuk awalan “Kelas” dan angka/romawi) agar tingkat yang sama tidak muncul sebagai opsi ganda.

- Menghapus entri rombel yang hanya berisi nama tingkat (misalnya “VII”) serta menggabungkan label rombel duplikat.
- Membatasi pilihan rombel Monitoring Jurnal KS pada tahun ajaran yang sedang berlaku agar kelas dengan nama sama dari tahun ajaran sebelumnya tidak muncul sebagai duplikat.
- Menampilkan informasi tahun ajaran aktif pada filter Monitoring Jurnal KS agar pengguna mengetahui periode kelas yang sedang dipantau.

## 2026-12-10 — Perbaikan penggabungan jam pada Monitoring Jurnal KS
- Agenda dengan mapel dan guru yang sama digabung jika nomor jam berurutan; untuk agenda normal tanpa nomor jam efektif, kesinambungan waktu digunakan sebagai fallback.
- Penggabungan berhenti saat ada jeda waktu atau berganti tanggal.

## 2026-12-10 — Perapian tabel Monitoring Jurnal KS
- Menghilangkan satuan “JP” dari isi kolom Jumlah Jam.
- Memadatkan kolom waktu, jumlah jam, mapel/guru, jurnal, dan presensi agar kolom Materi lebih lebar.

## 2026-12-10 — Preview Laporan Sekolah KS
- Mengubah halaman Laporan dan Export menjadi Laporan Sekolah dengan preview PDF langsung berdasarkan jenis dan tanggal laporan.
- Mempertahankan unduhan PDF dan Excel sebagai tindakan lanjutan setelah laporan ditinjau.
- Menjadikan /principal/reports sebagai alamat utama dan mengarahkan alamat /principal/exports lama ke halaman baru.

## 2026-12-10
- Laporan Sekolah KS mendukung periode harian dan bulanan. Rekap bulanan mengelompokkan kehadiran per kelas, aktivitas mengajar per guru, kelas kosong, serta presensi siswa. Preview PDF dan ekspor Excel disajikan dalam format tabel.
- Menambahkan laporan catatan supervisi dalam tabel untuk memantau temuan dan tindak lanjut KS.
- Penyempurnaan Laporan Sekolah: tombol kembali, filter rentang tanggal dan semester, pilihan ukuran/orientasi kertas, nomor urut tabel, serta waktu cetak di kiri bawah setiap halaman PDF.


## 2026-12-10
- Merapikan filter Laporan Sekolah menjadi toolbar ringkas dan responsif agar area preview lebih cepat terlihat.
- Membatasi tinggi baris tabel PDF dan menyediakan ruang footer tetap untuk mencegah luapan konten yang memicu halaman kosong.

- Laporan Sekolah: mengganti preview PDF tertanam dengan tabel HTML langsung di halaman dan memakai komponen PrintPreview standar EduFlow untuk cetak.


## 2026-12-11 — Penyempurnaan tabel Laporan Sekolah KS
- Menggabungkan agenda berurutan dengan tanggal, kelas, mapel, dan guru yang sama; kesinambungan ditentukan dari nomor JP atau waktu mulai/selesai.
- Menambahkan kolom Jumlah JP pada laporan detail kehadiran dan guru mengajar.
- Memindahkan akses Unduh Excel ke PrintPreview standar dan menghapus tombol unduh terpisah pada halaman.
- Mengganti kode semester EVEN/ODD menjadi Semester Genap/Ganjil pada pilihan periode.
- Menyeragamkan label navigasi menjadi “Kembali ke dashboard”.

- Pilihan semester cukup menampilkan label Ganjil/Genap tanpa prefix “Semester”.
- Memperpendek dan menyeragamkan judul kolom menjadi “Jml. JP”.
- Pada periode harian, menyembunyikan kolom tanggal dan menampilkan rentang jam mengajar (HH:mm - HH:mm) untuk laporan agenda.

- Standarisasi tampilan waktu menggunakan format 24 jam `HH:mm` (contoh `07:00 - 08:45`) pada laporan dan ringkasan agenda; label jumlah jam pelajaran pada tabel laporan disingkat konsisten menjadi `Jml. JP`.

- Menyeragamkan tabel pemantauan jurnal KS (/principal/journals): judul kolom menjadi Jml. JP dan rentang waktu mengikuti format HH:mm - HH:mm.
## 2026-12-30 — Pengamanan Endpoint Keuangan dan Invalidasi Sesi

- Endpoint `/finance/*` tidak lagi publik dan seluruhnya memerlukan permission `finance.read`; baseline grant diberikan kepada Operator Sekolah dan TU, serta diwarisi Root sesuai pola permission baseline.
- Menambahkan `authVersion` pada user dan access token. JWT guard memeriksa versi token terhadap database pada setiap request sehingga access token lama ditolak setelah perubahan role atau permission.
- Perubahan role user dan matriks permission kini menaikkan versi otorisasi user terdampak serta mencabut refresh token aktif dalam transaksi yang sama.
- Menambahkan migrasi database dan memperbarui dokumentasi matriks permission.


## 2026-12-31 — Aktivasi Massal Portal Wali
- Menambahkan menu Opsek → Lainnya → Aktivasi Portal Wali untuk membuat kode aktivasi Telegram wali secara massal.
- Hasil kode ditampilkan satu kali, dapat disalin atau dicetak, dan dilengkapi panduan pembagian kode secara privat.
- Endpoint pembuatan kode menggunakan permission academic.manage agar tersedia bagi Operator Sekolah tanpa membuka akses berdasarkan kontak wali.


## 2026-12-31 — Pemulihan Akses Telegram Portal Wali
- Menambahkan pencarian wali untuk pemulihan akses dengan kontak yang disamarkan dan hasil terbatas.
- Operator Sekolah dapat memutus tautan Telegram lama dan menerbitkan kode aktivasi baru setelah verifikasi identitas langsung di sekolah serta mengisi catatan verifikasi.
- Pemulihan mencabut OTP, token tautan, dan sesi Portal yang masih aktif; tindakan dicatat ke AuditLog.
- Memperbarui dokumentasi alur aktivasi, pemulihan, dan ketentuan keamanan Portal Wali.

- Perbaikan akses Portal Wali: `/parent-portal` ditetapkan sebagai halaman publik sehingga tidak dialihkan ke dashboard login KBM; autentikasi tetap menggunakan alur aktivasi dan OTP Telegram tersendiri.

- Menyeragamkan tampilan login Portal Wali dengan login KBM dan Portal Siswa tanpa mengubah mekanisme autentikasi Telegram dan OTP.


## 31 Desember 2026
- Menyatukan kerangka visual halaman login KBM, Portal Siswa, dan Portal Orang Tua melalui komponen layout bersama tanpa menyatukan alur autentikasinya.
- Menambahkan halaman `/student-login` dan tautan akses Portal Siswa di landing page.
