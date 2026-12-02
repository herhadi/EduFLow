# E-Rapor Siswa

## Tujuan
Portal E-Rapor menampilkan riwayat akademik milik siswa yang sedang login. Satu identitas Student tetap dipakai sepanjang masa sekolah; siswa berstatus ALUMNI tetap dapat melihat rapor historis menggunakan akun yang sama.

## Sumber data
E-Rapor membaca data existing, tanpa membuat tabel nilai paralel:
- Student dan StudentEnrollment untuk identitas dan riwayat kelas per tahun ajaran.
- SchoolYear dan Semester untuk periode rapor.
- Assessment dan AssessmentScore untuk nilai per mata pelajaran.
- AttendanceItem yang sudah disubmit untuk rekap kehadiran.
- TeachingJournal berstatus SUBMITTED/LOCKED untuk tujuan dan capaian pembelajaran.
- ExtracurricularEnrollment dan ExtracurricularAttendance untuk aktivitas ekstrakurikuler.

## Perhitungan nilai
Hanya komponen penilaian berstatus SUBMITTED atau LOCKED yang dihitung. Nilai setiap komponen dinormalisasi terhadap maxScore lalu dikalikan weight. Nilai akhir mata pelajaran adalah rata-rata berbobot komponen yang memiliki nilai:
`sum((score / maxScore) * 100 * weight) / sum(weight)`.
Komponen draft dan komponen tanpa nilai tidak berkontribusi. Rata-rata semester adalah rata-rata nilai akhir mata pelajaran yang tersedia. Rumus ini merupakan rekap teknis awal; kebijakan nilai rapor resmi sekolah (KKTP, pembulatan, rentang predikat, dan formula nilai akhir) perlu dikonfirmasi sebelum digunakan sebagai dokumen resmi.

## Endpoint
- `GET /student-grades/rapor/mine`: mengambil rapor seluruh riwayat enrollment milik akun siswa yang sedang login. Tidak menerima studentId dari client, sehingga tidak dapat meminta rapor siswa lain.
- Data dikelompokkan per enrollment, tahun ajaran, dan semester.
- Alumni menggunakan endpoint yang sama; status akademik hanya memengaruhi label tampilan, bukan menghapus akses historis.

## Antarmuka
- `/student/rapor`: pemilihan tahun ajaran/semester, nilai mapel beserta rincian komponen, rekap presensi, capaian dari jurnal guru, dan rekap ekstrakurikuler.
- Menu Rapor Saya tersedia di navigasi siswa dan dashboard siswa.
- Tampilan responsif dan mendukung dark mode.

## Batasan tahap awal
- Belum ada narasi/catatan pribadi wali kelas karena model data khususnya belum tersedia.
- Belum ada pengaturan KKTP/predikat dan formula nilai rapor resmi.
- Belum ada layout cetak/PDF rapor resmi dan tanda tangan.
- Data rapor mengikuti data yang sudah disubmit; belum ada workflow penguncian/pengesahan rapor per semester.
- E-Rapor harus diuji dengan akun siswa aktif dan akun alumni yang memiliki data nilai/presensi historis sebelum dipakai secara operasional.
