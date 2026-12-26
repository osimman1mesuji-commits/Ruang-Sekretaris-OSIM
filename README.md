# Ruang Sekretaris OSIM

**MAN 1 Mesuji · Secretary Workspace**

Aplikasi web pendamping Ruang OSIM untuk membuat, menyunting, mengekspor, dan mengarsipkan dokumen sekretaris.

## Isi paket

- `index.html` dan `404.html`: antarmuka web.
- `assets/`: gaya, konfigurasi, autentikasi, editor, dan aset antarmuka.
- `apps-script/Code.gs`: backend Google Apps Script.
- `apps-script/appsscript.json`: manifest dan layanan Google yang dibutuhkan.
- `database/Ruang Sekretaris OSIM.xlsx`: cetak biru struktur database. Spreadsheet live dibuat oleh Apps Script.
- `templates/`: contoh paket template yang dapat diimpor.
- `integrasi/`: potongan tautan untuk menu Ruang OSIM.
- `docs/`: panduan pemasangan dan catatan pemeliharaan.

## Fitur yang disiapkan

1. Login dengan akun Ruang OSIM yang sama. Token dan role divalidasi lagi oleh backend dokumen.
2. Database spreadsheet baru bernama **Ruang Sekretaris OSIM**. Tidak ada salinan tabel password/Users.
3. Template Proposal Class Meeting dan LPJ terpisah. Kerangka LPJ masih berstatus draft karena contoh LPJ resmi belum disediakan.
4. Editor teks, judul bagian, tabel, dan urutan bagian. Template baru dapat diimpor melalui paket JSON.
5. Autosave dokumen setiap 45 detik secara asinkron.
6. Foto kegiatan khusus LPJ dikompresi ke JPEG, sisi terpanjang maksimal 1.800 px, target ukuran maksimal 2,5 MB, lalu masuk antrean upload 45 detik.
7. Masa simpan sumber foto kegiatan 365 hari. Sebelum sumber dihapus permanen, sistem membuat salinan Google Docs yang menanam foto. Foto permanen/logo tidak ikut aturan penghapusan ini.
8. Ekspor Google Docs/Sheets/Slides sesuai jenis template, serta PDF dan DOCX/XLSX/PPTX yang sesuai.
9. Arsip Sekretaris, pustaka aset, panel Super Admin untuk teks/tampilan dasar dan pengelolaan template.
10. Backup harian spreadsheet dan file JSON draft. Backup lama dibersihkan setelah 30 hari.

## Status penting

Paket ini adalah **source/deployment package**, bukan website yang sudah dipublikasikan. Backend dan spreadsheet live harus dibuat di akun Google pengelola, dan file frontend perlu diunggah ke repository GitHub Pages. `DOC_API_URL` sengaja kosong sampai deployment Apps Script selesai.

Lihat `docs/PANDUAN_PEMASANGAN.md` sebelum menyalakan aplikasi.

## Verifikasi integrasi GitHub

File `docs/STATUS_GITHUB.md` mencatat pemeriksaan endpoint login dan batas izin repository saat paket ini disiapkan. Repository database Ruang OSIM dipakai sebagai sumber autentikasi saja dan tidak diubah oleh paket ini.
