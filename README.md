# Pizza Pecahan — Premium Cartoon 2D

Game edukasi pecahan berbasis source asli Pizza Pecahan V2.1. Versi ini mengganti lapisan visual menjadi Premium Cartoon 2D dan menghapus ketergantungan Three.js, WebGL, serta Phaser.

## Fitur yang dipertahankan

- Beranda dan navigasi enam menu
- Belajar Pecahan (pilihan penyebut, interaksi potongan, penjelasan pecahan)
- Iris Pizza (level, kesulitan, timer, nyawa, pause, skor)
- Susun Pesanan (drag/tap potongan, validasi, penjelasan)
- Pizza Rush (waktu, skor, combo, nyawa, pelanggan, jeda, simpan skor)
- Profil pemain, avatar, XP, level, tantangan harian, achievement
- Papan skor dan audio Web Audio API

## Teknologi

- HTML + CSS + JavaScript
- SVG untuk semua ilustrasi pizza dan interaksi potongan
- localStorage sebagai penyimpanan fallback untuk GitHub Pages
- GitHub Actions + GitHub Pages untuk hosting statis

Tidak membutuhkan npm, build step, Three.js, WebGL, atau Phaser.

## Menjalankan secara lokal

Buka `index.html` langsung di browser modern, atau jalankan server statis sederhana:

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Update repository GitHub yang sudah ada

Ekstrak ZIP ke Downloads. Dari Terminal macOS, masuk ke folder repository lokal yang sudah terhubung ke GitHub, lalu salin isi folder hasil ekstrak ke repository. Contoh jika folder ekstrak bernama `pizza-pecahan-premium-2d`:

```bash
cd "/Users/alvin/Downloads/pizza-pecahan-3d 2"
rsync -av --exclude='.git' "/Users/alvin/Downloads/pizza-pecahan-premium-2d/" ./
rm -f src/three-world.js src/clay.css
git add -A
git commit -m "Redesign Pizza Pecahan as Premium Cartoon 2D"
git push
```

Jangan menghapus folder `.git`. Tidak perlu membuat repository baru atau token baru jika autentikasi GitHub yang lama masih aktif. Push ke branch `main` akan menjalankan GitHub Actions secara otomatis.

## GitHub Pages

Repository Settings → Pages → Build and deployment → Source: GitHub Actions.

Alamat project site yang digunakan sebelumnya: `https://cimoybel.github.io/pizza-pecahan-3d/`.

## Catatan penyimpanan skor

Di luar lingkungan Canva, `dataSdk` tidak tersedia sehingga aplikasi memakai localStorage. Profil, XP, achievement, dan papan skor tersimpan di browser/perangkat yang digunakan. Papan skor tidak tersinkron otomatis antarperangkat tanpa backend.
