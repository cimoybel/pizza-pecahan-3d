# Pizza Pecahan 3D — Premium Clay Kitchen World

Upgrade visual 3D untuk **Pizza Pecahan V2.1**. Proyek ini mempertahankan HTML/CSS/JavaScript gameplay asli sebagai sumber kebenaran, lalu menambahkan dunia visual clay matte menggunakan Three.js.

## Fitur yang dipertahankan

- Beranda dan profil pemain
- Mode Belajar pecahan
- Mode Iris Pizza (level, kesulitan, timer, nyawa, jeda, skor)
- Mode Susun Pesanan (pecahan senilai, tray, cek pesanan)
- Pizza Rush (timer, combo, nyawa, antrean pelanggan, skor)
- XP, level, achievement, dan papan skor
- Audio dan efek umpan balik

## Upgrade visual 3D

- Pizza, piring, topping, crust, pisau, dan potongan berbasis geometri Three.js
- Karakter panda koki dan pelanggan hewan 3D (kucing, rubah, katak, beruang, kelinci) berbasis geometri procedural
- Dapur mini pastel, meja, rak, lampu, dan dekorasi
- Miniature kitchen lengkap dengan island/meja, lantai, rak, dekorasi, lampu, dan pot tanaman
- Material matte dengan roughness tinggi, soft lighting, dan shadow
- Interaksi 3D dengan pointer/touch; aturan permainan tetap diproses oleh logic V2.1
- Fallback ke visual SVG asli jika WebGL atau CDN Three.js tidak tersedia

## Menjalankan secara lokal

Jangan membuka `index.html` langsung melalui `file://`, karena browser membatasi ES modules. Jalankan server lokal dari folder proyek:

```bash
python -m http.server 8000
```

Kemudian buka `http://localhost:8000`.

Three.js dimuat dari jsDelivr CDN (`three@0.170.0`), sehingga koneksi internet diperlukan untuk visual 3D. Jika CDN/WebGL tidak tersedia, game akan kembali ke visual SVG V2.1.

## Deploy ke GitHub Pages

1. Buat repository GitHub baru, misalnya `pizza-pecahan-3d`.
2. Upload seluruh isi folder proyek ini ke root repository.
3. Push ke branch `main`.
4. Buka **Settings → Pages**.
5. Pada **Build and deployment**, pilih **GitHub Actions**.
6. Workflow `.github/workflows/pages.yml` akan mempublikasikan file statis.
7. Setelah deployment selesai, gunakan URL Pages yang diberikan GitHub.

Tidak diperlukan proses bundling atau build karena proyek ini menggunakan HTML statis dan ES module Three.js dari CDN.

## Embed ke Canva Website

1. Pastikan URL GitHub Pages sudah aktif dan dapat dibuka tanpa login.
2. Di Canva Website, tambahkan elemen **Embed / Sematkan**.
3. Tempel URL GitHub Pages, misalnya `https://USERNAME.github.io/pizza-pecahan-3d/`.
4. Atur ukuran frame agar lebar dan tinggi game mencukupi.
5. Publish Canva Website, lalu uji interaksi di desktop dan smartphone.

Jika Canva menolak URL embed atau membatasi iframe pada jenis halaman tertentu, gunakan URL GitHub Pages sebagai tombol/tautan buka game.

## Penyimpanan dan leaderboard

Profil, progres, dan skor lokal tetap menggunakan `localStorage`, sama seperti fallback V2.1. Karena GitHub Pages adalah hosting statis dan Canva Data SDK tidak disertakan di luar runtime Canva, leaderboard pada deployment GitHub Pages bersifat **lokal pada browser/perangkat tersebut**. Sinkronisasi antarperangkat membutuhkan backend/database terpisah.

## Struktur

```text
pizza-pecahan-3d/
├── index.html
├── README.md
├── .nojekyll
├── .github/workflows/pages.yml
├── src/
│   ├── clay.css
│   └── three-world.js
└── original/
    └── Pizza_Pecahan_V2_1_Canva_Code.html
```

## Catatan teknis

- File asli V2.1 disimpan di `original/` sebagai referensi/backup.
- `index.html` menghapus runtime editor Canva yang tidak tersedia pada GitHub Pages.
- `src/three-world.js` hanya mengatur presentasi dan interaksi 3D; sistem skor, pecahan, timer, XP, dan aturan tetap berada pada kode game asli.
- Target kompatibilitas: browser modern dengan WebGL 1/2 dan JavaScript modules.
- Rendering otomatis menurunkan pixel ratio dan resolusi shadow pada layar kecil/perangkat dengan jumlah core CPU terbatas.
- Pemeriksaan statis yang dilakukan: JavaScript syntax check, validasi ID HTML duplikat, dan keberadaan seluruh asset lokal. Runtime WebGL tetap perlu diuji pada browser/perangkat tujuan karena dukungan GPU tidak tersedia di lingkungan build ini.
