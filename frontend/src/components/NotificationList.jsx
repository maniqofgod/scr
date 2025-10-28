import React, { useState, useEffect } from 'react';
import axios from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext'; // Mengubah impor
import './NotificationList.css';

const NotificationList = () => {
    const { user } = useAuth(); // Menggunakan useAuth hook
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (user) {
            fetchNotifications();
        }
    }, [user]);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const response = await axios.get('/notifications');
            setNotifications(response.data);
            setError(null);
        } catch (err) {
            console.error('Error fetching notifications:', err);
            setError('Gagal memuat notifikasi.');
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (id) => {
        try {
            await axios.put(`/notifications/${id}/read`);
            setNotifications(prev =>
                prev.map(notif => (notif.id === id ? { ...notif, isRead: true } : notif))
            );
        } catch (err) {
            console.error('Error marking notification as read:', err);
            setError('Gagal menandai notifikasi sebagai sudah dibaca.');
        }
    };

    const unreadCount = notifications.filter(notif => !notif.isRead).length;

    if (!user) {
        return null; // Atau tampilkan pesan login
    }

    return (
        <div className="notification-list-container">
            <div className="notification-header">
                <h3>Notifikasi Anda</h3>
                {unreadCount > 0 && (
                    <span className="unread-badge">{unreadCount}</span>
                )}
            </div>
            {loading && <p>Memuat notifikasi...</p>}
            {error && <p className="error-message">{error}</p>}
            {!loading && notifications.length === 0 && (
                <p>Tidak ada notifikasi.</p>
            )}
            <ul className="notification-items">
                {notifications.map(notif => (
                    <li key={notif.id} className={`notification-item ${notif.isRead ? 'read' : 'unread'}`}>
                        <p>{notif.message}</p>
                        <small>{new Date(notif.createdAt).toLocaleString()}</small>
                        {!notif.isRead && (
                            <button onClick={() => markAsRead(notif.id)}>Tandai Sudah Dibaca</button>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default NotificationList;