# Alur mengubah dokumen referensi menjadi template

Kirim dokumen referensi kepada AI (DOCX, PDF, XLSX, PPTX, gambar, atau contoh dokumen Google). Gunakan instruksi berikut:

> Analisis dokumen yang saya lampirkan sebagai referensi format untuk Ruang Sekretaris OSIM MAN 1 Mesuji. Pertahankan susunan, istilah, tabel, urutan bagian, dan tata letak yang benar-benar ada pada dokumen sumber. Jangan menambahkan aturan atau bagian yang tidak didukung sumber. Hasilkan satu paket template JSON yang kompatibel dengan `templates/template-import-example.json`. Gunakan `doc_type` salah satu dari `proposal`, `lpj`, `document`, `sheet`, atau `slides`. Buat setiap bagian dengan `key`, `title`, `kind` opsional, `content` sebagai placeholder pengisian, `table` jika ada tabel, dan `optional` bila bagian boleh tidak digunakan. Gunakan `category_id` dan `category_name` yang sesuai. Jangan menulis password, token, atau data rahasia ke paket template. Sertakan ringkasan bagian dokumen dan catatan elemen yang tidak dapat dipertahankan persis. Keluarkan hanya JSON valid tanpa markdown.

Setelah menerima JSON, periksa hasilnya, simpan sebagai file `.json`, lalu impor dari Panel Super Admin → Impor format baru. Template akan muncul pada kategori sesuai `category_id`.
