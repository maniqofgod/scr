import React, { useState } from 'react';

const DataDeletion = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    try {
      // Kirim permintaan penghapusan data ke backend
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'https://bots.1337.edu.pl'}/api/auth/delete-account`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage('✅ Permintaan penghapusan data telah dikirim. Anda akan menerima konfirmasi melalui email dalam 24-48 jam.');
        setEmail('');
      } else {
        setMessage(`❌ Error: ${result.message}`);
      }
    } catch (error) {
      setMessage('❌ Terjadi kesalahan. Silakan coba lagi atau hubungi support.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={containerStyle}>
      <div style={contentStyle}>
        <h1>Penghapusan Data Pengguna</h1>
        <p style={lastUpdatedStyle}>Terakhir diperbarui: 30 September 2025</p>

        <section style={sectionStyle}>
          <h2>1. Hak Anda untuk Menghapus Data</h2>
          <p>
            Sesuai dengan regulasi privasi yang berlaku (termasuk GDPR dan CCPA),
            Anda berhak untuk meminta penghapusan data pribadi Anda dari sistem kami.
            Kami berkomitmen untuk memproses permintaan penghapusan dalam waktu 30 hari.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2>2. Data yang Akan Dihapus</h2>
          <p>Ketika Anda meminta penghapusan data, kami akan menghapus:</p>
          <ul style={listStyle}>
            <li>Informasi akun (username, email, password)</li>
            <li>Riwayat download dan aktivitas penggunaan</li>
            <li>Data profil dan preferensi pengguna</li>
            <li>Token autentikasi Facebook (jika ada)</li>
            <li>Data analitik dan log penggunaan</li>
            <li>Informasi teknis terkait akun Anda</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>3. Data yang Tidak Dapat Dihapus</h2>
          <p>Beberapa data mungkin tetap disimpan untuk tujuan hukum:</p>
          <ul style={listStyle}>
            <li>Data agregat anonim untuk analisis (tidak dapat dikaitkan dengan individu)</li>
            <li>Informasi yang diperlukan untuk pemenuhan kewajiban hukum</li>
            <li>Data yang diperlukan untuk penyelesaian sengketa</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2>4. Proses Penghapusan</h2>
          <ol style={listStyle}>
            <li>Kirim permintaan penghapusan melalui form di bawah ini</li>
            <li>Kami akan memverifikasi identitas Anda melalui email</li>
            <li>Anda akan menerima konfirmasi penghapusan melalui email</li>
            <li>Data akan dihapus dalam waktu maksimal 30 hari</li>
            <li>Anda akan menerima notifikasi ketika proses selesai</li>
          </ol>
        </section>

        <section style={sectionStyle}>
          <h2>5. Formulir Permintaan Penghapusan</h2>
          <p>
            Masukkan alamat email yang terdaftar di akun Anda untuk memulai proses penghapusan data.
          </p>

          <form onSubmit={handleSubmit} style={formStyle}>
            <div style={inputGroupStyle}>
              <label htmlFor="email">Email yang terdaftar:</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={inputStyle}
                placeholder="nama@email.com"
              />
            </div>

            <button type="submit" style={buttonStyle} disabled={isLoading}>
              {isLoading ? 'Mengirim Permintaan...' : 'Kirim Permintaan Penghapusan'}
            </button>
          </form>

          {message && (
            <div style={message.includes('✅') ? successMessageStyle : errorMessageStyle}>
              {message}
            </div>
          )}
        </section>

        <section style={sectionStyle}>
          <h2>6. Kontak Alternatif</h2>
          <p>
            Jika Anda mengalami kesulitan menggunakan form di atas,
            Anda dapat menghubungi kami langsung:
          </p>
          <div style={contactStyle}>
            <p><strong>Email:</strong> deletion@bots.1337.edu.pl</p>
            <p><strong>Subjek:</strong> Permintaan Penghapusan Data - [Email Anda]</p>
            <p><strong>Website:</strong> https://bots.1337.edu.pl</p>
          </div>
        </section>

        <section style={sectionStyle}>
          <h2>7. Waktu Pemrosesan</h2>
          <p>
            Kami akan memproses permintaan penghapusan Anda dalam:
          </p>
          <ul style={listStyle}>
            <li><strong>Konfirmasi:</strong> Dalam 24-48 jam setelah permintaan</li>
            <li><strong>Verifikasi:</strong> Dalam 7 hari setelah konfirmasi</li>
            <li><strong>Penghapusan:</strong> Dalam 30 hari setelah verifikasi</li>
            <li><strong>Total maksimal:</strong> 30 hari sesuai regulasi</li>
          </ul>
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

const formStyle = {
  backgroundColor: '#3c3c3c',
  padding: '1.5rem',
  borderRadius: '8px',
  marginTop: '1rem',
};

const inputGroupStyle = {
  marginBottom: '1rem',
};

const inputStyle = {
  width: '100%',
  padding: '0.8rem',
  borderRadius: '4px',
  border: '1px solid #555',
  backgroundColor: '#2a2a2a',
  color: '#fff',
  fontSize: '1rem',
  marginTop: '0.5rem',
};

const buttonStyle = {
  padding: '0.8rem 1.5rem',
  border: 'none',
  borderRadius: '4px',
  backgroundColor: '#dc3545',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '1rem',
};

const successMessageStyle = {
  marginTop: '1rem',
  padding: '1rem',
  backgroundColor: '#d4edda',
  color: '#155724',
  borderRadius: '4px',
  border: '1px solid #c3e6cb',
};

const errorMessageStyle = {
  marginTop: '1rem',
  padding: '1rem',
  backgroundColor: '#f8d7da',
  color: '#721c24',
  borderRadius: '4px',
  border: '1px solid #f5c6cb',
};

const contactStyle = {
  backgroundColor: '#3c3c3c',
  padding: '1rem',
  borderRadius: '4px',
  marginTop: '1rem',
};

export default DataDeletion;