# Model Agency Manager — versi hosting (Svelte + PHP + MySQL)

Versi ini bisa jalan di shared hosting biasa (cPanel, dll.) tanpa Node.js di server:

- **Frontend**: Svelte 5. Di-build jadi file statis (HTML/JS/CSS).
- **Backend**: PHP 8.1+ biasa (tanpa framework), PDO.
- **Database**: MySQL 5.7+ atau MariaDB 10.3+.

## Struktur folder

```
hosting/
├── database/
│   ├── schema.sql        ← struktur tabel (wajib di-import)
│   ├── demo-data.sql     ← data contoh (opsional)
│   └── migrations/       ← update untuk database lama (lihat bagian Role)
├── frontend/             ← source code Svelte (hanya untuk development)
└── public_html/          ← INI yang di-upload ke hosting
    ├── index.html         ← landing page (halaman utama domain, HTML statis)
    ├── app/, assets/      ← aplikasi staf & portal model (hasil `npm run build`), dibuka di `/app/`
    ├── .htaccess
    ├── portfolio/         ← halaman portofolio publik (PHP, tanpa login)
    └── api/
        ├── index.php          ← satu-satunya file PHP yang bisa diakses dari browser
        ├── config.sample.php  ← contoh konfigurasi
        ├── config.php         ← konfigurasi asli (buat sendiri, jangan di-commit)
        ├── lib/               ← kode API (diblokir dari browser)
        └── storage/uploads/   ← foto model (diblokir dari browser, diakses lewat API)
```

## Fitur

**Alamat-alamat penting** (contoh untuk `https://domainmu.com`):

| Alamat | Isi |
|---|---|
| `/` | landing page (`public_html/index.html`, satu file HTML tanpa gambar atau font dari luar) |
| `/app/` | aplikasi staf (login admin/staf) |
| `/app/#/portal/login` | login portal model |
| `/portfolio/` | portofolio publik |

Link lama dengan format `/#/...`, misalnya link undangan model yang dibuat sebelum aplikasi pindah ke `/app/`, otomatis diarahkan ke `/app/#/...`.

Ada login staf, dashboard, data model (ukuran, kontak, portofolio foto), klien, dan booking dengan **cek bentrok jadwal**. Ada juga kalender bulanan dan halaman **Staf** untuk mengelola akun login.

### Role

| | Admin | Staf |
|---|---|---|
| Dashboard, model, klien, booking, kalender | ✓ | ✓ |
| Lihat dan kelola akun staf lain, atur role | ✓ | — |
| Ubah akun sendiri (nama, email, password) | ✓ | ✓ |
| Ubah role sendiri | — (harus oleh admin lain) | — |

Aturan lain:
- Akun pertama (dibuat di halaman setup) otomatis jadi admin. Staf baru defaultnya role **Staf**.
- Minimal harus selalu ada satu admin. Kamu juga tidak bisa menghapus akunmu sendiri.
- Ganti password akun sendiri wajib memasukkan password saat ini.
- Perubahan role dan penghapusan akun langsung berlaku, termasuk ke staf yang sedang login.
- Hak akses dicek di server (PHP). Menu "Staf" yang disembunyikan untuk role Staf hanya untuk kerapian tampilan.

### Portal model & portofolio publik

Model bisa mengisi data dirinya sendiri, dan agensi bisa menayangkannya sebagai portofolio publik.

1. **Undang model.** Di halaman detail model, bagian *Portofolio online & portal model*, klik **Buat link undangan**, lalu kirim link-nya ke model (misalnya lewat WA).
   - Link berlaku 7 hari dan hanya bisa dipakai sekali.
   - Membuat link baru otomatis membatalkan link lama.
2. **Model membuat akun.** Model membuka link itu, lalu mengisi email dan password.
   - Setelah itu dia login di `#/portal/login`, misalnya `https://domainmu.com/app/#/portal/login`.
   - Akun model terpisah dari akun staf.
3. **Model mengisi data.** Di portal, model bisa mengubah nama, bio, Instagram, ukuran badan, gender, tanggal lahir, telepon, dan email kontak, serta upload, hapus, atau mengganti foto utama.
   - Model **tidak bisa** melihat atau mengubah kategori, status, catatan internal, booking, atau data model lain.
4. **Agensi menayangkan.** Staf klik **Publikasikan**, yang butuh minimal 1 foto yang sudah disetujui. Portofolio tampil di:
   - `portfolio/` — daftar semua talent yang ditayangkan
   - `portfolio/?m=nama-model` — halaman satu model. Alamatnya bisa diubah di panel yang sama.

**Yang tampil di publik:** nama, kategori, ukuran badan, bio, Instagram, dan foto. Telepon, email, tanggal lahir, dan catatan internal **tidak pernah** ditampilkan. Tombol kontaknya mengarah ke agensi, dan bisa diatur di `config.php`:

```php
'agency_name' => 'Nama Agensi',
'agency_email' => 'booking@agensimu.com',
'agency_whatsapp' => '6281234567890', // opsional
```

### Persetujuan perubahan dari portal

Perubahan yang dibuat model di portal tidak langsung tayang. Agensi (admin maupun staf) menyetujuinya dulu.

- **Profil publik** (nama, bio, Instagram, ukuran badan, sepatu, warna rambut dan mata) masuk ke draft. Halaman publik tetap memakai data lama sampai staf klik **Setujui & tayangkan**.
- **Data pribadi** (gender, tanggal lahir, telepon, email) langsung tersimpan karena tidak pernah tampil di publik.
- **Foto dari model** berstatus *Menunggu* dan tidak tampil di publik sampai disetujui. Foto yang di-upload staf langsung disetujui.
- **Tolak** bisa disertai alasan. Model melihat alasannya di portal, lalu bisa memperbaiki dan mengirim ulang. Model selalu bisa menghapus fotonya sendiri.
- Antrean ada di menu **Persetujuan** dan di kartu kuning di Dashboard. Review dilakukan di halaman detail model: tabel *lama → baru* untuk profil, dan tombol Setujui/Tolak di tiap foto.

**Hal yang perlu diketahui:**
- Kalau ada yang tidak pantas di portofolio yang sudah tayang, klik **Sembunyikan dari publik**. Foto yang sudah terlanjur di-cache browser pengunjung bisa masih terlihat sampai 5 menit.
- **Cabut akses** langsung mengeluarkan model dari portal, termasuk sesi yang sedang aktif. Data dan fotonya tetap ada.
- Model yang lupa password: buat **link reset akun** dari panel yang sama.
- Model berstatus *nonaktif* otomatis tidak tampil di publik.

### Update dari versi sebelum ada role

Kalau database kamu dibuat dari versi lama, jalankan migration yang belum pernah dijalankan, **masing-masing sekali dan berurutan**:

- `001-user-roles.sql` — role admin/staf
- `002-model-portal.sql` — portal model dan portofolio publik
- `003-portal-approval.sql` — persetujuan perubahan dari portal. Foto lama otomatis dianggap sudah disetujui.

Untuk `001`: jalankan `database/migrations/001-user-roles.sql` (phpMyAdmin → tab *SQL*, atau lewat mysql CLI). Semua akun yang sudah ada jadi admin, supaya tidak ada yang kehilangan akses. Setelah itu, turunkan yang perlu jadi Staf lewat halaman Staf.

Keamanan bawaan:
- Password di-hash.
- Proteksi CSRF.
- Session cookie HttpOnly.
- Login diblokir 15 menit setelah 5 kali gagal.
- Isi file upload dicek supaya benar-benar gambar.
- Folder `lib/`, `storage/`, dan `config.php` tidak bisa dibuka dari browser.

## Jalankan di komputer sendiri (XAMPP)

1. Buat database dan import tabelnya (MySQL XAMPP di port 3306, user `root` tanpa password):
   ```powershell
   C:\xampp\mysql\bin\mysql.exe --user=root --execute="CREATE DATABASE model_agency CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
   ```
   ```powershell
   Get-Content hosting\database\schema.sql -Raw | C:\xampp\mysql\bin\mysql.exe --user=root model_agency
   ```
   ```powershell
   Get-Content hosting\database\demo-data.sql -Raw | C:\xampp\mysql\bin\mysql.exe --user=root model_agency
   ```
2. Salin `public_html/api/config.sample.php` menjadi `public_html/api/config.php`, lalu sesuaikan isinya.
3. Build frontend:
   ```powershell
   npm --prefix hosting/frontend install
   ```
   ```powershell
   npm --prefix hosting/frontend run build
   ```
4. Jalankan PHP server, lalu buka http://localhost:8080 (landing page) atau http://localhost:8080/app/ (aplikasi):
   ```powershell
   php -S 127.0.0.1:8080 -t hosting/public_html
   ```
5. Waktu pertama kali dibuka, app minta kamu **membuat akun admin**. Halaman ini hilang otomatis setelah admin pertama dibuat.

### Mode development (auto-reload)

Biarkan `php -S` di atas tetap jalan, lalu di terminal lain jalankan:

```powershell
npm --prefix hosting/frontend run dev
```

Buka http://localhost:5173/app/. Request ke `/api` otomatis diteruskan ke PHP di port 8080. Setelah selesai mengubah kode, jalankan `npm run build` lagi supaya `public_html` ikut ter-update.

## Upload ke hosting (cPanel)

**Cara cepat:** jalankan `powershell -ExecutionPolicy Bypass -File hosting\make-zip.ps1`. Script ini mem-build frontend lalu membuat `hosting/dist/model-agency-hosting.zip`, berisi `public_html/`, `database/`, dan panduan `CARA-UPLOAD.txt`. `config.php` dan foto lokal tidak ikut. Langkah manualnya:

1. **Build dulu** di komputer: `npm --prefix hosting/frontend run build`.
2. **Database**: di cPanel → *MySQL Databases*, buat database dan user, lalu beri user itu *ALL PRIVILEGES* ke database tersebut. Setelah itu buka *phpMyAdmin*, pilih database-nya → *Import* → `database/schema.sql`. Kalau mau data contoh, import juga `database/demo-data.sql`.
3. **Upload file**: upload semua **isi** folder `public_html/` ke `public_html` hosting. Kalau app-nya mau dipasang di subfolder, upload ke subfolder itu. Jangan upload `config.php` dan foto dari komputer lokal.
4. **Konfigurasi**: di hosting, salin `api/config.sample.php` menjadi `api/config.php`. Isi `db_name`, `db_user`, dan `db_pass` sesuai langkah 2. Biarkan `'debug' => false`.
5. **Permission**: pastikan folder `api/storage/uploads/` ada dan bisa ditulis PHP (biasanya 755).
6. Buka `domainmu.com/app/`, lalu buat akun admin di halaman setup. (`domainmu.com` sendiri menampilkan landing page.)
7. Kalau SSL sudah aktif, buka komentar aturan redirect https di `public_html/.htaccess`.

**Batas ukuran upload**: tiap foto maksimal 8 MB. Kalau upload gagal di hosting, naikkan `upload_max_filesize` ke 8M dan `post_max_size` ke 40M di cPanel → *Select PHP Version → Options* (atau *MultiPHP INI Editor*).

**Lebih aman (opsional)**: kalau hosting mengizinkan folder di luar `public_html`, ubah `upload_dir` di `config.php`, misalnya ke `__DIR__ . '/../../storage/uploads'`. Dengan begitu foto tersimpan di luar web root.

**Hosting pakai Nginx?** File `.htaccess` tidak dibaca di Nginx. Minta admin hosting memblokir akses ke `/api/lib/`, `/api/storage/`, dan `/api/config.php`.

## API singkat

Semua request lewat `api/?r=<route>`. Bentuk route seperti ini dipakai supaya jalan di hosting mana pun tanpa aturan rewrite. Semua request `POST` wajib mengirim header `X-CSRF-Token` (didapat dari `GET auth/me`).

| Route | Method | Keterangan |
|---|---|---|
| `auth/me` | GET | user aktif, token CSRF, apakah perlu setup |
| `auth/login`, `auth/logout`, `auth/setup` | POST | login, logout, buat admin pertama |
| `dashboard` | GET | ringkasan dan jadwal 7 hari ke depan |
| `models`, `models/{id}` | GET / POST | daftar dan buat, detail |
| `models/{id}/update`, `models/{id}/delete` | POST | ubah, hapus |
| `models/{id}/photos` | POST (multipart) | upload foto (`photos[]`) |
| `photos/{id}` | GET | file foto (harus login) |
| `photos/{id}/cover`, `photos/{id}/delete` | POST | jadikan cover, hapus |
| `clients`, `clients/{id}`, `…/update`, `…/delete` | GET / POST | data klien |
| `bookings`, `bookings/{id}`, `…/update`, `…/delete` | GET / POST | booking (ditolak kalau jadwal bentrok) |
| `bookings/options` | GET | daftar model dan klien untuk form |
| `calendar` | GET | booking dalam rentang tanggal |
| `users`, `users/{id}` | GET / POST | daftar dan tambah staf (admin); detail (admin, atau akun sendiri) |
| `users/{id}/update` | POST | ubah nama, email, password; `role` hanya oleh admin untuk akun lain |
| `users/{id}/delete` | POST | hapus staf (admin) |
| `models/{id}/publish` | POST | tayangkan/sembunyikan portofolio (`is_public`, `slug`) |
| `models/{id}/invite`, `models/{id}/revoke-access` | POST | buat link undangan portal, cabut akses portal |
| `portal/me`, `portal/login`, `portal/logout` | GET / POST | sesi portal model (terpisah dari staf) |
| `portal/invite/{token}` | GET / POST | cek link undangan, buat atau reset akun model |
| `portal/profile`, `portal/photos[/{id}/cover\|delete]` | POST | model mengubah data dan foto miliknya sendiri (profil publik jadi draft, foto jadi *pending*) |
| `approvals` | GET | model yang punya perubahan menunggu persetujuan |
| `models/{id}/draft/approve`, `models/{id}/draft/reject` | POST | setujui atau tolak perubahan profil (`note` = alasan) |
| `photos/{id}/approve`, `photos/{id}/reject` | POST | setujui atau tolak foto (`note` = alasan) |

Bagian yang bukan API: `portfolio/index.php` (halaman publik, dirender PHP) dan `portfolio/photo.php` (foto publik, hanya untuk model yang ditayangkan).
