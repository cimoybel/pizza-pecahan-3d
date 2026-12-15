# Pizza Pecahan 3D — Premium Clay Visual Overhaul V2

Upgrade visual 3D untuk **Pizza Pecahan V2.1**. Proyek ini mempertahankan HTML/CSS/JavaScript gameplay asli sebagai sumber kebenaran, lalu menambahkan dunia visual clay matte menggunakan Three.js.

## Fitur yang dipertahankan

- Beranda dan profil pemain
- Mode Belajar pecahan
- Mode Iris Pizza (level, kesulitan, timer, nyawa, jeda, skor)
- Mode Susun Pesanan (pecahan senilai, tray, cek pesanan)
- Pizza Rush (timer, combo, nyawa, antrean pelanggan, skor)
- XP, level, achievement, dan papan skor
- Audio dan efek umpan balik

## Visual Overhaul V2

Pembaruan visual ini menargetkan masalah keterbacaan pizza dan kepadatan antarmuka pada versi sebelumnya:

- Garis pembagi pizza memakai geometri tabung 3D (bukan `LineDashedMaterial` yang sering tampak setipis 1 piksel di WebGL).
- Setiap garis memiliki groove cokelat kontras dan highlight krem agar pembagian 2–12 bagian mudah dikenali.
- Topping diturunkan mendekati permukaan keju agar tidak terlihat melayang.
- Kamera dinaikkan sedikit untuk memperjelas bentuk irisan dari tampilan desktop maupun layar sempit.
- Pencahayaan dan exposure dikurangi agar warna keju, saus, kerak, dan topping tidak terlalu pucat.
- UI dirapikan: latar lebih tenang, kartu konsisten, tombol lebih jelas, area 3D lebih luas, dan breakpoint embed/mobile diperbaiki.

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

## Memperbarui repository GitHub yang sudah ada (macOS Catalina)

Setelah menerima ZIP pembaruan, ekstrak ke Downloads. Salin isi folder hasil ekstrak ke folder repository lokal yang sudah terhubung ke GitHub (jangan hapus folder `.git`). Cara yang aman lewat Terminal:

1. Buka Terminal dan masuk ke folder repository lokal Anda. Contoh:

```bash
cd "/Users/alvin/Downloads/pizza-pecahan-3d 2"
```

2. Salin file pembaruan ke folder repository. Sesuaikan nama folder sumber jika nama hasil ekstraksi berbeda:

```bash
rsync -av --exclude='.git' "/Users/alvin/Downloads/pizza-pecahan-3d-visual-overhaul-v2/" ./
```

3. Periksa perubahan, lalu commit dan push:

```bash
git status
git add -A
git commit -m "Visual overhaul V2: clearer pizza cuts and polished UI"
git push
```

4. Buka tab **Actions** di GitHub. Workflow otomatis berjalan setiap kali ada push ke `main`. Tunggu tanda centang hijau sebelum membuka ulang GitHub Pages.

**Penting:** jangan menghapus folder `.git` di repository lokal. Folder itu menyimpan hubungan dengan repository GitHub sehingga Anda tidak perlu membuat token atau repository baru untuk setiap update.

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

- Pembaruan V2 ini hanya mengubah lapisan visual pada `src/three-world.js` dan `src/clay.css`; file gameplay `index.html` dan source asli V2.1 tidak diubah.
- Untuk update berikutnya, edit file di folder repository lokal, kemudian jalankan `git add -A`, `git commit -m "pesan update"`, dan `git push`. GitHub Actions akan deploy otomatis.

- File asli V2.1 disimpan di `original/` sebagai referensi/backup.
- `index.html` menghapus runtime editor Canva yang tidak tersedia pada GitHub Pages.
- `src/three-world.js` hanya mengatur presentasi dan interaksi 3D; sistem skor, pecahan, timer, XP, dan aturan tetap berada pada kode game asli.
- Target kompatibilitas: browser modern dengan WebGL 1/2 dan JavaScript modules.
- Rendering otomatis menurunkan pixel ratio dan resolusi shadow pada layar kecil/perangkat dengan jumlah core CPU terbatas.
- Pemeriksaan statis yang dilakukan: JavaScript syntax check, validasi ID HTML duplikat, dan keberadaan seluruh asset lokal. Runtime WebGL tetap perlu diuji pada browser/perangkat tujuan karena dukungan GPU tidak tersedia di lingkungan build ini.
