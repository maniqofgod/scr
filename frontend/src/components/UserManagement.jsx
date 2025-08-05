import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import api from '../api/axiosConfig';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';

const UserFormModal = ({ user, onClose, onSave, error }) => {
    const [formData, setFormData] = useState(user || { username: '', password: '', role: 'user' });
    const isEditing = !!user;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };

    const modalContent = (
        <div style={modalOverlayStyle}>
            <div style={modalContentStyle} className="card">
                <h2 style={{color: '#fff'}}>{isEditing ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}</h2>
                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1rem' }}>
                        <label>Username</label>
                        <input type="text" name="username" value={formData.username} onChange={handleChange} style={inputStyle} required disabled={isEditing} />
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label>Password</label>
                        <input type="password" name="password" placeholder={isEditing ? 'Kosongkan jika tidak ingin mengubah' : ''} onChange={handleChange} style={inputStyle} required={!isEditing} />
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label>Role</label>
                        <select name="role" value={formData.role} onChange={handleChange} style={inputStyle}>
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    {error && <p style={errorStyle}>{error}</p>}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '1rem' }}>
                        <button type="button" onClick={onClose} style={buttonSecondaryStyle}>Batal</button>
                        <button type="submit" style={buttonPrimaryStyle}>Simpan</button>
                    </div>
                </form>
            </div>
        </div>
    );

    return ReactDOM.createPortal(modalContent, document.getElementById('modal-root'));
};

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/users');
            setUsers(response.data);
            setError('');
        } catch (err) {
            setError('Gagal memuat pengguna.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleOpenModal = (user = null) => {
        setEditingUser(user);
        setIsModalOpen(true);
        setError('');
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
    };

    const handleSaveUser = async (userData) => {
        setError('');
        try {
            if (editingUser) {
                // Edit user
                const { id, ...updateData } = userData;
                if (!updateData.password) {
                    delete updateData.password; // Jangan kirim password jika kosong
                }
                await api.put(`/admin/users/${id}`, updateData);
            } else {
                // Create user
                await api.post('/admin/users', userData);
            }
            fetchUsers();
            handleCloseModal();
        } catch (err) {
            setError(err.response?.data?.message || `Gagal ${editingUser ? 'memperbarui' : 'membuat'} pengguna.`);
        }
    };

    const handleDelete = async (userId) => {
        if (window.confirm('Apakah Anda yakin ingin menghapus pengguna ini?')) {
            try {
                await api.delete(`/admin/users/${userId}`);
                fetchUsers();
            } catch (err) {
                setError('Gagal menghapus pengguna.');
            }
        }
    };

    return (
        <div className="card">
            <div style={headerStyle}>
                <h3 style={cardTitleStyle}>Manajemen Pengguna</h3>
                <button onClick={() => handleOpenModal()} style={buttonPrimaryStyle}>
                    <FaPlus style={{ marginRight: '8px' }} />
                    Tambah User Baru
                </button>
            </div>

            {loading && <p>Memuat...</p>}
            {error && !isModalOpen && <p style={errorStyle}>{error}</p>}

            <div style={tableWrapperStyle}>
                <table style={tableStyle}>
                    <thead>
                        <tr>
                            <th style={thStyle}>Username</th>
                            <th style={thStyle}>Role</th>
                            <th style={thStyle}>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(user => (
                            <tr key={user.id}>
                                <td style={tdStyle}>{user.username}</td>
                                <td style={tdStyle}>{user.role}</td>
                                <td style={tdStyle}>
                                    <button onClick={() => handleOpenModal(user)} style={editButtonStyle}><FaEdit /> Edit</button>
                                    <button onClick={() => handleDelete(user.id)} style={deleteButtonStyle}><FaTrash /> Hapus</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {isModalOpen && <UserFormModal user={editingUser} onClose={handleCloseModal} onSave={handleSaveUser} error={error} />}
        </div>
    );
};

// Styles
const modalOverlayStyle = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' };
const modalContentStyle = { width: '90%', maxWidth: '500px', padding: '2rem', borderRadius: '8px' };
const cardTitleStyle = { margin: 0, fontSize: '18px', fontWeight: 600, color: '#fff' };
const headerStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' };
const inputStyle = { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(0, 0, 0, 0.2)', color: '#fff', fontSize: '14px' };
const tableWrapperStyle = { overflowX: 'auto', marginTop: '16px', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '8px' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const thStyle = { padding: '12px', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.05)', fontWeight: 600 };
const tdStyle = { padding: '12px', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.1)', verticalAlign: 'middle' };
const errorStyle = { color: '#ff8c8c', fontWeight: 500, marginTop: '10px' };

const buttonBase = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '8px 16px', border: '1px solid transparent', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 500, gap: '8px', transition: 'background-color 0.3s' };
const buttonPrimaryStyle = { ...buttonBase, backgroundColor: '#646cff', color: '#fff' };
const buttonSecondaryStyle = { ...buttonBase, backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#fff', border: '1px solid rgba(255, 255, 255, 0.2)' };
const editButtonStyle = { ...buttonBase, backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#fff', border: '1px solid rgba(255, 255, 255, 0.2)', marginRight: '8px' };
const deleteButtonStyle = { ...buttonBase, backgroundColor: 'rgba(255, 77, 79, 0.2)', color: '#ff4d4f', border: '1px solid rgba(255, 77, 79, 0.5)' };

export default UserManagement;