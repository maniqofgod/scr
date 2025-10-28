import React from 'react';

const TermsOfService = () => {
  return (
    <div style={containerStyle}>
      <div style={contentStyle}>
        <h1>Syarat dan Ketentuan Layanan</h1>
        <p style={lastUpdatedStyle}>Terakhir diperbarui: 30 September 2025</p>

        <section style={sectionStyle}>
          <h2>1. Penerimaan Syarat</h2>
          <p>
            Dengan mengakses dan menggunakan aplikasi Video Downloader ("Layanan"),
            Anda menyetujui untuk terikat oleh Syarat dan Ketentuan Layanan ini.
            Jika Anda tidak setuju dengan bagian manapun dari syarat ini,
            maka Anda tidak diperkenankan menggunakan layanan kami.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>2. Deskripsi Layanan</h2>
          <p>
            Video Downloader adalah aplikasi web yang memungkinkan pengguna untuk
            mengunduh video dari berbagai platform media sosial dan situs web
            untuk keperluan pribadi dan non-komersial.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>3. Penggunaan yang Diperbolehkan</h2>
          <p>Anda diperkenankan menggunakan layanan kami untuk:</p>
          <ul style={listStyle}>
            <li>Mengunduh video untuk penggunaan pribadi</li>
            <li>Menyimpan konten untuk akses offline</li>
            <li>Berbagi konten yang diunduh dengan teman dan keluarga</li>
            <li>Menggunakan konten untuk tujuan edukasi dan non-komersial</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>4. Penggunaan yang Dilarang</h2>
          <p>Anda dilarang menggunakan layanan kami untuk:</p>
          <ul style={listStyle}>
            <li><strong>Pelanggaran Hak Cipta:</strong> Mengunduh konten tanpa izin dari pemilik hak cipta</li>
            <li><strong>Konten Ilegal:</strong> Mengunduh konten yang melanggar hukum</li>
            <li><strong>Spam atau Abuse:</strong> Menggunakan layanan untuk mengganggu orang lain</li>
            <li><strong>Reverse Engineering:</strong> Mencoba membongkar atau memodifikasi aplikasi</li>
            <li><strong>Komersialisasi:</strong> Menggunakan konten yang diunduh untuk tujuan komersial tanpa izin</li>
            <li><strong>Malware:</strong> Mengunggah atau mendistribusikan konten berbahaya</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>5. Akun Pengguna</h2>
          <p>
            Untuk menggunakan fitur-fitur tertentu aplikasi, Anda perlu membuat akun.
            Anda bertanggung jawab atas:
          </p>
          <ul style={listStyle}>
            <li>Menjaga kerahasiaan kredensial akun Anda</li>
            <li>Semua aktivitas yang terjadi di bawah akun Anda</li>
            <li>Memberitahu kami jika terjadi penggunaan akun tanpa izin</li>
            <li>Menyediakan informasi yang akurat dan mutakhir</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>6. Konten Pengguna</h2>
          <p>
            Anda bertanggung jawab penuh atas konten yang Anda unduh dan bagikan melalui aplikasi kami.
            Kami berhak untuk menghapus konten yang melanggar syarat ini tanpa pemberitahuan sebelumnya.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>7. Batasan Tanggung Jawab</h2>
          <p>
            Layanan kami disediakan "sebagaimana adanya" tanpa jaminan apapun.
            Kami tidak bertanggung jawab atas:
          </p>
          <ul style={listStyle}>
            <li>Kerusakan perangkat atau kehilangan data akibat penggunaan aplikasi</li>
            <li>Gangguan layanan sementara atau permanen</li>
            <li>Konten yang diunduh melalui layanan kami</li>
            <li>Kerugian langsung, tidak langsung, atau konsekuensial</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>8. Kebijakan Privasi</h2>
          <p>
            Penggunaan layanan kami juga tunduk pada Kebijakan Privasi kami,
            yang merupakan bagian integral dari Syarat dan Ketentuan ini.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>9. Penghentian Layanan</h2>
          <p>
            Kami berhak untuk menghentikan atau menangguhkan akun Anda kapan saja
            jika terjadi pelanggaran terhadap syarat ini. Kami juga berhak untuk
            menghentikan layanan secara keseluruhan dengan pemberitahuan yang wajar.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>10. Perubahan Syarat</h2>
          <p>
            Kami berhak untuk mengubah Syarat dan Ketentuan ini kapan saja.
            Pengguna akan diberitahu tentang perubahan melalui email atau
            pemberitahuan di aplikasi. Penggunaan berkelanjutan setelah
            perubahan menandakan penerimaan Anda.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>11. Hukum yang Berlaku</h2>
          <p>
            Syarat dan Ketentuan ini diatur oleh hukum yang berlaku di
            negara pengguna. Setiap perselisihan akan diselesaikan melalui
            arbitrase atau pengadilan yang kompeten.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>12. Kontak</h2>
          <p>
            Jika Anda memiliki pertanyaan tentang Syarat dan Ketentuan ini,
            silakan hubungi kami:
          </p>
          <div style={contactStyle}>
            <p><strong>Email:</strong> legal@bots.1337.edu.pl</p>
            <p><strong>Alamat:</strong> -</p>
            <p><strong>Website:</strong> https://bots.1337.edu.pl</p>
          </div>
        </section>
      </div>
    </div>
  );
};

// Gaya CSS-in-JS (sama dengan PrivacyPolicy)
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

export default TermsOfService;