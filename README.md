# Model Agency Manager

Aplikasi untuk mengelola agensi model: data model (ukuran, kontak, foto portofolio), klien, booking dengan cek bentrok jadwal, dan kalender. Versi hosting juga punya portal untuk model dan halaman portofolio publik.

Repo ini berisi dua versi aplikasi:

| Folder | Versi | Teknologi | Cocok untuk |
|---|---|---|---|
| [`hosting/`](hosting/) | **Versi hosting** (paling lengkap) | Svelte 5 + PHP 8.1+ + MySQL/MariaDB | Shared hosting biasa (cPanel) tanpa Node.js |
| [`app/`](app/) | Versi Next.js | Next.js 16 + React 19 + SQLite (`node:sqlite`) | Server yang bisa menjalankan Node.js |

Fitur yang hanya ada di versi hosting: role admin/staf, halaman kelola staf, portal model, portofolio publik, persetujuan perubahan dari portal, dan landing page.

## Struktur folder

```
.
├── app/                  ← versi Next.js
│   ├── src/app/          ← halaman (dashboard, models, clients, bookings, calendar, login)
│   ├── src/lib/          ← database, auth, helper
│   └── .env.example      ← contoh konfigurasi
├── hosting/              ← versi Svelte + PHP
│   ├── database/         ← schema.sql, demo-data.sql, migrations/
│   ├── frontend/         ← source code Svelte
│   ├── public_html/      ← file yang di-upload ke hosting (API PHP, portofolio, landing page)
│   ├── make-zip.ps1      ← build + bikin zip siap upload
│   └── README.md         ← panduan lengkap versi hosting
└── .claude/launch.json   ← konfigurasi server dev
```

## Versi hosting (Svelte + PHP)

Kebutuhan: PHP 8.1+ (dengan `pdo_mysql`, `fileinfo`, `mbstring`, `iconv`), MySQL 5.7+ atau MariaDB 10.3+, dan Node.js untuk build frontend.

Ringkasnya:

1. Buat database, lalu import `hosting/database/schema.sql` (dan `demo-data.sql` kalau mau data contoh).
2. Salin `hosting/public_html/api/config.sample.php` menjadi `config.php`, lalu isi data database.
3. Build frontend:
   ```powershell
   npm --prefix hosting/frontend install
   ```
   ```powershell
   npm --prefix hosting/frontend run build
   ```
4. Jalankan server lokal, lalu buka http://localhost:8080/app/:
   ```powershell
   php -S 127.0.0.1:8080 -t hosting/public_html
   ```
5. Pertama kali dibuka, aplikasi meminta kamu membuat akun admin.

Panduan lengkap (XAMPP, mode development, upload ke cPanel, role, portal model, daftar API) ada di [hosting/README.md](hosting/README.md). Untuk upload ke hosting, jalankan `hosting/make-zip.ps1` lalu ikuti [hosting/CARA-UPLOAD.txt](hosting/CARA-UPLOAD.txt).

## Versi Next.js

Kebutuhan: Node.js 22.5+ (memakai modul bawaan `node:sqlite`).

1. Salin `app/.env.example` menjadi `app/.env.local`, lalu ganti nilainya:
   - `SESSION_SECRET`: string acak yang panjang
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: akun admin pertama, dibuat otomatis saat database masih kosong
2. Install dan jalankan:
   ```powershell
   npm --prefix app install
   ```
   ```powershell
   npm --prefix app run dev
   ```
3. Buka http://localhost:3000 dan login dengan akun admin tadi.

Database SQLite dan foto yang di-upload disimpan di `app/data/`. Folder ini dibuat otomatis, berisi data contoh saat pertama jalan, dan tidak ikut di-commit.

## Yang tidak di-commit

File berikut sengaja dikecualikan lewat `.gitignore`. Buat sendiri di komputer atau server masing-masing:

- `app/.env.local`: konfigurasi dan password admin versi Next.js
- `app/data/`: database SQLite dan foto
- `hosting/public_html/api/config.php`: konfigurasi database versi hosting
- `hosting/public_html/api/storage/uploads/`: foto model
- `hosting/public_html/app/`, `assets/`: hasil build frontend (`npm run build`)
- `hosting/dist/`: zip hasil `make-zip.ps1`
