# Project Plan Aplikasi

## 1. Tampilan (UI/UX)

Aplikasi ini memiliki antarmuka pengguna yang dirancang untuk kemudahan penggunaan dan navigasi yang intuitif, dengan dukungan tema terang dan gelap.

*   **Halaman Login:**
    *   Formulir login dengan input untuk username/email dan password.
    *   Tombol "Login" dan mungkin opsi "Lupa Password".
    *   Desain responsif untuk berbagai ukuran layar.
*   **Header (Navigasi Atas):**
    *   Logo aplikasi.
    *   Nama pengguna yang sedang login.
    *   Tombol untuk mengganti tema (terang/gelap).
    *   Tombol "Logout".
*   **Sidebar (Navigasi Samping):**
    *   Menu navigasi utama ke halaman-halaman seperti Dashboard, Downloader, History, Admin, Analytics, File Manager.
    *   Ikon yang relevan untuk setiap menu.
    *   Dapat diciutkan/diperluas untuk menghemat ruang.
*   **Halaman Dashboard:**
    *   Ringkasan aktivitas atau statistik penting.
    *   Mungkin menampilkan status tugas scraping yang sedang berjalan.
    *   Widget atau kartu informasi yang dapat dikustomisasi.
*   **Halaman Downloader:**
    *   Formulir untuk memasukkan URL atau parameter scraping.
    *   Pilihan platform (YouTube, TikTok, Douyin, dll.).
    *   Tombol "Mulai Scraping/Download".
    *   Area untuk menampilkan hasil scraping atau status download.
    *   Mungkin ada opsi untuk mengelola cookie atau konfigurasi Apify.
*   **Halaman History:**
    *   Tabel atau daftar riwayat download/scraping.
    *   Kolom informasi seperti URL, tanggal, status, ukuran file, tinggi/lebar video.
    *   Fungsi pencarian dan filter lanjutan (berdasarkan tanggal, platform, status).
    *   Opsi untuk melihat detail, memutar video (modal), atau menghapus entri.
*   **Halaman Admin:**
    *   **Manajemen Pengguna:** Tabel daftar pengguna, opsi untuk menambah, mengedit, menghapus pengguna, mengubah peran.
    *   **Manajemen API Key:** Daftar API key, opsi untuk membuat, mengedit, menghapus API key.
    *   **Manajemen Konfigurasi Apify:** Formulir untuk mengelola konfigurasi Apify (token, proxy, dll.).
    *   **Manajemen Cookie:** Antarmuka untuk mengelola cookie yang digunakan untuk scraping.
    *   **Code Generator:** Antarmuka untuk menghasilkan kode aktor Apify.
*   **Halaman Analytics:**
    *   Grafik dan statistik terkait penggunaan aplikasi (misalnya, jumlah download per platform, pengguna aktif).
    *   Filter berdasarkan periode waktu.
*   **Halaman File Manager:**
    *   Daftar file yang telah di-download atau hasil scraping.
    *   Opsi untuk melihat, mengunduh, atau menghapus file.
    *   Navigasi direktori.
*   **Komponen Umum:**
    *   Modal untuk konfirmasi, detail, atau pemutar video.
    *   Notifikasi (toast messages) untuk umpan balik pengguna.
    *   Loading spinner atau indikator progres.

## 2. Sistem (Arsitektur)

Aplikasi ini mengadopsi arsitektur modular dengan pemisahan yang jelas antara frontend dan backend.

*   **Arsitektur Umum:**
    *   **Backend (Node.js/Express):** Menyediakan API RESTful untuk frontend.
    *   **Frontend (React/Vite):** Antarmuka pengguna yang berinteraksi dengan backend melalui API.
    *   **Database (Prisma/SQLite):** ORM untuk interaksi database, menggunakan SQLite untuk kesederhanaan dan portabilitas.
*   **Komponen Backend:**
    *   **Server Utama:** `backend/src/server.js` menginisialisasi aplikasi Express.
    *   **Aplikasi Express:** `backend/src/app.js` mengkonfigurasi middleware, routing, dan error handling.
    *   **API Routes:** `backend/src/api/*.js` mendefinisikan endpoint untuk berbagai fitur (admin, analytics, auth, data, files, keys, media, scrape, users).
    *   **Controllers:** `backend/src/controllers/*.js` berisi logika bisnis untuk setiap endpoint API.
    *   **Services:** `backend/src/services/*.js` mengabstraksi logika eksternal atau kompleks (misalnya, `apifyService.js`, `ytdlpService.js`, `dataParser.js`, `userService.js`, `codeGenerator.js`).
    *   **Workers:** `backend/src/workers/scrapeWorker.js` menangani tugas scraping yang berjalan di latar belakang (menggunakan BullMQ atau sejenisnya).
    *   **Middleware:** `backend/src/middleware/auth.js` untuk autentikasi dan otorisasi.
    *   **Konfigurasi:** `backend/src/config/*.js` untuk pengaturan aplikasi, database, passport, antrian, Apify, dan cookie.
    *   **Prisma:** `backend/prisma/schema.prisma` mendefinisikan skema database, `backend/prisma/seed.js` untuk data awal, dan `backend/prisma/migrations/` untuk manajemen migrasi database.
*   **Komponen Frontend:**
    *   **Aplikasi React:** `frontend/src/main.jsx` sebagai entry point.
    *   **Komponen:** `frontend/src/components/*.jsx` untuk UI yang dapat digunakan kembali (Header, Sidebar, ScrapeForm, VideoList, dll.).
    *   **Halaman:** `frontend/src/pages/*.jsx` untuk tampilan halaman utama (Dashboard, Downloader, History, Admin, dll.).
    *   **Context API:** `frontend/src/context/AuthContext.jsx`, `frontend/src/context/ThemeContext.jsx` untuk manajemen state global.
    *   **Hooks Kustom:** `frontend/src/hooks/useScrapeTask.js` untuk logika reusable.
    *   **API Client:** `frontend/src/api/axiosConfig.js` untuk konfigurasi Axios.
    *   **Styling:** `frontend/src/*.css` dan `frontend/src/components/*.css`, `frontend/src/pages/*.css` untuk styling.

## 3. Fungsi (Fitur)

Aplikasi ini menyediakan serangkaian fitur lengkap untuk scraping dan manajemen media.

*   **Autentikasi Pengguna:**
    *   Login pengguna dengan kredensial.
    *   Manajemen sesi (JWT atau cookie-based).
    *   Logout.
*   **Manajemen Pengguna (Admin):**
    *   Melihat daftar pengguna.
    *   Menambah, mengedit, menghapus pengguna.
    *   Mengelola peran pengguna (misalnya, admin, pengguna biasa).
*   **Manajemen API Key (Admin):**
    *   Membuat dan mengelola API key untuk akses terprogram.
*   **Manajemen Konfigurasi Apify (Admin):**
    *   Mengatur token Apify.
    *   Mengkonfigurasi proxy untuk scraping.
    *   Mengelola konfigurasi aktor Apify.
*   **Manajemen Cookie (Admin):**
    *   Menambah, mengedit, menghapus cookie yang digunakan untuk scraping.
*   **Scraping & Download Media:**
    *   Memasukkan URL dari berbagai platform (YouTube, TikTok, Douyin, dll.).
    *   Memulai tugas scraping/download.
    *   Mendukung berbagai jenis scraping (berdasarkan keyword, hashtag, profil, dll.).
    *   Menggunakan layanan eksternal seperti Apify dan yt-dlp.
*   **Riwayat Download/Scraping:**
    *   Melihat daftar semua tugas yang telah selesai.
    *   Menampilkan detail seperti URL, platform, tanggal, status, ukuran, tinggi/lebar video.
    *   Fungsi pencarian dan filter.
    *   Memutar video yang di-download langsung dari riwayat.
*   **Manajemen File:**
    *   Melihat daftar file yang di-download.
    *   Mengunduh file ke perangkat lokal.
    *   Menghapus file.
*   **Analisis & Statistik:**
    *   Menampilkan grafik dan data tentang penggunaan aplikasi.
    *   Statistik scraping (jumlah tugas, keberhasilan/kegagalan).
    *   Statistik pengguna.
*   **Code Generator (Admin):**
    *   Alat untuk membantu membuat kode aktor Apify secara otomatis.
*   **Tema Aplikasi:**
    *   Mengganti antara tema terang dan gelap.

## 4. Proses (Alur Kerja)

Berikut adalah alur kerja utama dalam aplikasi:

*   **Alur Kerja Pengguna Umum:**
    1.  **Login:** Pengguna mengakses aplikasi, memasukkan kredensial, dan login. Jika berhasil, diarahkan ke Dashboard.
    2.  **Navigasi:** Pengguna menggunakan Sidebar untuk menavigasi antar halaman (Dashboard, Downloader, History, dll.).
    3.  **Penggantian Tema:** Pengguna dapat mengganti tema terang/gelap melalui tombol di Header.
    4.  **Logout:** Pengguna dapat keluar dari sesi melalui tombol di Header.
*   **Alur Kerja Scraping/Download:**
    1.  **Input Parameter:** Pengguna pergi ke halaman Downloader, memilih platform, dan memasukkan URL/keyword/parameter yang diperlukan.
    2.  **Mulai Tugas:** Pengguna mengklik tombol "Mulai Scraping/Download".
    3.  **Proses Backend:** Backend menerima permintaan, memvalidasi input, dan menambahkan tugas ke antrian (`scrapeWorker.js`).
    4.  **Eksekusi Scraping:** `scrapeWorker.js` mengambil tugas dari antrian, menggunakan `apifyService.js` atau `ytdlpService.js` untuk melakukan scraping/download.
    5.  **Penyimpanan Data:** Hasil scraping (metadata, file media) disimpan ke database (melalui Prisma) dan sistem file.
    6.  **Pembaruan Riwayat:** Riwayat download diperbarui dengan status dan detail tugas yang telah selesai.
    7.  **Notifikasi Frontend:** Frontend mungkin menerima notifikasi real-time tentang status tugas.
*   **Alur Kerja Manajemen Riwayat:**
    1.  **Akses Riwayat:** Pengguna pergi ke halaman History.
    2.  **Pencarian/Filter:** Pengguna dapat mencari atau memfilter riwayat berdasarkan kriteria tertentu.
    3.  **Melihat Detail/Memutar:** Pengguna dapat mengklik entri riwayat untuk melihat detail atau memutar video dalam modal.
    4.  **Penghapusan:** Pengguna dapat menghapus entri riwayat dan file terkait.
*   **Alur Kerja Admin:**
    1.  **Login sebagai Admin:** Pengguna dengan peran admin login.
    2.  **Akses Halaman Admin:** Admin menavigasi ke halaman Admin.
    3.  **Manajemen:** Admin dapat melakukan operasi CRUD (Create, Read, Update, Delete) pada pengguna, API key, konfigurasi Apify, dan cookie melalui antarmuka yang disediakan.
    4.  **Code Generation:** Admin dapat menggunakan Code Generator untuk membuat kode aktor Apify.

## 5. Struktur (Organisasi Kode/Proyek)

Struktur proyek diorganisir secara logis untuk memisahkan concerns dan memfasilitasi pengembangan.

*   **Direktori Utama:**
    *   `d:/scrap/backend/`: Berisi semua kode dan konfigurasi untuk aplikasi backend Node.js.
    *   `d:/scrap/frontend/`: Berisi semua kode dan konfigurasi untuk aplikasi frontend React.
    *   `d:/scrap/build/`: Direktori output untuk build frontend (jika ada di root).
*   **Struktur `backend/`:**
    *   `backend/data/`: Untuk menyimpan data hasil scraping atau file admin.
    *   `backend/prisma/`: Skema database, migrasi, dan seed data.
        *   `schema.prisma`: Definisi model database.
        *   `migrations/`: Skrip migrasi database.
        *   `seed.js`: Skrip untuk mengisi data awal.
    *   `backend/src/`: Kode sumber backend.
        *   `api/`: Definisi rute API (misalnya, `admin.js`, `scrape.js`, `auth.js`).
        *   `config/`: File konfigurasi (misalnya, `db.js`, `passport.js`, `apify_config.json`).
        *   `controllers/`: Logika bisnis untuk setiap rute API (misalnya, `scrapeController.js`, `authController.js`).
        *   `middleware/`: Middleware Express (misalnya, `auth.js`).
        *   `services/`: Logika yang dapat digunakan kembali atau integrasi eksternal (misalnya, `apifyService.js`, `ytdlpService.js`, `dataParser.js`).
        *   `workers/`: Proses latar belakang atau antrian (misalnya, `scrapeWorker.js`).
        *   `app.js`: Konfigurasi aplikasi Express.
        *   `server.js`: Titik masuk server.
    *   `backend/package.json`: Dependensi dan skrip proyek backend.
*   **Struktur `frontend/`:**
    *   `frontend/public/`: Aset statis.
    *   `frontend/src/`: Kode sumber frontend.
        *   `api/`: Konfigurasi klien API (misalnya, `axiosConfig.js`).
        *   `components/`: Komponen UI yang dapat digunakan kembali (misalnya, `Header.jsx`, `ScrapeForm.jsx`).
        *   `context/`: Konteks React untuk manajemen state global (misalnya, `AuthContext.jsx`, `ThemeContext.jsx`).
        *   `hooks/`: Hooks kustom React (misalnya, `useScrapeTask.js`).
        *   `pages/`: Komponen halaman utama (misalnya, `DashboardPage.jsx`, `DownloaderPage.jsx`).
        *   `App.jsx`: Komponen utama aplikasi.
        *   `index.css`: Styling global.
        *   `main.jsx`: Titik masuk aplikasi React.
    *   `frontend/package.json`: Dependensi dan skrip proyek frontend.
    *   `frontend/vite.config.js`: Konfigurasi Vite.

Project Plan ini memberikan gambaran lengkap tentang tampilan, sistem, fungsi, proses, dan struktur aplikasi.