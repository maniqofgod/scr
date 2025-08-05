# Proyek: Video Scraper & Downloader (Full-Stack)

## 1. Ringkasan Proyek

Aplikasi ini adalah versi full-stack JavaScript dari "Video Scraper & Downloader". Aplikasi ini menyediakan antarmuka web untuk mengelola konfigurasi scraper, menjalankan proses scraping, mengelola hasil, dan mengunduh video dari berbagai platform.

- **Backend**: Node.js + Express.js, Prisma, JWT
- **Frontend**: React + Vite
- **Database**: SQLite (default untuk pengembangan), PostgreSQL/MySQL (direkomendasikan untuk produksi)
- **Manajemen Tugas**: BullMQ dengan Redis
- **Layanan Eksternal**: Apify untuk scraping, `yt-dlp` untuk download

## 2. Arsitektur

- `backend/`: REST API berbasis Express.js yang menangani semua logika bisnis.
- `frontend/`: Single Page Application (SPA) berbasis React yang menjadi antarmuka pengguna.

## 3. Prasyarat Lokal (Pengembangan)

- **Node.js** (v18 atau lebih baru)
- **npm**
- **Git**
- **yt-dlp**: [Instruksi Instalasi](https://github.com/yt-dlp/yt-dlp#installation)
- **FFmpeg**: Diperlukan oleh `yt-dlp` (`sudo apt install ffmpeg`).
- **Redis**: Diperlukan oleh BullMQ.

## 4. Instalasi Lokal (Pengembangan)

1.  **Kloning Repositori**
    ```bash
    git clone <url-repositori-anda> video-scraper-js
    cd video-scraper-js
    ```

2.  **Konfigurasi Backend**
    - Pindah ke direktori `backend`: `cd backend`
    - Buat file `.env` dan isi variabel berikut:
      ```env
      # Ganti dengan URL koneksi database Anda (PostgreSQL/MySQL direkomendasikan untuk produksi)
      DATABASE_URL="file:./prisma/dev.db"
      
      # Port untuk server backend
      PORT=3033
      
      # Kunci rahasia untuk JWT (ganti dengan string acak yang kuat)
      JWT_SECRET="your-super-secret-and-long-jwt-key"
      JWT_EXPIRES_IN="1d"
      
      # Token API dari akun Apify Anda
      APIFY_TOKEN="your-apify-token"
      
      # Konfigurasi Redis
      REDIS_HOST="127.0.0.1"
      REDIS_PORT=6379
      ```

3.  **Instalasi & Setup Backend**
    ```bash
    npm install
    npx prisma migrate dev --name init
    npx prisma db seed
    ```

4.  **Instalasi Frontend**
    - Pindah ke direktori `frontend`: `cd ../frontend`
    - Instal dependensi: `npm install`

## 5. Menjalankan Aplikasi (Lokal)

Anda perlu menjalankan tiga proses di terminal terpisah:

1.  **Jalankan Redis Server**.
2.  **Jalankan Backend & Worker** (dari direktori `backend/`):
    - Server API: `npm run dev`
    - Worker: `node src/workers/scrapeWorker.js`
3.  **Jalankan Frontend** (dari direktori `frontend/`):
    - `npm run dev`
    - Aplikasi akan dapat diakses di `http://localhost:5033`.

---

## 6. Panduan Deployment ke VPS (Ubuntu)

Bagian ini menjelaskan cara men-deploy aplikasi ke server VPS menggunakan Git, PM2, dan Nginx.

### **Prasyarat di VPS**

Pastikan VPS Anda telah terinstal:
- **Git**: `sudo apt install git`
- **Node.js & npm**: Gunakan NVM untuk instalasi yang lebih mudah.
- **PM2**: `sudo npm install -g pm2`
- **Nginx**: `sudo apt install nginx`
- **Database Server** (PostgreSQL atau MySQL)
- **Redis Server**: `sudo apt install redis-server`
- **yt-dlp** & **FFmpeg**

### **Langkah 1: Dapatkan Kode dari GitHub**

1.  Login ke VPS Anda via SSH.
2.  Kloning repositori Anda ke direktori yang diinginkan, misalnya `/var/www`.
    ```bash
    cd /var/www
    git clone https://github.com/username/repo-anda.git
    cd repo-anda
    ```

### **Langkah 2: Konfigurasi Backend**

1.  Pindah ke direktori backend: `cd backend`
2.  Buat file `.env` untuk produksi.
    ```bash
    touch .env
    nano .env
    ```
3.  Isi file `.env` dengan konfigurasi produksi Anda. **PENTING**: Gunakan koneksi ke database PostgreSQL/MySQL Anda, bukan SQLite.
    ```env
    DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/DATABASE_NAME"
    PORT=3033
    JWT_SECRET="GANTI_DENGAN_KUNCI_RAHASIA_YANG_SANGAT_KUAT"
    APIFY_TOKEN="TOKEN_APIFY_ANDA"
    REDIS_HOST="127.0.0.1"
    REDIS_PORT=6379
    ```

### **Langkah 3: Instalasi & Build**

1.  **Instal dependensi backend**:
    ```bash
    npm install --production
    ```
2.  **Jalankan migrasi database**:
    ```bash
    npx prisma migrate deploy
    npx prisma db seed
    ```
3.  **Instal & build frontend**:
    - Pindah ke direktori frontend: `cd ../frontend`
    - Instal dependensi: `npm install`
    - Build aplikasi: `npm run build`
    - Ini akan membuat folder `dist` yang berisi file statis.

### **Langkah 4: Jalankan Aplikasi dengan PM2**

PM2 akan menjaga aplikasi Anda tetap berjalan di latar belakang.

1.  Pindah kembali ke direktori `backend`: `cd ../backend`
2.  Mulai server API Express:
    ```bash
    pm2 start src/server.js --name "scraper-api"
    ```
3.  Mulai worker antrian:
    ```bash
    pm2 start src/workers/scrapeWorker.js --name "scraper-worker"
    ```
4.  Simpan daftar proses PM2 agar otomatis berjalan saat reboot:
    ```bash
    pm2 save
    ```

### **Langkah 5: Konfigurasi Nginx sebagai Reverse Proxy**

Nginx akan melayani frontend Anda dan meneruskan permintaan API ke backend.

1.  Buat file konfigurasi Nginx baru:
    ```bash
    sudo nano /etc/nginx/sites-available/your-domain.com
    ```
2.  Isi dengan konfigurasi berikut (ganti `your-domain.com` dan path root):
    ```nginx
    server {
        listen 80;
        server_name your-domain.com www.your-domain.com;

        # Path ke folder build frontend Anda
        root /var/www/repo-anda/frontend/dist;
        index index.html;

        # Melayani file statis secara langsung
        location / {
            try_files $uri $uri/ /index.html;
        }

        # Meneruskan permintaan API ke backend Node.js
        location /api {
            proxy_pass http://localhost:3033;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }
    }
    ```
3.  Aktifkan konfigurasi dengan membuat symbolic link:
    ```bash
    sudo ln -s /etc/nginx/sites-available/your-domain.com /etc/nginx/sites-enabled/
    ```
4.  Test konfigurasi Nginx dan restart:
    ```bash
    sudo nginx -t
    sudo systemctl restart nginx
    ```

### **Langkah 6: Firewall & HTTPS (Sangat Direkomendasikan)**

1.  **Firewall**: Buka port untuk HTTP dan HTTPS.
    ```bash
    sudo ufw allow 'Nginx Full'
    ```
2.  **HTTPS**: Gunakan Certbot untuk mendapatkan sertifikat SSL gratis dari Let's Encrypt.
    ```bash
    sudo apt install certbot python3-certbot-nginx
    sudo certbot --nginx -d your-domain.com -d www.your-domain.com
    ```

Aplikasi Anda sekarang seharusnya sudah berjalan di domain Anda dengan HTTPS.
