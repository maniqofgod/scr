import React from 'react';

const PrivacyPolicy = () => {
  return (
    <div style={containerStyle}>
      <div style={contentStyle}>
        <h1>Kebijakan Privasi</h1>
        <p style={lastUpdatedStyle}>Terakhir diperbarui: 30 September 2025</p>

        <section style={sectionStyle}>
          <h2>1. Informasi yang Kami Kumpulkan</h2>
          <p>
            Aplikasi Video Downloader menghormati privasi Anda dan berkomitmen untuk melindungi informasi pribadi Anda.
            Kami mengumpulkan informasi sebagai berikut:
          </p>
          <ul style={listStyle}>
            <li><strong>Informasi Akun:</strong> Username, email, dan password yang Anda buat saat registrasi</li>
            <li><strong>Data Penggunaan:</strong> Riwayat download video, preferensi aplikasi, dan statistik penggunaan</li>
            <li><strong>Informasi Teknis:</strong> Alamat IP, jenis browser, sistem operasi, dan data log aplikasi</li>
            <li><strong>Data Facebook:</strong> Jika Anda login dengan Facebook, kami menerima informasi profil publik sesuai izin yang diberikan</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>2. Cara Kami Menggunakan Informasi</h2>
          <p>Informasi yang dikumpulkan digunakan untuk:</p>
          <ul style={listStyle}>
            <li>Menyediakan layanan download video yang aman dan efisien</li>
            <li>Meningkatkan fungsionalitas dan pengalaman pengguna aplikasi</li>
            <li>Menyediakan dukungan teknis dan pemecahan masalah</li>
            <li>Menganalisis penggunaan aplikasi untuk pengembangan fitur</li>
            <li>Mencegah penyalahgunaan dan aktivitas yang melanggar ketentuan</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>3. Berbagi Informasi</h2>
          <p>
            Kami tidak menjual, menyewakan, atau membagikan informasi pribadi Anda kepada pihak ketiga,
            kecuali dalam kondisi berikut:
          </p>
          <ul style={listStyle}>
            <li>Dengan persetujuan eksplisit dari Anda</li>
            <li>Untuk mematuhi hukum yang berlaku atau perintah pengadilan</li>
            <li>Untuk melindungi hak, properti, atau keselamatan pengguna lain</li>
            <li>Dalam proses merger, akuisisi, atau penjualan aset perusahaan</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>4. Keamanan Data</h2>
          <p>
            Kami mengimplementasikan langkah-langkah keamanan teknis, administratif, dan fisik yang
            sesuai untuk melindungi informasi pribadi Anda dari akses, penggunaan, atau pengungkapan
            yang tidak sah. Namun, tidak ada sistem yang sepenuhnya aman, dan kami tidak dapat
            menjamin keamanan absolut.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>5. Penyimpanan Data</h2>
          <p>
            Kami menyimpan informasi pribadi Anda hanya selama diperlukan untuk tujuan yang
            dinyatakan dalam kebijakan ini atau sesuai dengan persyaratan hukum. Data yang tidak
            lagi diperlukan akan dihapus secara aman.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>6. Hak Anda</h2>
          <p>Anda memiliki hak berikut terkait data pribadi Anda:</p>
          <ul style={listStyle}>
            <li><strong>Akses:</strong> Meminta salinan informasi pribadi yang kami simpan</li>
            <li><strong>Koreksi:</strong> Meminta koreksi informasi yang tidak akurat</li>
            <li><strong>Penghapusan:</strong> Meminta penghapusan data pribadi Anda</li>
            <li><strong>Pembatasan:</strong> Membatasi pemrosesan data dalam kondisi tertentu</li>
            <li><strong>Portabilitas:</strong> Menerima data dalam format yang dapat dibaca mesin</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>7. Cookies dan Teknologi Serupa</h2>
          <p>
            Aplikasi kami menggunakan cookies dan teknologi serupa untuk meningkatkan pengalaman
            pengguna, menganalisis penggunaan, dan menyediakan konten yang dipersonalisasi.
            Anda dapat mengelola preferensi cookie melalui pengaturan browser Anda.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>8. Perubahan Kebijakan</h2>
          <p>
            Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Kami akan memberitahu
            Anda tentang perubahan material melalui email atau pemberitahuan di aplikasi.
            Penggunaan aplikasi setelah perubahan menandakan penerimaan Anda terhadap kebijakan yang diperbarui.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>9. Kontak Kami</h2>
          <p>
            Jika Anda memiliki pertanyaan tentang Kebijakan Privasi ini atau praktik privasi kami,
            silakan hubungi kami melalui:
          </p>
          <div style={contactStyle}>
            <p><strong>Email:</strong> privacy@bots.1337.edu.pl</p>
            <p><strong>Alamat:</strong> -</p>
            <p><strong>Website:</strong> https://bots.1337.edu.pl</p>
          </div>
        </section>
      </div>
    </div>
  );
};

// Gaya CSS-in-JS
const containerStyle = {
  minHeight: '100vh',
  backgroundColor: '#1a1a1a',
  color: '#ffffff',
  padding: '2rem',
};

const contentStyle = {
  maxWidth: '800px',
  margin: '0 auto',
  padding: '2rem',
  backgroundColor: '#2c2c2c',
  borderRadius: '8px',
  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
};

const lastUpdatedStyle = {
  color: '#888',
  fontSize: '0.9rem',
  marginBottom: '2rem',
};

const sectionStyle = {
  marginBottom: '2rem',
  lineHeight: '1.6',
};

const listStyle = {
  marginLeft: '1.5rem',
  marginTop: '0.5rem',
};

const contactStyle = {
  backgroundColor: '#3c3c3c',
  padding: '1rem',
  borderRadius: '4px',
  marginTop: '1rem',
};

export default PrivacyPolicy;