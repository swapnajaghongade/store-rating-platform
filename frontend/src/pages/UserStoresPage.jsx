import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Search, Star } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';
import { SortableTable } from '../components/SortableTable.jsx';
import { StarDisplay, StarPicker } from '../components/StarRating.jsx';

export function UserStoresPage() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [nameQuery, setNameQuery] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const [ratingModalStore, setRatingModalStore] = useState(null);
  const [selectedRating, setSelectedRating] = useState(0);
  const [ratingError, setRatingError] = useState('');
  const [savingRating, setSavingRating] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/stores', {
        params: {
          name: nameQuery,
          address: addressQuery,
          sortBy,
          sortOrder,
        },
      });
      setStores(data.stores || []);
    } catch (err) {
      setError(err.message || 'Failed to load stores.');
    } finally {
      setLoading(false);
    }
  }, [nameQuery, addressQuery, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStores();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchStores]);

  const openRatingModal = (store) => {
    setRatingModalStore(store);
    setSelectedRating(store.userRating || 0);
    setRatingError('');
  };

  const handleSaveRating = async (e) => {
    e.preventDefault();
    if (!selectedRating || selectedRating < 1 || selectedRating > 5) {
      setRatingError('Please choose a rating between 1 and 5 stars.');
      return;
    }

    setSavingRating(true);
    setRatingError('');
    try {
      const res = await apiRequest(`/stores/${ratingModalStore.id}/rating`, {
        method: 'PUT',
        body: { rating: selectedRating },
      });
      setStores((prev) =>
        prev.map((item) =>
          item.id === res.store.id ? { ...item, ...res.store } : item
        )
      );
      setRatingModalStore(null);
    } catch (err) {
      setRatingError(err.message || 'Failed to save rating.');
    } finally {
      setSavingRating(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span>,
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
    },
    {
      key: 'overallRating',
      label: 'Overall Rating',
      sortable: true,
      render: (row) => (
        <StarDisplay rating={row.overallRating} count={row.ratingCount} />
      ),
    },
    {
      key: 'userRating',
      label: 'Your Submitted Rating',
      sortable: true,
      render: (row) =>
        row.userRating ? (
          <StarDisplay rating={row.userRating} />
        ) : (
          <span className="badge badge-neutral">Not rated</span>
        ),
    },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className={`btn btn-sm ${
            row.userRating ? 'btn-secondary' : 'btn-primary'
          }`}
          onClick={() => openRatingModal(row)}
        >
          <Star size={14} />
          {row.userRating ? 'Modify Rating' : 'Submit Rating'}
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Registered Stores</h1>
          <p className="page-subtitle">
            Search stores by name or address and submit or update your 1–5 star ratings.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label" htmlFor="store-search-name">
              Search by Store Name
            </label>
            <input
              id="store-search-name"
              type="search"
              className="input"
              placeholder="e.g. Aurora Coffee"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label" htmlFor="store-search-address">
              Search by Address
            </label>
            <input
              id="store-search-address"
              type="search"
              className="input"
              placeholder="e.g. Portland, Austin"
              value={addressQuery}
              onChange={(e) => setAddressQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setNameQuery('');
                setAddressQuery('');
              }}
              disabled={!nameQuery && !addressQuery}
            >
              <Search size={15} />
              Clear Search
            </button>
          </div>
        </div>

        <SortableTable
          columns={columns}
          rows={stores}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={(key, order) => {
            setSortBy(key);
            setSortOrder(order);
          }}
          loading={loading}
          emptyMessage="No stores match your search criteria."
        />
      </div>

      <Modal
        open={Boolean(ratingModalStore)}
        title={
          ratingModalStore?.userRating
            ? 'Modify Your Store Rating'
            : 'Submit Store Rating'
        }
        onClose={() => setRatingModalStore(null)}
      >
        {ratingModalStore && (
          <form onSubmit={handleSaveRating} className="form-stack">
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                {ratingModalStore.name}
              </div>
              <div style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: 2 }}>
                {ratingModalStore.address}
              </div>
            </div>

            {ratingError && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={17} />
                <span>{ratingError}</span>
              </div>
            )}

            <div className="form-field">
              <span className="field-label">Select your rating (1 to 5)</span>
              <StarPicker value={selectedRating} onChange={setSelectedRating} />
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRatingModalStore(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingRating}
              >
                {savingRating
                  ? 'Saving...'
                  : ratingModalStore.userRating
                    ? 'Update Rating'
                    : 'Submit Rating'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
