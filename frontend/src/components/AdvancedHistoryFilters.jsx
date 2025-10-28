import React, { useState } from 'react';
import './AdvancedHistoryFilters.css';

const AdvancedHistoryFilters = ({ filters, onFiltersChange, onSearch }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState(filters.search || '');

  const handleFilterChange = (key, value) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onFiltersChange({ ...filters, search: searchTerm });
    onSearch();
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    onFiltersChange({
      platform: 'all',
      startDate: '',
      endDate: '',
      search: '',
      sortBy: 'createdAt',
      order: 'desc'
    });
    onSearch();
  };

  const hasActiveFilters = filters.platform !== 'all' ||
                          filters.startDate ||
                          filters.endDate ||
                          filters.search;

  return (
    <div className="advanced-filters">
      <div className="filters-header">
        <button
          className="toggle-filters-btn"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          🔍 Filter & Pencarian {isExpanded ? '▲' : '▼'}
        </button>

        {hasActiveFilters && (
          <button
            className="clear-filters-btn"
            onClick={clearAllFilters}
          >
            🗑️ Hapus Filter
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="filters-content">
          {/* Search */}
          <div className="filter-section">
            <h4>Pencarian</h4>
            <form onSubmit={handleSearchSubmit} className="search-form">
              <input
                type="text"
                placeholder="Cari judul, author, atau URL..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <button type="submit" className="search-btn">
                🔍
              </button>
            </form>
          </div>

          {/* Platform Filter */}
          <div className="filter-section">
            <h4>Platform</h4>
            <select
              value={filters.platform || 'all'}
              onChange={(e) => handleFilterChange('platform', e.target.value)}
              className="platform-select"
            >
              <option value="all">Semua Platform</option>
              <option value="youtube">YouTube</option>
              <option value="douyin">Douyin</option>
              <option value="tiktok">TikTok</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="twitter">Twitter</option>
            </select>
          </div>

          {/* Date Range Filter */}
          <div className="filter-section">
            <h4>Rentang Tanggal</h4>
            <div className="date-range">
              <div className="date-input-group">
                <label>Dari:</label>
                <input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="date-input"
                />
              </div>
              <div className="date-input-group">
                <label>Sampai:</label>
                <input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="date-input"
                />
              </div>
            </div>
          </div>

          {/* Sort Options */}
          <div className="filter-section">
            <h4>Pengurutan</h4>
            <div className="sort-options">
              <select
                value={filters.sortBy || 'createdAt'}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                className="sort-select"
              >
                <option value="createdAt">Tanggal Dibuat</option>
                <option value="title">Judul</option>
                <option value="platform">Platform</option>
                <option value="author">Author</option>
              </select>

              <select
                value={filters.order || 'desc'}
                onChange={(e) => handleFilterChange('order', e.target.value)}
                className="order-select"
              >
                <option value="desc">Terbaru → Terlama</option>
                <option value="asc">Terlama → Terbaru</option>
              </select>
            </div>
          </div>

          {/* Quick Date Filters */}
          <div className="filter-section">
            <h4>Filter Cepat</h4>
            <div className="quick-filters">
              <button
                className="quick-filter-btn"
                onClick={() => {
                  const today = new Date().toISOString().split('T')[0];
                  handleFilterChange('startDate', today);
                  handleFilterChange('endDate', today);
                }}
              >
                Hari Ini
              </button>

              <button
                className="quick-filter-btn"
                onClick={() => {
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  handleFilterChange('startDate', weekAgo.toISOString().split('T')[0]);
                  handleFilterChange('endDate', new Date().toISOString().split('T')[0]);
                }}
              >
                7 Hari Terakhir
              </button>

              <button
                className="quick-filter-btn"
                onClick={() => {
                  const monthAgo = new Date();
                  monthAgo.setDate(monthAgo.getDate() - 30);
                  handleFilterChange('startDate', monthAgo.toISOString().split('T')[0]);
                  handleFilterChange('endDate', new Date().toISOString().split('T')[0]);
                }}
              >
                30 Hari Terakhir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdvancedHistoryFilters;