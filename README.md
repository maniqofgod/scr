# Video Scraper & Downloader - cPanel Deployment Guide

Aplikasi scraper video lengkap dengan interface web modern untuk scraping dan mendownload video dari berbagai platform media sosial.

## 🚀 Quick Start (Development)

### Prerequisites
- Node.js 16+
- npm atau yarn
- Redis (untuk queue system)

### Instalasi
```bash
# Clone repository
git clone <your-repo-url>
cd video-scraper

# Install dependencies
npm install

# Setup database
cd backend
npx prisma migrate dev
npx prisma generate

# Jalankan development server
npm run dev
```

## 🌐 **Production Deployment ke cPanel**

### Step 1: Persiapan File

#### 1.1 Build Frontend untuk Production
```bash
cd frontend
npm run build
```

#### 1.2 Setup PM2 untuk Production
```bash
# Install PM2 globally
npm install -g pm2

# Buat ecosystem file untuk PM2
nano ecosystem.config.js
```

**Isi ecosystem.config.js:**
```javascript
module.exports = {
  apps: [
    {
      name: 'video-scraper-backend',
      script: 'src/server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3002
      },
      error_log: './logs/err.log',
      out_log: './logs/out.log',
      log_log: './logs/combined.log',
      time: true
    }
  ]
};
```

### Step 2: Upload ke cPanel

#### 2.1 Upload via File Manager atau FTP
- Upload seluruh folder project ke `public_html` atau subdomain
- Atau buat folder terpisah: `public_html/scraper/`

#### 2.2 File Structure setelah Upload:
```
public_html/scraper/
├── backend/
│   ├── src/
│   ├── node_modules/
│   ├── package.json
│   ├── ecosystem.config.js
│   ├── prisma/
│   └── data/
├── frontend/
│   ├── dist/ (hasil build)
│   ├── node_modules/
│   └── package.json
└── logs/
```

### Step 3: Setup Environment Variables

#### 3.1 Buat .env file
```bash
cd backend
nano .env
```

**Isi .env:**
```env
NODE_ENV=production
PORT=3002
DATABASE_URL="file:./dev.db"

# JWT Secret (generate random string)
JWT_SECRET="your-super-secret-jwt-key-here"

# Redis untuk cPanel (jika tersedia)
REDIS_URL="redis://localhost:6379"

# Apify API Key (dapatkan dari https://console.apify.com/)
APIFY_API_KEY="your-apify-api-key"

# Session Secret
SESSION_SECRET="your-session-secret"
```

#### 3.2 Setup Database
```bash
# Migrate database
npx prisma migrate deploy
npx prisma generate
```

### Step 4: Setup Node.js di cPanel

#### 4.1 Via cPanel Application Manager
1. Login ke cPanel
2. Cari **"Setup Node.js App"** atau **"Application Manager"**
3. Create New Application:
   - **Application root**: `/home/username/public_html/scraper/backend`
   - **Application URL**: `scraper.yourdomain.com` atau `yourdomain.com/scraper`
   - **Application startup file**: `src/server.js`
   - **Node.js version**: 16+ (pilih yang tersedia)

#### 4.2 Via Terminal SSH (Alternatif)
```bash
# Masuk ke SSH cPanel
ssh username@yourdomain.com

# Install PM2 jika belum ada
npm install -g pm2

# Jalankan aplikasi
cd public_html/scraper/backend
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### Step 5: Setup Frontend Static Files

#### 5.1 Via .htaccess (Apache)
Buat file `.htaccess` di root frontend:
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

#### 5.2 Configure Reverse Proxy (Opsional)
Untuk subdomain dedicated:
```apache
# .htaccess di public_html/scraper/
RewriteEngine On
RewriteRule ^api/(.*) http://localhost:3002/api/$1 [P,L]
RewriteRule ^(.*) /scraper/frontend/dist/$1 [L]
```

### Step 6: Setup SSL (HTTPS)

#### 6.1 Via cPanel AutoSSL
1. Masuk ke cPanel
2. Cari **"SSL/TLS"**
3. Klik **"Manage SSL sites"**
4. Pilih domain dan generate certificate

### Step 7: Database Setup

#### 7.1 Untuk SQLite (Default)
```bash
# Pastikan folder data memiliki permission write
chmod 755 data/
chmod 644 data/*.db
```

#### 7.2 Untuk MySQL/MariaDB (Alternatif)
```sql
-- Buat database di phpMyAdmin/cPanel
CREATE DATABASE video_scraper;
```

Update `.env`:
```env
DATABASE_URL="mysql://username:password@localhost:3306/video_scraper"
```

### Step 8: Setup Cron Jobs (Opsional)

#### 8.1 Cleanup Old Files
```bash
# Via cPanel Cron Jobs
# Jalankan setiap hari jam 2 pagi
0 2 * * * cd /home/username/public_html/scraper/backend && npm run cleanup
```

#### 8.2 Backup Database
```bash
# Backup harian
0 3 * * * cp /home/username/public_html/scraper/backend/data/dev.db /home/username/backups/scraper_$(date +\%Y\%m\%d).db
```

### Step 9: Setup File Permissions

```bash
# Set proper permissions
chmod -R 755 public_html/scraper/
chmod -R 777 public_html/scraper/backend/data/
chmod -R 777 public_html/scraper/backend/temp_downloads/
chmod -R 777 public_html/scraper/logs/
```

### Step 10: Testing Deployment

#### 10.1 Test Backend API
```bash
curl http://localhost:3002/api/health
curl http://yourdomain.com/scraper/api/health
```

#### 10.2 Test Frontend
- Buka browser: `https://yourdomain.com/scraper/`
- Login dengan akun admin
- Test scraping dengan keyword

### Step 11: Monitoring & Maintenance

#### 11.1 PM2 Commands
```bash
# Check status aplikasi
pm2 status

# Restart aplikasi
pm2 restart video-scraper-backend

# Lihat logs
pm2 logs video-scraper-backend

# Monitor resources
pm2 monit
```

#### 11.2 Log Files
- Application logs: `logs/`
- PM2 logs: `~/.pm2/logs/`
- System logs: `/var/log/apache2/`

## 🛠️ Troubleshooting

### Error: Port Already in Use
```bash
# Kill process menggunakan port
lsof -ti:3002 | xargs kill -9
```

### Error: Database Connection
```bash
# Reset database
cd backend
npx prisma migrate reset --force
```

### Error: Memory Limit
```bash
# Increase Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=1024"
```

### Error: Permission Denied
```bash
# Fix file permissions
chmod -R 755 .
chmod -R 777 data/ temp_downloads/
```

## 📊 Configuration Files

### PM2 Ecosystem File
```javascript
module.exports = {
  apps: [{
    name: 'video-scraper',
    script: 'src/server.js',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: process.env.PORT || 3002
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    max_memory_restart: '1G',
    restart_delay: 4000,
    autorestart: true
  }]
};
```

## 🔒 Security Best Practices

1. **Environment Variables**: Jangan commit `.env` ke git
2. **File Permissions**: Batasi akses ke file sensitif
3. **Rate Limiting**: Implement pada API endpoints
4. **HTTPS**: Selalu gunakan SSL certificate
5. **Backup**: Backup database secara berkala
6. **Updates**: Update dependencies secara berkala

## 📞 Support

Jika mengalami masalah deployment, periksa:
1. Logs aplikasi di `logs/` folder
2. PM2 status: `pm2 status`
3. File permissions
4. Environment variables
5. Database connection

---

**🎉 Aplikasi Video Scraper & Downloader siap digunakan di production!**
