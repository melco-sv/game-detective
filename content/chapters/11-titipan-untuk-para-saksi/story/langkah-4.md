Kurniasih Ambarwati, menurut data penduduk, pegawai negeri. Gilang mencocokkan namanya dengan daftar pegawai pengadilan: staf kepaniteraan pidana PN Wiralaga.

"Pertanyaannya, dari mana Juru Kunci tahu nomor HP para saksi?" kata Bu Laras. "Nomor itu tercantum di BAP, dan BAP hanya ada di berkas elektronik pengadilan."

Gilang membuka log aksesnya. "Membuka satu-dua dokumen itu biasa. Membuka puluhan dokumen dalam beberapa menit, itu mengunduh. Kita hitung, untuk setiap baris, berapa dokumen yang dibuka pegawai yang sama dalam sepuluh menit terakhir. `COUNT(*) OVER` dengan bingkai `RANGE BETWEEN 600 PRECEDING AND CURRENT ROW` bisa melakukannya, asal urutannya dalam detik: `unixepoch(waktu)`."
