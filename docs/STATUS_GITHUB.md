# Status integrasi GitHub

Integrasi login diperiksa terhadap repository `osimman1mesuji-commits/OSIM_Workspace_Database`.

- Frontend Ruang OSIM memakai `sessionStorage` keys `osim_session_token` dan `osim_session_user`.
- API memakai aksi `login`, `me`, dan `logout` melalui URL Web App Apps Script.
- `me` mengembalikan `user` dan `permissions`; objek user memuat `role_id` dan `status`.
- Ruang Sekretaris memakai mekanisme tersebut dan memeriksa kembali token melalui backend sebelum mengizinkan akses data.

Status izin GitHub ketika paket ini disiapkan:

- Repository `osimman1mesuji-commits/OSIM_Workspace_Database`: koneksi GitHub hanya memiliki izin `pull` (baca), tanpa `push`. Repository ini tidak diubah.
- Repository tujuan `osimman1mesuji-commits/Ruang-Sekretaris-OSIM`: belum ditemukan/dibuat.
- Ada repository pribadi kosong lain yang dapat ditulis oleh akun terhubung, tetapi tidak digunakan karena nama/tujuannya tidak cocok dengan repository aplikasi yang diminta.

Karena itu source package diserahkan sebagai ZIP untuk diunggah ke repository aplikasi terpisah. Buat repository bernama `Ruang-Sekretaris-OSIM` dan berikan izin tulis yang sesuai sebelum deployment GitHub Pages. Jangan meletakkan file aplikasi sekretaris ke repository database organisasi.
