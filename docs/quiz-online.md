# Kuis Online EduFlow

## Tujuan dan prinsip

Kuis online merupakan mode tambahan pada Penilaian Harian. Alur penilaian manual tetap menjadi perilaku bawaan (`Assessment.mode = MANUAL`) dan tidak berubah. Kuis online terhubung ke satu komponen `Assessment` (`mode = ONLINE`) sehingga hasil akhirnya dapat masuk ke rekap nilai yang sama.

## Editor soal dan navigasi pengerjaan

- Guru mengelola soal melalui modal editor satu soal per tampilan; daftar soal tidak lagi menumpuk sebagai formulir panjang pada halaman pengaturan.
- Editor menyediakan panel daftar pertanyaan di sisi kiri, area kerja untuk satu soal, navigasi Sebelumnya/Berikutnya, serta aksi tambah, hapus, dan ubah urutan soal. Pengaturan tipe soal, bobot, opsi, dan kunci jawaban tetap tersedia. Draft setiap soal tetap berada pada state formulir sampai guru menyimpan konfigurasi kuis.
- Siswa mengerjakan satu soal per tampilan dengan navigasi Sebelumnya/Berikutnya dan indikator progres. Jawaban setiap soal tetap tersimpan pada draft jawaban ketika siswa berpindah soal; tombol simpan jawaban dan kirim kuis tetap tersedia.

## Alur guru

1. Guru memilih agenda mengajar dan membuat komponen penilaian seperti alur Penilaian Harian.
2. Guru memilih mode Manual atau Kuis Online.
3. Untuk kuis online, guru mengatur instruksi, waktu buka/tutup, durasi, jumlah percobaan default, kebijakan nilai, serta pengacakan soal/pilihan.
4. Guru membuat soal pilihan tunggal, pilihan jamak, atau isian singkat; setiap soal memiliki bobot. Kunci jawaban tidak pernah dikirim ke tampilan siswa sebelum penyerahan.
5. Guru dapat memberi pengecualian per siswa: jumlah percobaan dan rentang waktu khusus, disertai alasan.
6. Pengaturan pengecualian ditampilkan melalui satu dropdown pemilih siswa; detail hanya muncul untuk siswa yang dipilih agar daftar kelas tidak memenuhi halaman. Guru dapat berpindah siswa tanpa kehilangan perubahan lokal pada form sebelum disimpan.
6. Guru memantau percobaan, jawaban, hasil, dan analisis. Jawaban uraian memerlukan pemeriksaan guru.
6. Panel hasil penilaian kuis menampilkan riwayat percobaan 10 data per halaman dengan navigasi sebelumnya/berikutnya dan informasi rentang data.

- Daftar siswa pada bagian Input Penilaian ditampilkan maksimal 10 siswa per halaman. Perpindahan halaman tidak menghapus nilai atau catatan yang telah dimasukkan pada draft.

## Alur siswa

1. Siswa masuk menggunakan akun yang ditautkan ke data siswa.
2. Siswa hanya melihat kuis yang dipublikasikan dan ditujukan kepada kelas/tahun ajaran pada enrollment aktifnya.
3. Saat memulai, server memeriksa jadwal, batas percobaan, status kuis, dan pengecualian individual. Server menetapkan nomor percobaan dan waktu kedaluwarsa.
4. Jawaban tersimpan sebagai draft selama pengerjaan dan dikirim saat siswa menyerahkan atau waktu habis.
5. Siswa tidak dapat mengubah percobaan yang telah diserahkan.

## Percobaan dan nilai akhir

- Guru menetapkan batas percobaan default; siswa tertentu dapat memperoleh batas dan jendela waktu berbeda.
- Riwayat setiap percobaan dipertahankan.
- Kebijakan nilai akhir: `HIGHEST` (tertinggi), `LATEST` (terakhir), atau `FIRST` (pertama).
- Pengecualian tidak mengubah batas siswa lain dan dapat diatur atau diperbarui setelah kuis dipublikasikan.
- Pengecualian per siswa mencakup jumlah percobaan, waktu mulai, waktu akhir, dan alasan; batas yang dikosongkan mengikuti jadwal umum kuis.
- Kuis yang sudah ditutup dapat dibuka khusus bagi siswa tertentu melalui override waktu; siswa melihat jadwal efektifnya pada daftar kuis.
- Soal objektif dikoreksi otomatis di server. Isian singkat dapat diperiksa guru; nilai final baru dihitung setelah pemeriksaan.

## Model data

- `Assessment`: konteks akademik dan mode Manual/Online.
- `OnlineQuiz`: pengaturan kuis dan kebijakan percobaan/nilai.
- `QuizQuestion` dan `QuizOption`: soal, opsi, kunci, bobot, dan urutan.
- `QuizStudentOverride`: batas percobaan dan waktu khusus per siswa.
- `QuizAttempt` dan `QuizAnswer`: riwayat percobaan dan jawaban.
- `Student.userId`: pengaitan satu akun login ke satu data siswa; nullable agar data siswa lama tetap kompatibel.

## Keamanan dan integritas

- Otorisasi dilakukan di server, bukan hanya menyembunyikan menu.
- Kunci jawaban tidak dikirim dalam endpoint siswa.
- Server memvalidasi kepemilikan enrollment, waktu, status publikasi, batas percobaan, serta kepemilikan soal/opsi.
- Nilai dan status attempt dihitung di server; klien tidak boleh mengirim nilai.
- Percobaan yang telah dikirim bersifat immutable kecuali koreksi guru yang tercatat.

## Catatan implementasi

Relasi `Student.userId` menautkan satu akun login khusus siswa ke satu data siswa. Operator Sekolah dapat membuka Master Administrasi → Akun Login Siswa untuk melihat pratinjau, lalu secara eksplisit menjalankan provisioning akun bagi siswa dengan `isActive=true`, `academicStatus=ACTIVE`, dan NIS valid. Username memakai NIS; password awal mengikuti `DEFAULT_USER_PASSWORD` dan dikenali sistem sebagai password yang wajib diganti saat login pertama. Akun mendapat role `siswa` saja dan langsung ditautkan ke data siswa. Akun yang sudah tertaut, NIS kosong/tidak valid, NIS duplikat, atau username yang sudah digunakan dilewati dan dilaporkan. Alumni, siswa nonaktif, dan akun yang sudah ada tidak diubah.


## Endpoint yang tersedia

Guru (memerlukan permission penilaian):
- GET /student-grades/assessments/:assessmentId/quiz — membaca konfigurasi, soal, kunci, dan pengecualian milik guru.
- PUT /student-grades/assessments/:assessmentId/quiz — menyimpan konfigurasi dan soal selama kuis belum dipublikasikan dan belum memiliki percobaan.
- POST /student-grades/assessments/:assessmentId/quiz/publish — memublikasikan kuis setelah validasi soal dan kunci.
- PATCH /student-grades/assessments/:assessmentId/quiz/overrides — menyimpan jumlah percobaan dan waktu khusus per siswa.
- GET /student-grades/assessments/:assessmentId/quiz/results — membaca riwayat percobaan dan jawaban.

Siswa (memerlukan access token dan relasi Student.userId):
- GET /student-grades/quizzes/mine — menampilkan kuis yang cocok dengan enrollment aktif.
- POST /student-grades/quizzes/:quizId/attempts — memulai atau melanjutkan percobaan.
- GET /student-grades/quiz-attempts/:attemptId — mengambil soal tanpa kunci jawaban.
- PATCH /student-grades/quiz-attempts/:attemptId/answers — menyimpan jawaban sementara.
- POST /student-grades/quiz-attempts/:attemptId/submit — mengirim dan mengoreksi soal objektif di server.

Identitas siswa diturunkan dari akun login; klien tidak mengirim studentId untuk mengakses kuis. Akun dapat disiapkan secara massal melalui Master Administrasi → Akun Login Siswa setelah Opsek meninjau pratinjau dan menekan tombol konfirmasi. Proses hanya membuat akun bagi siswa aktif dengan NIS yang valid, tidak menimpa akun lama, dan mencatat setiap akun baru pada AuditLog.

- PATCH /student-grades/assessments/:assessmentId/quiz/attempts/:attemptId/grade — guru memberi nilai manual pada jawaban isian; nilai akhir mengikuti kebijakan percobaan kuis.

- GET /student-grades/students/accounts/provision-preview — Opsek (`academic.manage`) melihat ringkasan siswa yang siap dibuatkan akun dan daftar data yang dilewati.
- POST /student-grades/students/accounts/provision — Opsek (`academic.manage`) membuat akun login siswa setelah tindakan konfirmasi pada UI; username memakai NIS, password awal memakai `DEFAULT_USER_PASSWORD`, role `siswa`, dan relasi `Student.userId` diisi dalam transaksi.
- PATCH /student-grades/students/:studentId/account — Opsek (`academic.manage`) menautkan akun siswa yang sudah ada dan menetapkan role siswa.


## Aturan batas waktu dan jawaban kosong

- Percobaan yang melewati `expiresAt` ditandai `EXPIRED` saat siswa mencoba menyimpan jawaban atau memulai kembali kuis. Percobaan yang sudah kedaluwarsa tidak dapat dikirim atau diedit.
- Sistem menyimpan placeholder jawaban meskipun siswa membiarkan soal kosong. Dengan demikian guru tetap dapat melihat soal isian yang tidak dijawab dan memberikan nilai 0 saat koreksi.

## Pemeriksaan dan finalisasi jawaban uraian

- Saat siswa mengirim kuis, sistem memastikan setiap soal uraian memiliki baris jawaban, termasuk jawaban kosong. Jawaban kosong tetap dapat dinilai guru dengan nilai 0.
- Guru harus mengisi nilai untuk seluruh soal uraian dalam satu proses koreksi sebelum skor percobaan difinalisasi dan disinkronkan ke Penilaian Harian.
- Skor percobaan yang masih menunggu koreksi tidak diperlakukan sebagai skor final. Setelah seluruh uraian dikoreksi, kebijakan `HIGHEST`, `LATEST`, atau `FIRST` diterapkan pada percobaan yang telah memiliki skor.
- Untuk percobaan lama yang belum memiliki rekam jawaban uraian kosong, panel hasil tetap menampilkan placeholder sehingga guru dapat mengoreksi dan menyelesaikannya tanpa mengulang kuis.


## Pengacakan soal per siswa

- Guru dapat memilih urutan **Normal** (urutan sama untuk semua siswa) atau **Acak per siswa**.
- Pada mode acak, soal diacak di dalam kelompok jenis soal yang sama: pilihan tunggal, pilihan jamak, dan esai/isian singkat. Posisi kelompok jenis tetap mengikuti susunan yang dibuat guru.
- Setiap soal memiliki opsi **Boleh diacak dalam kategori ini**. Nonaktifkan untuk soal yang harus tetap pada urutan tertentu atau bergantung pada soal sebelumnya. Soal tersebut menjadi penanda posisi tetap.
- Urutan hasil pengacakan disimpan pada percobaan siswa, sehingga saat siswa melanjutkan atau membuka ulang percobaan, urutan soalnya tidak berubah.
- Mode pengacakan tidak mengubah isi, bobot, kunci jawaban, maupun perhitungan nilai.


## Navigasi Draft Nilai dari Dashboard Guru

Indikator Draft Nilai pada ringkasan Tugas Akademik membuka halaman Penilaian dengan filter status Draft dan Perlu Revisi. Guru dapat menghapus filter untuk kembali melihat seluruh penilaian.
