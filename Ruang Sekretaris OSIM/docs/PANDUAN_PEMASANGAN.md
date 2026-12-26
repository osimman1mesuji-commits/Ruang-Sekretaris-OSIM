# Panduan Pemasangan Ruang Sekretaris OSIM

## A. Prasyarat

- Akun Google pengelola yang akan memiliki spreadsheet dan folder Drive.
- Repository GitHub milik organisasi `osimman1mesuji-commits`.
- Hak akses untuk mengedit repository Ruang OSIM jika ingin menambahkan pintasan menu.
- Akun Ruang OSIM dengan role `secretary` atau `super_admin` untuk pengujian.

## B. Buat backend Google Apps Script

1. Buka Google Apps Script dan buat project baru bernama **Ruang Sekretaris OSIM**.
2. Salin isi `apps-script/Code.gs` ke file `Code.gs`.
3. Buka Project Settings, aktifkan tampilan file manifest `appsscript.json`, lalu salin isi `apps-script/appsscript.json`.
4. Pastikan Advanced Google Service **Drive API v3** aktif. Di Google Cloud project yang terhubung, pastikan Google Drive API juga aktif bila diminta.
5. Simpan project.
6. Pilih fungsi `setupDatabase` lalu jalankan satu kali dari editor Apps Script. Setujui izin Google yang diminta.
7. Setelah selesai, buka Execution log. Fungsi mengembalikan URL spreadsheet **Ruang Sekretaris OSIM**. Folder Drive dengan nama yang sama juga dibuat secara privat.
8. Di menu Deploy, pilih New deployment → Web app.
9. Execute as: **Me**. Who has access: **Anyone**. Keamanan akses data tetap diterapkan oleh backend: setiap aksi harus mengirim token Ruang OSIM yang valid dan role yang diizinkan.
10. Deploy dan salin URL Web App yang berakhiran `/exec`.

> Jangan bagikan URL Apps Script sebagai pengganti login. Walaupun endpoint dapat dijangkau, setiap aksi data tetap memerlukan token dan role yang valid.

## C. Hubungkan backend ke frontend

1. Buka `assets/js/config.js`.
2. Isi `DOC_API_URL` dengan URL Web App `/exec` dari tahap B.
3. Jangan mengganti `OSIM_API_URL`, `SESSION_TOKEN_KEY`, atau `SESSION_USER_KEY` kecuali endpoint dan mekanisme autentikasi Ruang OSIM memang telah berubah.
4. Simpan perubahan.

## D. Publikasikan frontend di GitHub Pages

1. Buat repository baru dengan nama **Ruang-Sekretaris-OSIM** di organisasi/pemilik `osimman1mesuji-commits`.
2. Unggah seluruh isi folder proyek ini ke root repository. Jangan unggah folder pembungkus luar, cukup isi folder `Ruang Sekretaris OSIM`.
3. Pastikan `assets/`, `apps-script/`, `templates/`, `database/`, `docs/`, `integrasi/`, `index.html`, dan `404.html` ikut terunggah.
4. Aktifkan GitHub Pages dari branch utama dan folder root.
5. Alamat yang diharapkan: `https://osimman1mesuji-commits.github.io/Ruang-Sekretaris-OSIM/`.

## E. Tambahkan pintasan dari Ruang OSIM

1. Buka repository Ruang OSIM.
2. Tambahkan tautan menu menggunakan contoh pada `integrasi/menu-ruang-osim.html`.
3. Gunakan navigasi tab yang sama (jangan paksa membuka tab baru) agar sessionStorage pada origin GitHub Pages yang sama dapat ikut tersedia saat berpindah aplikasi.
4. Bila tautan dibuka langsung di tab baru, browser tidak selalu memiliki sesi yang sama. Dalam keadaan itu, pengguna dapat masuk melalui halaman login Ruang Sekretaris dengan username dan password Ruang OSIM.

## F. Logo dan aset dasar

1. Login sebagai akun Super Admin.
2. Buka Pustaka Aset.
3. Unggah logo resmi OSIM/MAN 1 Mesuji dalam PNG atau JPEG.
4. Aset disimpan ke folder privat `00 - Aset dan Logo`, dan referensinya disimpan pada spreadsheet Ruang Sekretaris OSIM.
5. Logo tidak termasuk ke dalam kebijakan penghapusan foto LPJ.

Logo tidak disalin otomatis dari repository database lama. Unggah file logo master satu kali setelah backend siap.

## G. Pengujian minimum sebelum digunakan

- Login langsung dengan akun Sekretaris.
- Login langsung dengan akun Super Admin.
- Pastikan role selain keduanya ditolak.
- Buat Proposal Class Meeting, edit teks dan tabel, simpan, buka kembali dari Arsip.
- Ekspor ke Google Docs, DOCX, dan PDF.
- Buat LPJ draft, unggah satu foto, tunggu status unggahan selesai, lalu ekspor Google Docs dan periksa bahwa foto tertanam.
- Pastikan logo berada di pustaka aset dan tidak masuk folder foto kegiatan sementara.
- Uji impor paket JSON contoh dengan akun Super Admin.

## H. Catatan sesi login

Aplikasi memakai key session Ruang OSIM yang sudah ada: `osim_session_token` dan `osim_session_user`. Backend tidak mempercayai data role dari browser saja; token diverifikasi lagi dengan aksi `me` pada backend Ruang OSIM. Link internal sebaiknya berada pada origin GitHub Pages dan dibuka di tab yang sama.

## I. Catatan pemilik Google Drive

Apps Script dijalankan sebagai pemilik/deployer. Karena itu file Google Docs/Sheets/Slides dan ekspor pada awalnya dimiliki oleh akun Google tersebut. Jika beberapa sekretaris perlu membuka file melalui akun Google pribadi yang berbeda, folder atau dokumen harus dibagikan ke alamat Google resmi mereka. Jangan mengaktifkan akses publik untuk memudahkan kolaborasi.
