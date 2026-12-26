# Autosave, foto kegiatan, dan retensi

## Autosave teks

- Editor menandai perubahan di browser.
- Perubahan dikirim asinkron setiap 45 detik, bukan saat setiap karakter diketik.
- Jika pengetikan terjadi ketika permintaan penyimpanan berlangsung, perubahan baru tetap berstatus belum tersimpan sampai siklus berikutnya.
- Sebelum meninggalkan editor, aplikasi mencoba menyimpan dan memperingatkan bila gagal.
- Draft lokal tambahan disimpan terbatas di browser setelah dokumen mempunyai ID server.

## Foto kegiatan LPJ

- Hanya dokumen dengan `doc_type = lpj` yang menerima foto kegiatan.
- Browser mengubah foto menjadi JPEG, mengecilkan dimensi maksimal 1.800 px pada sisi terpanjang, lalu menurunkan kualitas sampai target 2,5 MB tercapai.
- Foto ditampung dalam antrean dan dikirim bertahap setiap 45 detik.
- Foto disimpan pada folder privat `LPJ - Foto Kegiatan Sementara`.
- Setiap foto diberi tanggal kedaluwarsa 365 hari sejak upload.

## Penghapusan satu tahun

- Trigger harian memeriksa foto LPJ yang sudah kedaluwarsa.
- Bila foto belum tertanam di dokumen, sistem membuat Google Docs arsip otomatis yang menyematkan foto yang masih tersedia.
- Setelah backend mengonfirmasi foto tertanam pada dokumen, file sumber foto dihapus permanen melalui Drive API.
- Jika penyematan atau penghapusan gagal, sistem mencatat kegagalan dan tidak menandai proses berhasil. Pemeliharaan akan mencoba lagi pada jadwal berikutnya.
- Logo dan aset identitas permanen memiliki purpose berbeda dan tidak pernah dipilih oleh proses retensi foto LPJ.

## Batas penting

Google Docs arsip otomatis adalah salinan dokumentasi untuk menjaga foto tetap dapat dilihat, bukan dokumen yang otomatis disahkan. Salinan diberi label **SALINAN ARSIP OTOMATIS — BUKAN DOKUMEN PENGESAHAN**. Untuk melihat foto setelah sumber Drive dihapus, buka tautan **Arsip foto** pada halaman Arsip Sekretaris atau tautan arsip foto di editor.
