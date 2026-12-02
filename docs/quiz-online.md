# Kuis Online EduFlow

## Tujuan dan prinsip

Kuis online merupakan mode tambahan pada Penilaian Harian. Alur penilaian manual tetap menjadi perilaku bawaan (`Assessment.mode = MANUAL`) dan tidak berubah. Kuis online terhubung ke satu komponen `Assessment` (`mode = ONLINE`) sehingga hasil akhirnya dapat masuk ke rekap nilai yang sama.

## Alur guru

1. Guru memilih agenda mengajar dan membuat komponen penilaian seperti alur Penilaian Harian.
2. Guru memilih mode Manual atau Kuis Online.
3. Untuk kuis online, guru mengatur instruksi, waktu buka/tutup, durasi, jumlah percobaan default, kebijakan nilai, serta pengacakan soal/pilihan.
4. Guru membuat soal pilihan tunggal, pilihan jamak, atau isian singkat; setiap soal memiliki bobot. Kunci jawaban tidak pernah dikirim ke tampilan siswa sebelum penyerahan.
5. Guru dapat memberi pengecualian per siswa: jumlah percobaan dan rentang waktu khusus, disertai alasan.
6. Guru memantau percobaan, jawaban, hasil, dan analisis. Jawaban uraian memerlukan pemeriksaan guru.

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
- Pengecualian tidak mengubah batas siswa lain.
- Kuis yang sudah ditutup dapat dibuka khusus bagi siswa tertentu melalui override waktu.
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

Relasi `Student.userId` merupakan fondasi untuk akun siswa. Pengaitan akun harus dilakukan melalui alur pengelolaan akun yang berizin; jangan otomatis membuat kredensial default atau menautkan akun hanya berdasarkan nama. Migrasi menambahkan kolom nullable sehingga tidak mengubah akun atau data siswa yang sudah ada.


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

Identitas siswa diturunkan dari akun login; klien tidak mengirim studentId untuk mengakses kuis. Akun siswa belum otomatis dibuat atau ditautkan oleh fitur ini. Pengaitan akun harus dilakukan melalui proses administrasi yang terotorisasi sebelum siswa dapat membuka menu Kuis Saya.

- PATCH /student-grades/assessments/:assessmentId/quiz/attempts/:attemptId/grade — guru memberi nilai manual pada jawaban isian; nilai akhir mengikuti kebijakan percobaan kuis.

- PATCH /student-grades/students/:studentId/account — operator sekolah dengan permission academic.manage menautkan akun login dan memberi role siswa.


## Aturan batas waktu dan jawaban kosong

- Percobaan yang melewati `expiresAt` ditandai `EXPIRED` saat siswa mencoba menyimpan jawaban atau memulai kembali kuis. Percobaan yang sudah kedaluwarsa tidak dapat dikirim atau diedit.
- Sistem menyimpan placeholder jawaban meskipun siswa membiarkan soal kosong. Dengan demikian guru tetap dapat melihat soal isian yang tidak dijawab dan memberikan nilai 0 saat koreksi.
