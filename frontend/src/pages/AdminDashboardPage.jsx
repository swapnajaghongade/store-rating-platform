import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Plus,
  Star,
  Store,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { FormField, PasswordChecklist } from '../components/FormField.jsx';
import { Modal } from '../components/Modal.jsx';
import { SortableTable } from '../components/SortableTable.jsx';
import { StarDisplay } from '../components/StarRating.jsx';
import {
  ROLES,
  ROLE_BADGE_CLASS,
  ROLE_LABELS,
  collectFieldErrors,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validators.js';

const INITIAL_FILTERS = { name: '', email: '', address: '', role: '' };

export function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStores: 0,
    totalRatings: 0,
  });
  const [activeTab, setActiveTab] = useState('stores');
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [storeSort, setStoreSort] = useState({ by: 'name', order: 'asc' });
  const [userSort, setUserSort] = useState({ by: 'name', order: 'asc' });

  const [stores, setStores] = useState([]);
  const [users, setUsers] = useState([]);
  const [storeOwners, setStoreOwners] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [pageError, setPageError] = useState('');

  // Modals
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const loadStatsAndOwners = useCallback(async () => {
    try {
      const [statsRes, ownersRes] = await Promise.all([
        apiRequest('/admin/dashboard'),
        apiRequest('/admin/store-owners'),
      ]);
      setStats(statsRes);
      setStoreOwners(ownersRes.owners || []);
    } catch (err) {
      setPageError(err.message || 'Failed to load dashboard metrics.');
    }
  }, []);

  const loadActiveListing = useCallback(async () => {
    setLoadingList(true);
    setPageError('');
    try {
      if (activeTab === 'stores') {
        const res = await apiRequest('/admin/stores', {
          params: {
            ...filters,
            sortBy: storeSort.by,
            sortOrder: storeSort.order,
          },
        });
        setStores(res.stores || []);
      } else {
        const res = await apiRequest('/admin/users', {
          params: {
            ...filters,
            sortBy: userSort.by,
            sortOrder: userSort.order,
          },
        });
        setUsers(res.users || []);
      }
    } catch (err) {
      setPageError(err.message || 'Failed to load records.');
    } finally {
      setLoadingList(false);
    }
  }, [activeTab, filters, storeSort, userSort]);

  useEffect(() => {
    loadStatsAndOwners();
  }, [loadStatsAndOwners]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadActiveListing();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadActiveListing]);

  const handleOpenUserDetails = async (userId) => {
    setLoadingDetails(true);
    setSelectedUser({ loading: true });
    try {
      const res = await apiRequest(`/admin/users/${userId}`);
      setSelectedUser(res.user);
    } catch (err) {
      setSelectedUser(null);
      setPageError(err.message || 'Could not load user details.');
    } finally {
      setLoadingDetails(false);
    }
  };

  const hasFilters = Boolean(
    filters.name || filters.email || filters.address || filters.role
  );

  const storeColumns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.name}</div>
          {row.ownerName && (
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              Owner: {row.ownerName}
            </div>
          )}
        </div>
      ),
    },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (row) => (
        <StarDisplay rating={row.rating} count={row.ratingCount} />
      ),
    },
  ];

  const userColumns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span>,
    },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => (
        <span className={ROLE_BADGE_CLASS[row.role]}>
          {ROLE_LABELS[row.role] || row.role}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Details',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleOpenUserDetails(row.id)}
        >
          <Eye size={14} />
          View Details
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">System Administrator Dashboard</h1>
          <p className="page-subtitle">
            Manage registered stores, platform users, and monitor overall rating activity.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAddUser(true)}
          >
            <UserPlus size={16} />
            Add User
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddStore(true)}
          >
            <Plus size={16} />
            Add Store
          </button>
        </div>
      </div>

      {pageError && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={17} />
          <span>{pageError}</span>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-icon blue">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Stores</div>
            <div className="stat-value">{stats.totalStores}</div>
          </div>
          <div className="stat-icon green">
            <Store size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Submitted Ratings</div>
            <div className="stat-value">{stats.totalRatings}</div>
          </div>
          <div className="stat-icon amber">
            <Star size={22} fill="currentColor" />
          </div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stores'}
          className={`tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
          onClick={() => setActiveTab('stores')}
        >
          <Store size={15} />
          Stores Directory
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={15} />
          Users Directory
        </button>
      </div>

      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label" htmlFor="admin-filter-name">
              Filter by Name
            </label>
            <input
              id="admin-filter-name"
              type="search"
              className="input"
              placeholder="Name..."
              value={filters.name}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, name: e.target.value }))
              }
            />
          </div>

          <div className="filter-group">
            <label className="filter-label" htmlFor="admin-filter-email">
              Filter by Email
            </label>
            <input
              id="admin-filter-email"
              type="search"
              className="input"
              placeholder="Email..."
              value={filters.email}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, email: e.target.value }))
              }
            />
          </div>

          <div className="filter-group">
            <label className="filter-label" htmlFor="admin-filter-address">
              Filter by Address
            </label>
            <input
              id="admin-filter-address"
              type="search"
              className="input"
              placeholder="Address..."
              value={filters.address}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, address: e.target.value }))
              }
            />
          </div>

          <div className="filter-group">
            <label className="filter-label" htmlFor="admin-filter-role">
              Filter by Role
            </label>
            <select
              id="admin-filter-role"
              className="select"
              value={filters.role}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, role: e.target.value }))
              }
            >
              <option value="">All Roles</option>
              <option value={ROLES.NORMAL_USER}>Normal User</option>
              <option value={ROLES.SYSTEM_ADMIN}>System Administrator</option>
              <option value={ROLES.STORE_OWNER}>Store Owner</option>
            </select>
          </div>

          <div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFilters(INITIAL_FILTERS)}
              disabled={!hasFilters}
            >
              Clear Filters
            </button>
          </div>
        </div>

        {activeTab === 'stores' ? (
          <SortableTable
            columns={storeColumns}
            rows={stores}
            sortBy={storeSort.by}
            sortOrder={storeSort.order}
            onSort={(by, order) => setStoreSort({ by, order })}
            loading={loadingList}
            emptyMessage="No stores match the applied filters."
          />
        ) : (
          <SortableTable
            columns={userColumns}
            rows={users}
            sortBy={userSort.by}
            sortOrder={userSort.order}
            onSort={(by, order) => setUserSort({ by, order })}
            loading={loadingList}
            emptyMessage="No users match the applied filters."
          />
        )}
      </div>

      <AddUserModal
        open={showAddUser}
        onClose={() => setShowAddUser(false)}
        onCreated={() => {
          loadStatsAndOwners();
          loadActiveListing();
        }}
      />

      <AddStoreModal
        open={showAddStore}
        storeOwners={storeOwners}
        onClose={() => setShowAddStore(false)}
        onCreated={() => {
          loadStatsAndOwners();
          loadActiveListing();
        }}
      />

      <Modal
        open={Boolean(selectedUser)}
        title="User Details"
        onClose={() => setSelectedUser(null)}
      >
        {loadingDetails || selectedUser?.loading ? (
          <div>Loading user details...</div>
        ) : (
          selectedUser && (
            <div className="detail-grid">
              <div>
                <div className="detail-item-label">Name</div>
                <div className="detail-item-value">{selectedUser.name}</div>
              </div>
              <div>
                <div className="detail-item-label">Email</div>
                <div className="detail-item-value">{selectedUser.email}</div>
              </div>
              <div>
                <div className="detail-item-label">Address</div>
                <div className="detail-item-value">{selectedUser.address}</div>
              </div>
              <div>
                <div className="detail-item-label">Role</div>
                <div className="detail-item-value">
                  <span className={ROLE_BADGE_CLASS[selectedUser.role]}>
                    {ROLE_LABELS[selectedUser.role] || selectedUser.role}
                  </span>
                </div>
              </div>

              {selectedUser.role === ROLES.STORE_OWNER && (
                <>
                  <div>
                    <div className="detail-item-label">Store Owner Rating</div>
                    <div className="detail-item-value">
                      <StarDisplay
                        rating={selectedUser.rating}
                        count={selectedUser.ratingCount}
                      />
                    </div>
                  </div>

                  {selectedUser.stores?.length > 0 && (
                    <div>
                      <div className="detail-item-label">Owned Stores</div>
                      <div
                        style={{
                          marginTop: 8,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        {selectedUser.stores.map((s) => (
                          <div
                            key={s.id}
                            style={{
                              padding: '10px 12px',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--radius-sm)',
                              background: 'var(--surface-muted)',
                            }}
                          >
                            <div style={{ fontWeight: 600 }}>{s.name}</div>
                            <div
                              style={{
                                fontSize: '0.82rem',
                                color: 'var(--ink-muted)',
                                marginBottom: 4,
                              }}
                            >
                              {s.address}
                            </div>
                            <StarDisplay rating={s.rating} count={s.ratingCount} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )
        )}
      </Modal>
    </div>
  );
}

function AddUserModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
    role: ROLES.NORMAL_USER,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetAndClose = () => {
    setForm({
      name: '',
      email: '',
      address: '',
      password: '',
      role: ROLES.NORMAL_USER,
    });
    setFieldErrors({});
    setServerError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = collectFieldErrors({
      name: validateName(form.name),
      email: validateEmail(form.email),
      address: validateAddress(form.address),
      password: validatePassword(form.password),
    });

    if (errors) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await apiRequest('/admin/users', {
        method: 'POST',
        body: {
          ...form,
          name: form.name.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
        },
      });
      onCreated();
      resetAndClose();
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      setServerError(err.message || 'Failed to add user.');
    } finally {
      setSubmitting(false);
    }
  };

  const nameLen = form.name.trim().length;
  const addrLen = form.address.trim().length;

  return (
    <Modal open={open} title="Add New User" onClose={resetAndClose}>
      <form onSubmit={handleSubmit} className="form-stack" noValidate>
        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} />
            <span>{serverError}</span>
          </div>
        )}

        <FormField
          id="add-user-role"
          label="Role"
          error={fieldErrors.role}
        >
          <select
            id="add-user-role"
            className="select"
            value={form.role}
            onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
          >
            <option value={ROLES.NORMAL_USER}>Normal User</option>
            <option value={ROLES.SYSTEM_ADMIN}>System Administrator</option>
            <option value={ROLES.STORE_OWNER}>Store Owner</option>
          </select>
        </FormField>

        <FormField
          id="add-user-name"
          label="Name"
          error={fieldErrors.name}
          counter={`${nameLen} / 20–60 chars`}
          counterState={
            nameLen === 0 ? '' : nameLen >= 20 && nameLen <= 60 ? 'valid' : 'invalid'
          }
        >
          <input
            id="add-user-name"
            type="text"
            className={`input ${fieldErrors.name ? 'has-error' : ''}`}
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            maxLength={60}
            placeholder="20 to 60 characters"
          />
        </FormField>

        <FormField id="add-user-email" label="Email" error={fieldErrors.email}>
          <input
            id="add-user-email"
            type="email"
            className={`input ${fieldErrors.email ? 'has-error' : ''}`}
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            placeholder="user@example.com"
          />
        </FormField>

        <FormField
          id="add-user-address"
          label="Address"
          error={fieldErrors.address}
          counter={`${addrLen} / 400 max`}
          counterState={addrLen > 400 ? 'invalid' : ''}
        >
          <textarea
            id="add-user-address"
            rows={2}
            className={`textarea ${fieldErrors.address ? 'has-error' : ''}`}
            value={form.address}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            maxLength={400}
            placeholder="Street address, city, state"
          />
        </FormField>

        <FormField
          id="add-user-password"
          label="Password"
          error={fieldErrors.password}
        >
          <input
            id="add-user-password"
            type="password"
            className={`input ${fieldErrors.password ? 'has-error' : ''}`}
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            placeholder="8–16 characters"
          />
          <PasswordChecklist password={form.password} />
        </FormField>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={resetAndClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Creating...' : 'Create User'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AddStoreModal({ open, storeOwners, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    ownerMode: 'existing',
    ownerId: '',
    ownerName: '',
    ownerEmail: '',
    ownerPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetAndClose = () => {
    setForm({
      name: '',
      email: '',
      address: '',
      ownerMode: 'existing',
      ownerId: '',
      ownerName: '',
      ownerEmail: '',
      ownerPassword: '',
    });
    setFieldErrors({});
    setServerError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const checks = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      address: validateAddress(form.address),
    };

    const createOwner = form.ownerMode === 'create';
    if (createOwner) {
      checks.ownerName = validateName(form.ownerName);
      checks.ownerEmail = validateEmail(form.ownerEmail);
      checks.ownerPassword = validatePassword(form.ownerPassword);
    }

    const errors = collectFieldErrors(checks);
    if (errors) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await apiRequest('/admin/stores', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          ownerId: form.ownerMode === 'existing' ? form.ownerId || null : null,
          createOwner,
          ...(createOwner
            ? {
                ownerName: form.ownerName.trim(),
                ownerEmail: form.ownerEmail.trim(),
                ownerPassword: form.ownerPassword,
              }
            : {}),
        },
      });
      onCreated();
      resetAndClose();
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      setServerError(err.message || 'Failed to add store.');
    } finally {
      setSubmitting(false);
    }
  };

  const nameLen = form.name.trim().length;
  const addrLen = form.address.trim().length;
  const ownerNameLen = form.ownerName.trim().length;

  return (
    <Modal open={open} title="Add New Store" onClose={resetAndClose}>
      <form onSubmit={handleSubmit} className="form-stack" noValidate>
        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} />
            <span>{serverError}</span>
          </div>
        )}

        <FormField
          id="add-store-name"
          label="Store Name"
          error={fieldErrors.name}
          counter={`${nameLen} / 20–60 chars`}
          counterState={
            nameLen === 0 ? '' : nameLen >= 20 && nameLen <= 60 ? 'valid' : 'invalid'
          }
        >
          <input
            id="add-store-name"
            type="text"
            className={`input ${fieldErrors.name ? 'has-error' : ''}`}
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            maxLength={60}
            placeholder="20 to 60 characters"
          />
        </FormField>

        <FormField
          id="add-store-email"
          label="Store Email"
          error={fieldErrors.email}
        >
          <input
            id="add-store-email"
            type="email"
            className={`input ${fieldErrors.email ? 'has-error' : ''}`}
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            placeholder="contact@store.com"
          />
        </FormField>

        <FormField
          id="add-store-address"
          label="Store Address"
          error={fieldErrors.address}
          counter={`${addrLen} / 400 max`}
          counterState={addrLen > 400 ? 'invalid' : ''}
        >
          <textarea
            id="add-store-address"
            rows={2}
            className={`textarea ${fieldErrors.address ? 'has-error' : ''}`}
            value={form.address}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            maxLength={400}
            placeholder="Store physical address"
          />
        </FormField>

        <FormField id="owner-mode" label="Store Owner Assignment">
          <select
            id="owner-mode"
            className="select"
            value={form.ownerMode}
            onChange={(e) =>
              setForm((p) => ({ ...p, ownerMode: e.target.value }))
            }
          >
            <option value="existing">Assign Existing Store Owner (or None)</option>
            <option value="create">Create New Store Owner Account</option>
          </select>
        </FormField>

        {form.ownerMode === 'existing' ? (
          <FormField
            id="add-store-owner"
            label="Existing Store Owner"
            error={fieldErrors.ownerId}
          >
            <select
              id="add-store-owner"
              className="select"
              value={form.ownerId}
              onChange={(e) =>
                setForm((p) => ({ ...p, ownerId: e.target.value }))
              }
            >
              <option value="">No owner assigned yet</option>
              {storeOwners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name} ({owner.email})
                </option>
              ))}
            </select>
          </FormField>
        ) : (
          <div
            className="form-stack"
            style={{
              padding: 14,
              background: 'var(--surface-muted)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border)',
            }}
          >
            <FormField
              id="owner-name"
              label="Owner Name"
              error={fieldErrors.ownerName}
              counter={`${ownerNameLen} / 20–60 chars`}
              counterState={
                ownerNameLen === 0
                  ? ''
                  : ownerNameLen >= 20 && ownerNameLen <= 60
                    ? 'valid'
                    : 'invalid'
              }
            >
              <input
                id="owner-name"
                type="text"
                className={`input ${fieldErrors.ownerName ? 'has-error' : ''}`}
                value={form.ownerName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, ownerName: e.target.value }))
                }
                maxLength={60}
                placeholder="20 to 60 characters"
              />
            </FormField>

            <FormField
              id="owner-email"
              label="Owner Login Email"
              error={fieldErrors.ownerEmail}
            >
              <input
                id="owner-email"
                type="email"
                className={`input ${fieldErrors.ownerEmail ? 'has-error' : ''}`}
                value={form.ownerEmail}
                onChange={(e) =>
                  setForm((p) => ({ ...p, ownerEmail: e.target.value }))
                }
                placeholder="owner@example.com"
              />
            </FormField>

            <FormField
              id="owner-password"
              label="Owner Password"
              error={fieldErrors.ownerPassword}
            >
              <input
                id="owner-password"
                type="password"
                className={`input ${fieldErrors.ownerPassword ? 'has-error' : ''}`}
                value={form.ownerPassword}
                onChange={(e) =>
                  setForm((p) => ({ ...p, ownerPassword: e.target.value }))
                }
                placeholder="8–16 characters"
              />
              <PasswordChecklist password={form.ownerPassword} />
            </FormField>
          </div>
        )}

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={resetAndClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Creating...' : 'Create Store'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
