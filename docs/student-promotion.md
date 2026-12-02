# Rekomendasi Kenaikan Kelas dan Kelulusan

## Prinsip kewenangan
- Guru mata pelajaran menyelesaikan penilaian dan memberi masukan capaian belajar.
- TU menyediakan data pendukung administrasi, kehadiran, serta pemantauan jurnal; TU tidak menetapkan rekomendasi akademik.
- Wali kelas menyusun rekomendasi individual (naik, perlu pembahasan, atau tidak naik) disertai catatan dan masukan guru.
- Rekomendasi dibahas dalam rapat dewan guru. Keputusan rapat adalah hasil final sekolah.
- Opsek mencatat keputusan rapat dan memproses enrollment tahun ajaran tujuan.

## Alur aplikasi
1. Wali kelas membuka menu Rekomendasi Kenaikan Kelas pada kelas binaannya.
2. Wali kelas memilih rekomendasi dan mengisi catatan pertimbangan setiap siswa.
3. Opsek membuka Kenaikan Kelas & Kelulusan, memilih tahun ajaran asal dan tujuan.
4. Opsek mengisi keputusan rapat untuk siswa yang diproses: naik kelas, tinggal kelas, atau lulus. Siswa yang masih bersekolah harus dipetakan ke kelas tujuan.
5. Sistem menutup enrollment tahun ajaran asal dan membuat enrollment baru pada tahun ajaran tujuan. Siswa lulus tidak dibuatkan enrollment baru.

## Perlindungan data
- Identitas Student, NIS/NISN, akun siswa, wali, nilai, presensi, jurnal, dan transaksi historis tidak dihapus atau diganti.
- StudentEnrollment lama dipertahankan sebagai riwayat dengan isActive=false dan endedAt terisi.
- Kelulusan mengubah `Student.academicStatus` menjadi `ALUMNI`; kenaikan/tinggal kelas menetapkan kembali `ACTIVE`.
- `Student.isActive` tidak diubah saat lulus karena status data siswa berbeda dari status akademik. Relasi `Student.userId` dan akun `User` tetap dipertahankan agar alumni tetap dapat login.
- Status akademik tersedia sebagai `ACTIVE`, `ALUMNI`, `TRANSFERRED`, dan `INACTIVE`; status awal siswa adalah `ACTIVE`.
- Rekomendasi tidak otomatis menjadi keputusan final.
- Proses finalisasi berada dalam transaksi database; jika ada validasi gagal, seluruh proses dibatalkan.
- Keputusan dicatat bersama tanggal rapat, catatan rapat, pencatat, dan waktu proses.

## Catatan operasional
- Rekomendasi saat ini berupa pertimbangan wali kelas. Rekap nilai, jurnal TU, presensi, dan catatan guru tetap menjadi bahan telaah rapat, bukan penentu otomatis.
- Finalisasi hanya memproses siswa yang dipilih Opsek. Siswa yang tidak dipilih tidak diubah.
- Kelas tujuan harus berasal dari tahun ajaran tujuan.

## Alumni dan E-Rapor
- Alumni tetap berada pada tabel `Student` yang sama. Tidak ada pemindahan atau duplikasi identitas ke tabel Alumni.
- Riwayat kelas tetap tersimpan pada `StudentEnrollment`; modul E-Rapor nantinya harus mengacu pada siswa dan enrollment/tahun ajaran terkait agar rapor lintas tahun tetap dapat diakses.
- Status ALUMNI tidak memberi hak mengubah nilai atau data akademik. Akses E-Rapor alumni dirancang hanya-baca dan terbatas pada data miliknya sendiri saat modul tersebut dibangun.
