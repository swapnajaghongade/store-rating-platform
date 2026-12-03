import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Star, Store, Users } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { SortableTable } from '../components/SortableTable.jsx';
import { StarDisplay } from '../components/StarRating.jsx';

export function OwnerDashboardPage() {
  const [dashboard, setDashboard] = useState({
    averageRating: null,
    totalRatings: 0,
    totalStores: 0,
    stores: [],
    ratings: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [filters, setFilters] = useState({ name: '', email: '', address: '' });
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/owner/dashboard', {
        params: {
          storeId: selectedStoreId,
          name: filters.name,
          email: filters.email,
          address: filters.address,
          sortBy,
          sortOrder,
        },
      });
      setDashboard(data);
    } catch (err) {
      setError(err.message || 'Failed to load store owner dashboard.');
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId, filters, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDashboard();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  const columns = [
    {
      key: 'userName',
      label: 'Customer Name',
      sortable: true,
      render: (row) => <span style={{ fontWeight: 600 }}>{row.userName}</span>,
    },
    {
      key: 'userEmail',
      label: 'Email',
      sortable: true,
    },
    {
      key: 'userAddress',
      label: 'Address',
      sortable: true,
    },
    {
      key: 'storeName',
      label: 'Store',
      sortable: true,
    },
    {
      key: 'rating',
      label: 'Submitted Rating',
      sortable: true,
      render: (row) => <StarDisplay rating={row.rating} />,
    },
    {
      key: 'updatedAt',
      label: 'Last Updated',
      sortable: true,
      render: (row) => new Date(row.updatedAt).toLocaleDateString(),
    },
  ];

  const hasFilters = Boolean(filters.name || filters.email || filters.address);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Store Owner Dashboard</h1>
          <p className="page-subtitle">
            Track your store&apos;s average rating and review the customers who rated your store.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Average Store Rating</div>
            <div className="stat-value">
              {dashboard.averageRating !== null
                ? `${Number(dashboard.averageRating).toFixed(2)} / 5`
                : 'N/A'}
            </div>
          </div>
          <div className="stat-icon amber">
            <Star size={22} fill="currentColor" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Users Who Rated</div>
            <div className="stat-value">{dashboard.totalRatings}</div>
          </div>
          <div className="stat-icon blue">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Assigned Stores</div>
            <div className="stat-value">{dashboard.totalStores}</div>
          </div>
          <div className="stat-icon green">
            <Store size={22} />
          </div>
        </div>
      </div>

      {dashboard.stores.length > 1 && (
        <div className="store-chips" aria-label="Filter by store">
          <button
            type="button"
            className={`store-chip ${selectedStoreId === '' ? 'active' : ''}`}
            onClick={() => setSelectedStoreId('')}
          >
            All Stores ({dashboard.stores.length})
          </button>
          {dashboard.stores.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`store-chip ${selectedStoreId === s.id ? 'active' : ''}`}
              onClick={() => setSelectedStoreId(s.id)}
            >
              <span>{s.name}</span>
              <span className="badge badge-neutral">
                {s.averageRating !== null ? `${s.averageRating} ★` : 'No ratings'}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label" htmlFor="owner-filter-name">
              Customer Name
            </label>
            <input
              id="owner-filter-name"
              type="search"
              className="input"
              placeholder="Filter by name"
              value={filters.name}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, name: e.target.value }))
              }
            />
          </div>

          <div className="filter-group">
            <label className="filter-label" htmlFor="owner-filter-email">
              Customer Email
            </label>
            <input
              id="owner-filter-email"
              type="search"
              className="input"
              placeholder="Filter by email"
              value={filters.email}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, email: e.target.value }))
              }
            />
          </div>

          <div className="filter-group">
            <label className="filter-label" htmlFor="owner-filter-address">
              Customer Address
            </label>
            <input
              id="owner-filter-address"
              type="search"
              className="input"
              placeholder="Filter by address"
              value={filters.address}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, address: e.target.value }))
              }
            />
          </div>

          <div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFilters({ name: '', email: '', address: '' })}
              disabled={!hasFilters}
            >
              Clear Filters
            </button>
          </div>
        </div>

        <SortableTable
          columns={columns}
          rows={dashboard.ratings}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={(key, order) => {
            setSortBy(key);
            setSortOrder(order);
          }}
          loading={loading}
          emptyMessage="No ratings have been submitted for your store yet."
        />
      </div>
    </div>
  );
}
