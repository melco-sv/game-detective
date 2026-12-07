**Wiralaga, Senin 24 Agustus 2026 — 08.30 WIB**

Papan Bu Laras masih memajang sembilan map kasus yang sudah ditutup. Pagi ini ia menempelkan selembar denah gedung di sebelahnya: Apartemen Menara Bahari, dua puluh lima lantai di tepi Tanjung Baruna.

"Lima unit kemalingan dalam empat minggu," katanya. "Laptop, kamera, ponsel. Semuanya saat pemiliknya sedang ke luar kota. Tidak ada pintu yang rusak, tidak ada alarm yang berbunyi. Pemiliknya pulang, pintu masih terkunci, alarm masih menyala, dan barangnya sudah tidak ada."

"Menara Bahari pakai kunci pintar KunciKita," kata Gilang. "Setiap pintu mencatat semua kejadiannya: dibuka, dikunci, alarm, baterai. Vendornya sudah mengirim seluruh lognya, ditambah data aplikasi, kartu akses, dan log lift dari pengelola gedung."

Ia memutar layar. Kolom-kolomnya penuh tanda kurung kurawal. "Masalahnya, sebagian besar datanya berbentuk JSON: teks berisi pasangan kunci dan nilai, seperti `{"aksi":"buka","metode":"pin"}`. SQLite bisa membacanya dengan `json_extract`, dengan operator `->>`, dan dengan `json_each` untuk daftar. Buku Saku sudah saya tambah bab JSON."

Bu Laras mengetuk denah di lantai 21. "Kalau polanya terus berlanjut, akan ada pintu keenam. Temukan siapa yang membukakannya sebelum itu terjadi."
