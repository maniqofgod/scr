# Video Scraper Application - Management Scripts

## 📋 Deskripsi
Aplikasi Video Scraper dengan sistem manajemen lengkap menggunakan PM2 untuk background process.

## 🚀 Quick Start

### 1. Jalankan Aplikasi
```bash
# Klik 2x file start.bat atau jalankan di command prompt
start.bat
```

### 2. Akses Aplikasi
- **Frontend**: http://localhost:3066
- **Backend**: http://localhost:3055

### 3. Periksa Status
```bash
# Klik 2x file status.bat
status.bat
```

### 4. Lihat Logs
```bash
# Klik 2x file logs.bat
logs.bat
```

### 5. Hentikan Aplikasi
```bash
# Klik 2x file stop.bat
stop.bat
```

## 📁 File Management

### File yang Dibuat:
- `start.bat` - Menjalankan aplikasi (backend + frontend)
- `stop.bat` - Menghentikan aplikasi
- `status.bat` - Melihat status aplikasi
- `logs.bat` - Melihat log aplikasi

### Direktori Logs:
- `backend/logs/` - Log backend (error, output, combined)
- `frontend/logs/` - Log frontend (error, output, combined)

## 🔧 Fitur

### ✅ Background Process
- Aplikasi berjalan terus meskipun terminal ditutup
- Auto-restart jika terjadi crash
- Memory limit dan monitoring

### ✅ Port Configuration
- Backend: Port 3055
- Frontend: Port 3066 (dengan proxy ke backend)

### ✅ Health Check
- Status check otomatis untuk backend dan frontend
- PM2 process monitoring
- System information display

### ✅ Log Management
- Real-time log viewing
- Error log files
- Log rotation otomatis

## 📊 Status Indicators

### PM2 Status:
```
online     - Aplikasi berjalan normal
stopped    - Aplikasi dihentikan
errored    - Ada error dalam aplikasi
restarting - Sedang restart otomatis
```

### Health Check:
```
✅ RUNNING  - Service merespons dengan baik
❌ NOT RESPONDING - Service tidak merespons
```

## 🛠️ Troubleshooting

### Jika Aplikasi Tidak Start:
1. Pastikan PM2 terinstall: `npm install -g pm2`
2. Check port konflik: `netstat -ano | findstr :3055`
3. Restart dengan: `start.bat`

### Jika Port Sudah Digunakan:
1. Ubah port di `backend/ecosystem.config.js`
2. Update proxy di `frontend/vite.config.js`
3. Restart aplikasi

### Jika Logs Tidak Muncul:
1. Check direktori logs ada: `backend/logs/` dan `frontend/logs/`
2. Restart PM2: `pm2 restart all`

## 📝 Catatan Penting

- **Jangan tutup terminal** saat menggunakan logs.bat dengan real-time view
- **Gunakan Ctrl+C** untuk keluar dari real-time logs
- **Aplikasi akan auto-restart** jika crash
- **Logs tersimpan** meskipun aplikasi dihentikan

## 🎯 Usage Flow

1. **Start**: `start.bat` → Aplikasi berjalan di background
2. **Monitor**: `status.bat` → Check kesehatan aplikasi
3. **Debug**: `logs.bat` → Lihat logs jika ada masalah
4. **Stop**: `stop.bat` → Hentikan semua service

---
**Happy Scraping! 🎬**