# Pedoman UI EduFlow

## Prinsip

- Sederhana, informatif, padat, dan mengutamakan isi daripada dekorasi.
- Gunakan pola komponen bersama sebelum membuat variasi baru per halaman.
- Pertahankan seluruh alur, hak akses, dan perilaku fitur saat melakukan penyegaran visual.
- Pastikan semua halaman nyaman digunakan pada layar ponsel, tablet, dan desktop.
- Seluruh komponen wajib mendukung light mode dan night mode.

## Pola visual

- Gunakan token tema `--app-bg`, `--surface-solid`, `--surface-soft`, `--surface-muted`, `--border`, `--text`, dan `--text-soft` untuk warna dasar.
- Gunakan `PageHeader` untuk judul dan deskripsi halaman; hindari hero dekoratif yang bersaing dengan konten.
- Gunakan `Card` atau `SurfaceCard` untuk pengelompokan informasi dengan radius sedang dan padding ringkas.
- Gunakan `MetricCard` untuk angka ringkasan; label harus jelas dan nilai menjadi fokus.
- Gunakan `StatCard` untuk kartu statistik dengan varian compact (padding kecil) atau regular (padding normal). Mendukung tone warna dan link opsional.
- Gunakan `SectionCard` untuk section dengan judul, deskripsi, dan konten. Mendukung action slot di kanan atas.
- Gunakan `FocusCard` untuk menyorot area prioritas atau fokus utama dengan border biru.
- Gunakan `PriorityCard` untuk kartu prioritas dengan tema warna (emerald, blue, amber) dan link opsional.
- Gunakan `StepCard` untuk menampilkan langkah-langkah proses dengan nomor urut.
- Gunakan `Button` dengan varian dan ukuran yang konsisten. Sediakan fokus keyboard yang terlihat.
- Gunakan `FormField` dan `fieldClass` untuk label, hint, input, select, dan textarea yang seragam.
- Gunakan `Badge` untuk status singkat, bukan sebagai pengganti penjelasan.
- Gunakan `EmptyState` untuk kondisi data kosong dengan judul, keterangan, dan tindakan bila diperlukan.
- Tabel harus memiliki pembungkus `TableShell`, dapat digulir horizontal pada layar sempit, dan tidak memaksa seluruh halaman melebar.

## Responsif dan aksesibilitas

- Hindari lebar tetap pada konten; gunakan `min-w-0`, pembungkus fleksibel, dan grid responsif.
- Tindakan utama harus tetap terlihat dan mudah disentuh pada layar kecil.
- Jangan mengandalkan warna saja untuk membedakan status.
- Perhatikan kontras, placeholder, border, disabled state, dan focus state pada kedua tema.
- Hormati `prefers-reduced-motion` dan jangan mengandalkan hover untuk tindakan penting.

## Batasan perubahan

- Penyegaran UI tidak boleh mengubah logika bisnis, API, aturan role, data, atau alur pengguna tanpa persetujuan terpisah.
- Komponen cetak/preview harus mempertahankan ukuran kertas, orientasi, dan tata letak cetak yang telah disepakati.
