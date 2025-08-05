Proyek: Video Scraper & Downloader (Versi Full-Stack JavaScript)
1. Ringkasan Proyek
Dokumen ini merinci rencana untuk migrasi dan pengembangan ulang aplikasi "Video Scraper & Downloader" dari basis kode Python/Flask menjadi aplikasi full-stack JavaScript modern. Aplikasi baru akan memiliki fungsionalitas yang sama atau lebih baik, dengan arsitektur yang lebih skalabel dan pengalaman pengguna yang lebih interaktif.
Tujuan utamanya adalah menyediakan sebuah antarmuka web bagi pengguna untuk:
Mengelola Konfigurasi: Mengatur target scraper untuk berbagai platform media sosial (YouTube, TikTok, Instagram, dll.) melalui konfigurasi Apify.
Menjalankan Proses Scraping: Memulai, memantau, dan membatalkan tugas scraping data video dari platform target.
Mengelola Hasil: Menjelajahi, memfilter, dan mengelola data hasil scraping yang disimpan dalam format JSON.
Interaksi dengan Video: Melihat pratinjau (preview) dan mengunduh video individual dengan kualitas yang diinginkan.
Manajemen Pengguna & Hak Akses: Sistem otentikasi dengan peran admin dan pengguna biasa.
Aplikasi ini dirancang untuk berjalan di server Linux dan akan memanfaatkan alat-alat ekosistem Node.js.
2. Arsitektur & Teknologi
Aplikasi akan dibangun dengan arsitektur client-server yang terpisah. Backend akan menyediakan REST API, dan Frontend akan menjadi Single Page Application (SPA) yang mengonsumsi API tersebut.
2.1. Peta Teknologi (Python vs. JavaScript)
Komponen	Stack Python (Lama)	Stack JavaScript (Baru)	Alasan Pemilihan
Backend Framework	Flask	Node.js + Express.js	Pilihan standar industri, ekosistem middleware yang kaya, dan performa tinggi untuk aplikasi I/O-bound.
Frontend	Jinja2 Templates (MPA)	React + Vite	Membuat UI yang sangat interaktif dan responsif (SPA). Vite memberikan pengalaman pengembangan yang super cepat.
Database ORM	SQLAlchemy	Prisma	ORM modern yang type-safe, dengan skema deklaratif yang mudah dibaca dan migrasi yang kuat.
Database	SQLite	SQLite (untuk kemudahan) atau PostgreSQL (untuk skalabilitas)	SQLite cocok untuk memulai karena tidak memerlukan server terpisah. PostgreSQL adalah pilihan yang lebih baik untuk produksi.
Otentikasi	Flask-Login, Werkzeug	Passport.js dengan strategy passport-local, dan jsonwebtoken (JWT)	Fleksibel dan standar de-facto untuk otentikasi di Node.js. JWT akan digunakan untuk otentikasi API.
Proses Asinkron	Python threading	Worker Threads atau BullMQ (Antrian Tugas)	BullMQ (berbasis Redis) lebih tangguh untuk mengelola tugas scraping yang berjalan lama, memungkinkan persistensi dan skalabilitas.
HTTP Client	requests	Axios	Klien HTTP berbasis promise yang andal dan mudah digunakan di browser maupun Node.js.
Apify Client	apify_client (Python)	apify-client (NPM Package)	Pustaka resmi dari Apify untuk berinteraksi dengan platform mereka dari JavaScript.
Video Downloader	yt-dlp (Python library)	yt-dlp (CLI) via child_process	Memanggil yt-dlp sebagai proses command-line dari Node.js adalah cara paling andal untuk memastikan kompatibilitas dan pembaruan.
Deployment	Waitress / Gunicorn	PM2 (Process Manager) + Nginx (Reverse Proxy)	PM2 adalah manajer proses produksi yang kuat untuk Node.js. Nginx sangat efisien untuk melayani file statis dan sebagai reverse proxy.
Lingkungan	Windows/Umum	Linux (Ubuntu/Debian)	Sesuai permintaan; standar industri untuk hosting aplikasi web.
2.2. Diagram Arsitektur
Generated mermaid
graph TD
    subgraph "Pengguna"
        User[<i class='fa fa-user'></i> Pengguna/Admin]
    end

    subgraph "Browser"
        A[React SPA]
    end

    subgraph "Server Linux"
        Nginx(Nginx Reverse Proxy)

        subgraph "Node.js Backend"
            B(Express.js API)
            C{Manajemen Tugas <br> (BullMQ + Redis)}
            D[Prisma ORM]
            E[File System <br> (JSON, Video Temp)]
        end

        subgraph "Layanan Eksternal"
            F(Apify API)
            G(CLI: yt-dlp, ffmpeg)
        end

        subgraph "Database"
            H[(SQLite / PostgreSQL)]
        end
    end

    User -- Interaksi --> A
    A -- Permintaan API --> Nginx
    Nginx -- /api/* --> B
    Nginx -- /* --> A(Melayani File Statis React)

    B -- Auth, CRUD --> D
    B -- Mulai/Status Scrape --> C
    B -- Download, Preview --> G
    B -- Simpan Hasil --> E

    C -- Jalankan Scrape --> F
    D -- Query --> H
Use code with caution.
Mermaid
3. Struktur Direktori Proyek
Proyek akan diorganisir sebagai monorepo sederhana untuk memisahkan backend dan frontend.
Generated code
video-scraper-js/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Skema database untuk User dan ApiKey
│   │   └── migrations/
│   ├── src/
│   │   ├── api/               # Router untuk setiap entitas (auth, users, scrape, settings)
│   │   ├── controllers/       # Logika bisnis untuk setiap endpoint
│   │   ├── middleware/        # Middleware Express (misal: auth, admin check)
│   │   ├── services/          # Logika terisolasi (misal: apifyService, ytdlpService)
│   │   ├── config/            # Konfigurasi aplikasi (database, apify, dll)
│   │   ├── workers/           # Logika untuk tugas scraping yang berjalan di antrian
│   │   └── app.js             # Inisialisasi aplikasi Express
│   ├── .env                   # Variabel lingkungan (kunci API, koneksi DB, dll)
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/               # Fungsi untuk memanggil backend API (menggunakan Axios)
│   │   ├── assets/
│   │   ├── components/        # Komponen React yang dapat digunakan kembali (Button, Modal, etc.)
│   │   ├── hooks/             # Custom hooks (misal: useAuth, useScrapeTask)
│   │   ├── pages/             # Komponen untuk setiap halaman (Login, Dashboard, Admin)
│   │   ├── context/           # React Context untuk state global (misal: AuthContext)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── .gitignore
├── planproject.md             # (File ini)
└── README.md
Use code with caution.
4. Model Data & Skema Database (Prisma)
File backend/prisma/schema.prisma akan mendefinisikan model data kita.
Generated prisma
// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite" // Ganti ke "postgresql" jika menggunakan PostgreSQL
  url      = env("DATABASE_URL")
}

model User {
  id            Int      @id @default(autoincrement())
  username      String   @unique
  passwordHash  String
  role          String   @default("user") // "user" atau "admin"
  createdAt     DateTime @default(now())
  apiKeys       ApiKey[]
}

model ApiKey {
  id        Int      @id @default(autoincrement())
  key       String   @unique
  createdAt DateTime @default(now())
  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}
Use code with caution.
Prisma
5. Rincian API Endpoint
Backend akan mengekspos REST API yang stateful (menggunakan session) atau stateless (menggunakan JWT). Berikut adalah endpoint utamanya:
Otentikasi (/api/auth)
POST /login: Login pengguna, mengembalikan JWT.
POST /logout: (Jika menggunakan JWT di sisi klien, hanya perlu menghapus token).
GET /me: Mendapatkan data pengguna yang sedang login.
Manajemen Pengguna (Admin) (/api/admin/users)
GET /: Mendapatkan semua pengguna.
POST /: Membuat pengguna baru.
PUT /:userId: Memperbarui data pengguna (username, role, password).
DELETE /:userId: Menghapus pengguna.
Scraper (/api/scrape)
POST /start: Memulai tugas scraping baru. Mengembalikan taskId.
GET /status/:taskId: Mendapatkan status dan log dari tugas yang berjalan.
POST /cancel/:taskId: Membatalkan tugas yang sedang berjalan.
Hasil Data (/api/data)
GET /files: Mendapatkan daftar file JSON hasil scrape.
POST /files/load: Memuat file JSON tertentu ke dalam sesi/state aktif.
DELETE /files: Menghapus file JSON.
POST /upload: Mengunggah file JSON.
GET /items: Mendapatkan daftar item yang sudah dinormalisasi dari file yang aktif.
GET /items/:index/details: Mendapatkan detail teks untuk satu item.
Download & Preview (/api/media)
GET /preview/:index: Mendapatkan URL streaming untuk pratinjau video.
GET /download/:index: Memulai proses download video dan mengalirkannya ke klien.
Pengaturan (/api/settings)
GET /: Mendapatkan semua pengaturan (download path, cookies).
POST /: Memperbarui pengaturan.
GET /apify-config: Mendapatkan konfigurasi aktor Apify.
POST /apify-config: (Admin) Menyimpan konfigurasi aktor Apify.
6. Alur Kerja Utama
6.1. Alur Proses Scraping
Frontend: Pengguna mengisi form (platform, target, opsi), lalu menekan "Mulai".
Frontend: Mengirim permintaan POST ke /api/scrape/start dengan data form.
Backend: Menerima permintaan, membuat taskId, dan menambahkan tugas ke antrian (BullMQ).
Backend: Worker mengambil tugas dari antrian.
Worker: Memanggil apifyService untuk memulai Aktor Apify. Secara periodik, status Aktor diperbarui di database atau cache Redis yang terkait dengan taskId.
Frontend: Setelah mendapat taskId, secara berkala (polling) atau melalui WebSocket, memanggil GET /api/scrape/status/:taskId untuk memperbarui UI dengan log dan status.
Worker: Setelah Aktor Apify selesai, worker mengunduh hasil, memanggil dataParser, dan menyimpan data yang sudah dinormalisasi ke dalam file output_{timestamp}.json. Status tugas diperbarui menjadi "completed".
Frontend: Menampilkan status "Selesai" dan jumlah item yang ditemukan.
6.2. Alur Download Video
Frontend: Pengguna menekan tombol "Download" pada salah satu item di daftar.
Frontend: Membuka URL baru atau mengirim permintaan GET ke /api/media/download/:index.
Backend: Menerima permintaan, membaca file JSON yang aktif untuk mendapatkan URL video dari item dengan :index yang sesuai.
Backend: Memanggil ytdlpService. Layanan ini akan menjalankan perintah yt-dlp CLI dengan child_process.spawn.
Backend: yt-dlp akan mengunduh video ke direktori temporer di server.
Backend: Setelah file selesai diunduh, backend membaca file tersebut dan mengalirkannya (stream) sebagai respons HTTP dengan header Content-Disposition: attachment agar browser menampilkannya sebagai unduhan.
Backend: Membersihkan file temporer setelah respons dikirim.
7. Penyiapan & Deployment di Lingkungan Linux
7.1. Prasyarat
Server Linux (rekomendasi: Ubuntu 22.04 LTS).
Node.js (v18 atau lebih baru).
npm atau yarn.
Git.
PM2 (npm install -g pm2).
Nginx.
yt-dlp (diinstal secara global dan dapat diakses dari PATH).
FFmpeg (diperlukan oleh yt-dlp untuk menggabungkan video dan audio).
(Opsional) Redis jika menggunakan BullMQ.
7.2. Langkah-langkah Deployment
Kloning Repositori:
Generated bash
git clone <url-repositori-anda> /var/www/video-scraper
cd /var/www/video-scraper
Use code with caution.
Bash
Instalasi Dependensi:
Generated bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
Use code with caution.
Bash
Konfigurasi Lingkungan:
Buat file .env di dalam direktori backend/ dari env.example.
Isi DATABASE_URL, JWT_SECRET, dan kunci API lainnya.
Setup Database:
Generated bash
cd backend
npx prisma migrate deploy # Menerapkan migrasi ke database produksi
npx prisma db seed      # (Jika ada) Menjalankan seed untuk membuat user admin
Use code with caution.
Bash
Build Frontend:
Generated bash
cd ../frontend
npm run build # Ini akan membuat direktori `dist/` dengan file statis
Use code with caution.
Bash
Konfigurasi Nginx:
Buat file konfigurasi baru di /etc/nginx/sites-available/video-scraper.conf.
Generated nginx
server {
    listen 80;
    server_name your_domain.com; # Ganti dengan domain atau IP server Anda

    root /var/www/video-scraper/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000; # Port backend Express.js
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
Use code with caution.
Nginx
Aktifkan site: sudo ln -s /etc/nginx/sites-available/video-scraper.conf /etc/nginx/sites-enabled/
Test dan reload Nginx: sudo nginx -t && sudo systemctl reload nginx
Jalankan Backend dengan PM2:
Generated bash
cd /var/www/video-scraper/backend
pm2 start src/app.js --name video-scraper-api
pm2 save # Menyimpan daftar proses agar otomatis berjalan saat reboot
pm2 startup # Ikuti instruksi untuk mengaktifkan startup script
Use code with caution.
Bash
Aplikasi sekarang seharusnya dapat diakses melalui domain atau alamat IP yang telah dikonfigurasi.
8. Rencana & Tahapan Pengembangan
Fase 1: Fondasi Backend & Otentikasi
Setup proyek Node.js/Express dan struktur direktori.
Konfigurasi Prisma dengan skema User dan ApiKey.
Implementasi endpoint API untuk registrasi, login, dan manajemen pengguna (CRUD admin).
Implementasi middleware otentikasi (JWT).
Fase 2: Inti Scraping & Manajemen Tugas
Buat apifyService untuk berinteraksi dengan Apify Client.
Konfigurasi apify_config.json dan muat secara dinamis.
Implementasi endpoint /api/scrape/start untuk memulai tugas.
(Opsional/Dianjurkan) Integrasi BullMQ untuk manajemen tugas.
Implementasi endpoint status dan pembatalan.
Buat dataParser versi JavaScript.
Fase 3: Fondasi Frontend
Setup proyek React/Vite.
Buat layout utama aplikasi.
Buat halaman Login dan Dashboard (terproteksi).
Implementasi React Context atau state management lain untuk otentikasi.
Fase 4: Integrasi Scraper di Frontend
Buat komponen form untuk memulai scraping.
Buat UI untuk menampilkan log dan status tugas secara real-time.
Buat komponen untuk menampilkan daftar file JSON hasil scrape.
Implementasi logika untuk memuat, menghapus, dan mengunggah file JSON.
Fase 5: Fitur Media & Admin Panel
Buat komponen untuk menampilkan daftar item video dari file JSON yang aktif.
Implementasi fitur preview video dalam modal.
Implementasi fungsi download video.
Buat halaman/panel admin untuk manajemen pengguna dan pengaturan aplikasi.
Fase 6: Finalisasi & Deployment
Pengujian end-to-end.
Penanganan error dan perbaikan bug.
Menulis dokumentasi README.md.
Melakukan deployment ke server Linux sesuai panduan di atas.