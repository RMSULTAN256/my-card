# Card My Name

Aplikasi web portofolio personal berbentuk **kartu pengenalan interaktif** (*introduction card*) dengan latar belakang layar penuh yang bisa dikustomisasi sendiri, baris ikon tautan sosial/portofolio, serta **laci project (*slide-out drawer*)** yang menempel di tepi kartu.

Dibangun dengan **Rust (`axum`)** sebagai server tunggal dan **HTML/CSS/JS murni** tanpa build step frontend.

---

## Fitur Utama

- **Kartu Pengenalan Utama**: Menampilkan foto profil (atau monogram inisial otomatis), nama, peran/tagline, lokasi/status, bio singkat, dan baris ikon link (GitHub, X, LinkedIn, Instagram, YouTube, Dribbble, Behance, TikTok, Discord, Telegram, Email, Website, dan custom link).
- **Laci Project (*Slide-Out Drawer*)**: Pegangan taktil `Projects` menempel di sisi kanan kartu pada desktop (dan di tepi bawah kartu pada layar mobile) untuk menggeser keluar daftar project beserta thumbnail opsional, deskripsi, tag teknologi, serta tautan `Live` dan `Code`.
- **Background Layar Penuh (*Full-Viewport*)**: Mendukung **upload video lokal** (`.mp4` / `.webm`, dengan HTTP Range streaming), URL video langsung, atau warna solid, lengkap dengan kontrol gelap/terang overlay scrim dan tombol Play/Mute.
- **Studio Kustomisasi Live Preview**:
  - 5 tab terstruktur: **Profile**, **Links**, **Projects**, **Theme**, dan **Fonts & PIN**.
  - 4 preset tema siap pakai (*Obsidian Amber*, *Paper Ink*, *Slate Sage*, *Midnight Chalk*).
  - Pengaturan warna permukaan kartu, opasitas/transparansi, *backdrop blur*, *border radius*, warna teks, dan warna aksen.
  - Pilihan Google Fonts + **upload font custom** (`.woff2`, `.woff`, `.ttf`, `.otf`) yang langsung aktif di kartu.
- **Proteksi PIN Single-Owner (Opsional)**: Pengunjung hanya melihat portofolio; pemilik dapat mengaktifkan PIN di tab **Fonts & PIN** (atau lewat environment variable `ADMIN_PIN`) untuk mengunci perubahan data dan upload.

---

## Cara Menjalankan

Pastikan toolchain Rust (`cargo` / `rustc`) sudah terpasang, lalu jalankan dari root proyek:

```bash
cargo run
```

Secara default server berjalan di `http://127.0.0.1:3000`.

### Environment Variables Opsional

| Variabel | Default | Keterangan |
|---|---|---|
| `HOST` | `127.0.0.1` | Alamat bind server (gunakan `0.0.0.0` jika ingin diakses dari jaringan lokal/LAN) |
| `PORT` | `3000` | Port HTTP server |
| `DATA_DIR` | `data` | Direktori penyimpanan `portfolio.json`, `auth.json`, dan folder `uploads/` |
| `ADMIN_USERNAME` & `ADMIN_PASSWORD` | *(kosong)* | Jika keduanya diisi saat menjalankan server, login Setup dikelola dari env ini (token sesi berlaku maks 15 menit) |

Contoh:

```bash
PORT=8080 ADMIN_USERNAME=admin ADMIN_PASSWORD=rahasia cargo run
```

---

## Format & Batas Upload

Semua file yang diupload melalui Studio disimpan secara lokal di `data/uploads/` dan divalidasi ekstensi beserta *magic bytes*-nya:

- **Foto Profil & Thumbnail Project**: `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif` (maks **5 MB**)
- **Video Background Layar Penuh**: `.mp4`, `.webm` (maks **50 MB**)
- **Font Custom**: `.woff2`, `.woff`, `.ttf`, `.otf` (maks **5 MB**)

> Pintasan keyboard: tekan **`Ctrl + Shift + E`** (atau **`Cmd + Shift + E`** di macOS) untuk membuka/menutup panel Customize, dan **`Esc`** untuk menutup laci atau panel.

---

## Struktur Proyek

```text
card-my-name/
├── Cargo.toml
├── src/
│   ├── main.rs        # Router Axum, serving /static & /uploads (HTTP Range)
│   ├── models.rs      # Skema data PortfolioConfig & validasi input/URL
│   ├── auth.rs        # Hash PIN (SHA-256 salted), rate limit, session cookie
│   ├── storage.rs     # Atomic write JSON & validasi magic-byte upload
│   └── handlers.rs    # REST API (/api/portfolio, /api/upload, /api/auth/*)
└── static/
    ├── index.html
    ├── css/           # tokens.css, card.css, studio.css
    └── js/            # app.js, render.js, studio.js, icons.js, fonts.js
```

---

## Pengujian

Jalankan seluruh unit test dan integration test backend:

```bash
cargo test
```
