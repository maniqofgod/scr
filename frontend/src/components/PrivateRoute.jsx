import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ children, roles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    // Tampilkan loading spinner atau null saat status otentikasi sedang diperiksa
    return <div>Memuat...</div>;
  }

  if (!isAuthenticated) {
    // Pengguna tidak login, arahkan ke halaman login
    // Simpan lokasi saat ini agar bisa kembali setelah login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Jika user sudah login dan mengakses halaman login, biarkan mereka tetap di halaman login
  // agar bisa login ulang dengan akun lain
  if (isAuthenticated && location.pathname === '/login') {
    return children;
  }

  if (roles && !roles.includes(user.role)) {
    // Pengguna tidak memiliki peran yang diizinkan, arahkan ke halaman utama atau halaman "unauthorized"
    return <Navigate to="/" replace />;
  }

  // Pengguna terotentikasi dan memiliki peran yang benar (jika diperlukan)
  return children;
};

export default PrivateRoute;