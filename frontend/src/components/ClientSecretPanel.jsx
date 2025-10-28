import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';

const ClientSecretPanel = () => {
  const [clientSecrets, setClientSecrets] = useState([]);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    clientId: '',
    clientSecret: '',
    platform: 'youtube',
    redirectUri: 'http://localhost:3066/api/youtube/oauth/callback',
    isActive: true
  });

  useEffect(() => {
    console.log('ClientSecretPanel mounted');
    fetchClientSecrets();
  }, []);

  const fetchClientSecrets = async () => {
    try {
      console.log('Fetching client secrets...');
      const response = await api.get('/admin/client-secrets');
      console.log('Client secrets response:', response.data);
      setClientSecrets(response.data);
    } catch (error) {
      console.error('Error fetching client secrets:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('Submitting form:', formData);
    try {
      if (editingId) {
        await api.put(`/admin/client-secrets/${editingId}`, formData);
      } else {
        await api.post('/admin/client-secrets', formData);
      }
      fetchClientSecrets();
      resetForm();
    } catch (error) {
      console.error('Error saving client secret:', error);
    }
  };

  const handleEdit = (clientSecret) => {
    console.log('Editing client secret:', clientSecret);
    setFormData(clientSecret);
    setEditingId(clientSecret.id);
    setIsAddingNew(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this client secret?')) {
      try {
        await api.delete(`/admin/client-secrets/${id}`);
        fetchClientSecrets();
      } catch (error) {
        console.error('Error deleting client secret:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      clientId: '',
      clientSecret: '',
      platform: 'youtube',
      redirectUri: 'http://localhost:3066/api/youtube/oauth/callback',
      isActive: true
    });
    setIsAddingNew(false);
    setEditingId(null);
  };

  const handleAddNewClick = () => {
    console.log('Add New Client Secret button clicked');
    console.log('Current isAddingNew:', isAddingNew);
    setIsAddingNew(!isAddingNew);
  };

  return (
    <div className="client-secret-panel" style={{ padding: '20px' }}>
      <h3>YouTube Client Secrets Management</h3>

      <button
        onClick={handleAddNewClick}
        className="btn btn-primary mb-3"
        style={{
          cursor: 'pointer',
          pointerEvents: 'auto',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '4px'
        }}
      >
        {isAddingNew ? 'Cancel' : 'Add New Client Secret'}
      </button>

      {isAddingNew && (
        <form onSubmit={handleSubmit} className="mb-4 p-3 border rounded">
          <div className="mb-3">
            <label className="form-label">Name</label>
            <input
              type="text"
              className="form-control"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Client ID</label>
            <input
              type="text"
              className="form-control"
              name="clientId"
              value={formData.clientId}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Client Secret</label>
            <input
              type="password"
              className="form-control"
              name="clientSecret"
              value={formData.clientSecret}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Platform</label>
            <select
              className="form-control"
              name="platform"
              value={formData.platform}
              onChange={handleInputChange}
            >
              <option value="youtube">YouTube</option>
            </select>
          </div>

          <div className="mb-3">
            <label className="form-label">Redirect URI</label>
            <input
              type="text"
              className="form-control"
              name="redirectUri"
              value={formData.redirectUri}
              onChange={handleInputChange}
              required
            />
            <small className="form-text text-muted">
              Auto-filled for YouTube OAuth callback (backend port 3066)
            </small>
          </div>

          <div className="mb-3 form-check">
            <input
              type="checkbox"
              className="form-check-input"
              name="isActive"
              checked={formData.isActive}
              onChange={handleInputChange}
            />
            <label className="form-check-label">Active</label>
          </div>

          <button type="submit" className="btn btn-success">
            {editingId ? 'Update' : 'Add'} Client Secret
          </button>
        </form>
      )}

      <div className="client-secrets-list">
        <h4>Existing Client Secrets</h4>
        {clientSecrets.length === 0 ? (
          <p>No client secrets configured yet.</p>
        ) : (
          <div className="list-group">
            {clientSecrets.map((secret) => (
              <div key={secret.id} className="list-group-item">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="mb-1">{secret.name}</h5>
                    <p className="mb-1">Client ID: {secret.clientId}</p>
                    <small className="text-muted">
                      Platform: {secret.platform} | Status: {secret.isActive ? 'Active' : 'Inactive'}
                    </small>
                  </div>
                  <div>
                    <button
                      onClick={() => handleEdit(secret)}
                      className="btn btn-sm btn-outline-primary me-2"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(secret.id)}
                      className="btn btn-sm btn-outline-danger"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientSecretPanel;