# Attendance Workflow: Guru Dan Siswa

Attendance workflow berpusat pada `DailyAgenda`. Guru tidak melakukan presensi terhadap `Schedule`.

## Aktor

- Guru: melihat agenda, mulai KBM, mengisi aktivitas, dan mencatat presensi.
- Siswa: menjadi objek presensi dalam agenda kelas.
- Operator: memantau agenda tertunda, kelas kosong, dan koreksi administratif.
- Wali kelas: melihat rekap kelas dan menindaklanjuti siswa bermasalah.
- Kepala sekolah: melihat monitoring dan laporan harian.
- Wali murid: menerima summary atau notifikasi penting melalui relasi `StudentGuardian`.

## Status Agenda

| Status | Makna |
| --- | --- |
| `SCHEDULED` | Agenda sudah dibuat tetapi KBM belum dimulai |
| `IN_PROGRESS` | Guru sudah mulai aktivitas KBM |
| `COMPLETED` | KBM selesai dan presensi tersimpan |
| `CANCELLED` | Agenda dibatalkan karena alasan valid |
| `EMPTY` | Kelas kosong atau guru tidak hadir |

## State Attendance

`DailyAgenda.status` menggambarkan kondisi agenda KBM. `Attendance.state` menggambarkan workflow presensi.

| State | Makna | Dampak |
| --- | --- | --- |
| `DRAFT` | Presensi sedang diisi guru | Belum masuk summary final |
| `SUBMITTED` | Guru sudah mengirim presensi | Siap dicek atau disetujui |
| `APPROVED` | Presensi disetujui operator atau wali kelas | Masuk summary dan laporan resmi |
| `CORRECTION_REQUESTED` | Ada permintaan koreksi | Guru atau operator harus memperbaiki |
| `CORRECTED` | Presensi sudah dikoreksi | Perlu approval ulang |
| `LOCKED` | Presensi dikunci setelah periode validasi | Tidak bisa diubah tanpa proses khusus |
| `VOID` | Presensi dibatalkan | Tidak masuk summary final |

## Transisi State Attendance

```text
DRAFT -> SUBMITTED
SUBMITTED -> APPROVED
SUBMITTED -> CORRECTION_REQUESTED
CORRECTION_REQUESTED -> CORRECTED
CORRECTED -> APPROVED
APPROVED -> LOCKED
DRAFT -> VOID
SUBMITTED -> VOID
```

Aturan:

- `DRAFT` dibuat saat guru mulai presensi atau sistem membuat sesi presensi.
- `SUBMITTED` dibuat saat guru selesai mengisi dan mengirim presensi.
- Submit normal hanya boleh dilakukan pada tanggal agenda yang sama.
- Jika guru submit setelah jam selesai agenda plus toleransi 15 menit tetapi masih pada tanggal yang sama, presensi tetap diterima dan dashboard KS menandainya sebagai submit terlambat.
- Jika sudah berganti tanggal, guru tidak dapat submit normal. Guru harus mengirim pengajuan presensi terlambat yang masuk ke Kepala Sekolah dan operator sekolah, bukan ke wali kelas.
- Approval hanya dilakukan pada `SUBMITTED` atau `CORRECTED`.
- `APPROVED` dipakai sebagai dasar summary resmi.
- `CORRECTION_REQUESTED` wajib menyimpan `correctionNote`.
- `CORRECTED` wajib menghasilkan audit `before` dan `after`.
- `LOCKED` menutup perubahan normal setelah summary atau batas waktu.
- `VOID` dipakai untuk pembatalan presensi yang valid, bukan penghapusan data.
- Kelas kosong divalidasi dari `DailyAgenda.status = EMPTY` dan tidak memiliki attendance valid.
- Perubahan state wajib menyimpan actor: submitter, approver, corrector, atau locker.
- Transisi selain daftar valid di atas harus dianggap invalid kecuali ada proses administratif khusus.

## Flow Sebelum KBM

```text
Schedule aktif
  -> Scheduler enqueue attendance:generate-agenda
  -> Worker membuat DailyAgenda untuk tanggal berjalan
  -> Scheduler enqueue teacher:reminder
  -> Guru menerima reminder sebelum jam mengajar
```

## Flow Guru Mengajar

```text
Guru login
  -> membuka agenda hari ini
  -> memilih agenda kelas
  -> mulai KBM
  -> DailyAgenda status IN_PROGRESS
  -> mengisi materi atau catatan aktivitas
  -> mengisi presensi siswa
  -> Attendance state SUBMITTED
  -> menyelesaikan KBM
  -> DailyAgenda status COMPLETED
```

## Flow Presensi Siswa

```text
Guru membuka daftar siswa kelas
  -> sistem menampilkan siswa berdasarkan StudentEnrollment aktif pada classId agenda dan schoolYearId agenda
  -> guru memilih status setiap siswa
  -> status: PRESENT, SICK, EXCUSED, ABSENT
  -> sistem membuat atau memakai Attendance milik agenda
  -> sistem menyimpan AttendanceItem
  -> sistem publish attendance.student.recorded
  -> jika ABSENT, sistem publish attendance.student.absent
```

Saat membuka presensi, seluruh siswa aktif berstatus `PRESENT` sebagai nilai awal. Guru dapat mengubahnya menjadi `SICK`, `EXCUSED`, atau `ABSENT`, lalu mengambil foto kelas melalui tombol kamera global pada perangkat. Foto kelas diberi watermark waktu pengambilan dan lokasi jika browser mengizinkan GPS, dikompresi sebelum upload, lalu disimpan privat pada lampiran `Attendance` bersama metadata `classPhotoTakenAt`, latitude, longitude, dan akurasi lokasi. Saat submit, sistem mengantrekan summary harian untuk wali murid.

Kepala Sekolah memantau agenda harian dari `/principal/kbm`. Daftar kelas tampil ringkas per agenda dan detail materi, checklist, kendala, foto kelas, serta metadata lokasi/waktu dibuka melalui expand agar pemantauan dari HP tidak terlalu panjang.

## Flow Kelas Kosong

```text
Agenda melewati batas toleransi mulai KBM
  -> Worker mengecek DailyAgenda status SCHEDULED
  -> sistem menandai DailyAgenda status EMPTY
  -> publish attendance.class.empty
  -> notifikasi ke operator atau kepala sekolah
  -> masuk laporan harian
```

## Flow Koreksi Presensi

```text
Guru atau operator mengubah presensi
  -> sistem validasi permission attendance.manage
  -> Attendance state CORRECTION_REQUESTED jika koreksi diminta reviewer
  -> sistem menyimpan perubahan
  -> Attendance state CORRECTED
  -> sistem membuat AuditLog before dan after
  -> jika perubahan penting, publish attendance.student.recorded
```

## Flow Approval

```text
Operator atau wali kelas membuka presensi SUBMITTED/CORRECTED
  -> validasi kelengkapan AttendanceItem
  -> jika valid, Attendance state APPROVED
  -> jika belum valid, Attendance state CORRECTION_REQUESTED
  -> sistem membuat AuditLog
```

## Flow Lock Summary

```text
Summary harian berjalan
  -> mengambil Attendance state APPROVED
  -> membuat rekap resmi
  -> Attendance state LOCKED setelah periode koreksi selesai
```

## Aturan Validasi

- Agenda harus berada pada semester aktif.
- Guru hanya dapat mengelola agenda yang ditugaskan, kecuali memiliki permission administratif.
- Satu `DailyAgenda` hanya boleh memiliki satu `Attendance`.
- Presensi siswa harus unik per `attendanceId` dan `studentId`.
- Siswa yang muncul dalam presensi berasal dari `StudentEnrollment.isActive = true`.
- `AttendanceItem` wajib menyimpan `enrollmentId` agar histori kelas saat presensi tidak hilang.
- Submit, approval, koreksi, dan lock wajib menyimpan actor user pada `Attendance`.
- Attendance `APPROVED` masih bisa dikoreksi melalui state `CORRECTION_REQUESTED`.
- Attendance `LOCKED` tidak bisa dikoreksi tanpa proses pembukaan khusus.
- Semua koreksi presensi wajib masuk audit.
- Notifikasi wali murid memakai `StudentGuardian` dan tidak dikirim langsung dari service presensi.

## Output Workflow

- `Attendance`
- `AttendanceItem`
- perubahan status `DailyAgenda`
- `AuditLog`
- event domain attendance
- queue job notifikasi atau summary
- data reporting harian

## Batas Domain: Presensi vs Jurnal Pembelajaran

Presensi tetap berada pada `Attendance` dan `AttendanceItem`. Materi dan pelaksanaan pembelajaran disimpan pada `TeachingJournal` yang terhubung langsung ke `DailyAgenda`, bukan sebagai kolom jurnal di Attendance.

```text
DailyAgenda SCHEDULED -> guru mulai KBM -> IN_PROGRESS
  -> isi TeachingJournal (DRAFT)
  -> isi Attendance dan AttendanceItem
  -> submit presensi melalui workflow Attendance
  -> submit jurnal secara terpisah
  -> COMPLETED setelah syarat penyelesaian KBM terpenuhi
```

Jurnal dan presensi memiliki status independen. Submit jurnal tidak menyetujui presensi; approval presensi tidak mengunci jurnal. Status agenda tidak disimpulkan hanya dari salah satu status tersebut. Jurnal Kelas adalah rekap agenda, status jurnal, ringkasan presensi sesuai akses, dan catatan wali kelas. Detail ada di `docs/journal-workflow.md`.


## Agenda Bulanan Guru

Menu Agenda menyediakan dua tampilan: Agenda Harian untuk membuka kelas dan menyelesaikan presensi seperti alur yang sudah ada, serta Agenda Bulanan untuk meninjau agenda mengajar per bulan. Agenda bulanan dapat difilter menjadi pekan kalender sekolah Senin–Sabtu; hari Minggu menjadi jeda antarpekan, dan rentang pekan pertama dapat dimulai pada bulan sebelumnya. Setiap pekan dapat diperluas atau diringkas. Tampilan hanya menampilkan DailyAgenda yang sudah digenerate. Jadwal rutin yang belum memiliki DailyAgenda tidak ditampilkan.


## Kalender Pendidikan dan pekan sekolah

- Kalender Pendidikan tetap menggunakan data kegiatan (`AcademicCalendarEvent`) untuk libur, ujian, kegiatan sekolah, upacara, dan hari non-KBM.
- Definisi pekan sekolah disimpan terpisah (`AcademicCalendarWeek`) agar rentang tanggal, bulan penempatan, nomor pekan bulanan, nomor pekan semester, status efektif, dan keterangan kegiatan mengikuti Kaldik yang diinput Operator Sekolah.
- Pekan dapat melintasi batas bulan; `monthKey` menentukan bulan pada tampilan, sedangkan `startsAt` dan `endsAt` menentukan rentang tanggal sebenarnya.
- Agenda Bulanan guru membaca definisi pekan Kaldik dan hanya menampilkan `DailyAgenda` yang sudah digenerate. Jadwal rutin tidak diproyeksikan menjadi agenda.
- Pekan kosong tetap ditampilkan dengan keterangan Kaldik agar guru dapat melihat pekan efektif maupun tidak efektif.
- Hak baca Kaldik tetap untuk seluruh role selain Root; pengelolaan kegiatan dan pekan hanya untuk Operator Sekolah.
