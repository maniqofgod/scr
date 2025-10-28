import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, logout, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const success = await login(username, password);
    if (success) {
      // Jika sudah login sebelumnya, setelah login ulang redirect ke dashboard
      if (isAuthenticated) {
        navigate('/', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } else {
      setError('Login gagal. Periksa kembali username dan password Anda.');
    }
  };

  // Always show login form, but show message if already authenticated
  const alreadyLoggedInMessage = isAuthenticated ? (
    <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: '#444', borderRadius: '4px' }}>
      <p style={{ color: '#fff', margin: 0 }}>
        Anda sudah login sebagai: <strong>{user.username}</strong> ({user.role}).
        Anda dapat login ulang untuk mengganti akun atau memperbarui sesi.
      </p>
    </div>
  ) : null;

  return (
    <div style={containerStyle}>
      <h2>Login</h2>
      {alreadyLoggedInMessage}
      <form onSubmit={handleSubmit} style={formStyle}>
        <div style={inputGroupStyle}>
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={inputStyle}
          />
        </div>
        <div style={inputGroupStyle}>
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={inputStyle}
          />
        </div>
        {error && <p style={errorStyle}>{error}</p>}
        <button type="submit" style={buttonStyle}>Login</button>
      </form>
    </div>
  );
};

// Gaya CSS-in-JS
const containerStyle = {
    maxWidth: '400px',
    margin: '2rem auto',
    padding: '2rem',
    backgroundColor: '#2c2c2c',
    borderRadius: '8px',
};

const formStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
};

const inputGroupStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    textAlign: 'left',
};

const inputStyle = {
    padding: '0.8rem',
    borderRadius: '4px',
    border: '1px solid #555',
    backgroundColor: '#333',
    color: '#fff',
};

const buttonStyle = {
    padding: '0.8rem',
    border: 'none',
    borderRadius: '8px',
    backgroundColor: '#646cff',
    color: '#fff',
    cursor: 'pointer',
    fontSize: '1rem',
};

const errorStyle = {
    color: '#ff6b6b',
};


export default LoginPage;