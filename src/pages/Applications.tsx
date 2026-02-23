import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Select from '../components/Select';
import './Applications.css';

interface AppData {
  id: number;
  name: string;
  status: string;
  isActive: boolean;
}

interface HealthData {
  successfulNotifications: number;
  failedNotifications: number;
  healthPercentage: string;
}

const Applications = () => {
  const [apps, setApps] = useState<AppData[]>([]);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Selection States
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedAppIds, setSelectedAppIds] = useState<number[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Filtering & Pagination States
  const [nameFilter, setNameFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const pageSize = 10;
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  
  const navigate = useNavigate();
  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // Fetch Health Stats (should probably stay global/unfiltered for the dashboard overview)
      const healthRes = await fetch(`${API_BASE_URL}/notifications/health`, { headers });
      if (healthRes.ok) {
        const healthData = await healthRes.json();
        setHealth(healthData);
      }

      // Build App Fetch URL with filters, pagination, and sorting
      const queryParams = new URLSearchParams();
      if (nameFilter) queryParams.append('name', nameFilter);
      if (statusFilter) queryParams.append('status', statusFilter);
      queryParams.append('page', page.toString());
      queryParams.append('size', pageSize.toString());
      queryParams.append('sort', `createdAt,${sortDir}`);

      const appsRes = await fetch(`${API_BASE_URL}/apps?${queryParams.toString()}`, { headers });
      if (appsRes.ok) {
        const appsData = await appsRes.json();
        setApps(appsData.content || []);
        setTotalPages(appsData.totalPages || 0);
      }
      
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, page, statusFilter, sortDir]); // We trigger fetch on page, status, or sort change. Name filter usually triggered via a button.

  const handleAddApp = () => {
    navigate('/applications/register');
  };

  const handleAppClick = (app: AppData) => {
    if (isSelectionMode) {
      toggleSelection(app.id);
    } else {
      navigate(`/applications/${app.id}`);
    }
  };

  const toggleSelection = (id: number) => {
    setSelectedAppIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedAppIds([]);
  };

  const handleDeleteSelected = () => {
    if (selectedAppIds.length === 0) return;
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    try {
      setLoading(true);
      await Promise.all(selectedAppIds.map(id => 
        fetch(`${API_BASE_URL}/apps/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
      ));
      
      // Cleanup
      setSelectedAppIds([]);
      setIsSelectionMode(false);
      await fetchData();
    } catch (err: any) {
      setError("Failed to delete some applications.");
    } finally {
      setLoading(false);
    }
  };

  const totalSent = health ? (health.successfulNotifications + health.failedNotifications) : 0;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchData();
  };

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <Modal 
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Delete Applications"
          message={`Are you sure you want to delete ${selectedAppIds.length} application(s)? This action cannot be undone.`}
          onConfirm={executeDelete}
          confirmText="Delete Apps"
          confirmVariant="danger"
        />
        <header className="applications-header">
          <h1>Applications</h1>
          <div className="header-actions">
            {isSelectionMode ? (
              <>
                {selectedAppIds.length > 0 && (
                  <Button variant="danger" onClick={handleDeleteSelected}>
                    Delete Selected ({selectedAppIds.length})
                  </Button>
                )}
                <Button variant="ghost" onClick={toggleSelectionMode}>
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={toggleSelectionMode}>
                  Select
                </Button>
                <Button variant="secondary" onClick={handleAddApp}>
                  + Add New App
                </Button>
              </>
            )}
          </div>
        </header>

        {loading && apps.length === 0 ? (
          <div className="loading-container">
            <p>Loading application data...</p>
          </div>
        ) : error ? (
          <div className="error-container">
            <p>Error: {error}</p>
          </div>
        ) : (
          <>
            <div className="stats-boxes">
              <div className="stat-box">
                <h2>Total Sent</h2>
                <p>{totalSent.toLocaleString()}</p>
              </div>
              <div className="stat-box failed">
                <h2>Total Failed</h2>
                <p>{health?.failedNotifications.toLocaleString() || 0}</p>
              </div>
              <div className="stat-box success">
                <h2>Success Rate</h2>
                <p>{health?.healthPercentage || '0%'}</p>
              </div>
            </div>

            <div className="filters-container">
              <form onSubmit={handleSearch} className="search-form">
                <input 
                  type="text" 
                  placeholder="Search by app name..." 
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  className="filter-input"
                />
                <Button type="submit" variant="ghost">Search</Button>
              </form>
              <Select 
                value={statusFilter} 
                onChange={(val) => { setStatusFilter(val); setPage(0); }}
                options={[
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'ARCHIVED', label: 'Archived' },
                  { value: 'DELETED', label: 'Deleted' }
                ]}
                placeholder="All Statuses"
                className="filter-select-custom"
                showSearch={false}
              />
              <Select
                value={sortDir}
                onChange={(val) => {
                  setSortDir((val as 'asc' | 'desc') || 'desc');
                  setPage(0);
                }}
                options={[
                  { value: 'desc', label: 'Newest first' },
                  { value: 'asc', label: 'Oldest first' },
                ]}
                placeholder="Order by"
                className="filter-select-custom"
                showSearch={false}
              />
            </div>

            <div className={`applications-table-container ${isSelectionMode ? 'selection-active' : ''}`}>
              <table className="apps-table">
                <thead>
                  <tr>
                    {isSelectionMode && <th></th>}
                    <th>App Name</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {apps.length > 0 ? (
                    apps.map((app) => (
                      <tr 
                        key={app.id} 
                        onClick={() => handleAppClick(app)}
                        className={selectedAppIds.includes(app.id) ? 'row-selected' : ''}
                      >
                        {isSelectionMode && (
                          <td>
                            <div className={`custom-checkbox ${selectedAppIds.includes(app.id) ? 'checked' : ''}`}>
                              {selectedAppIds.includes(app.id) && <span>✓</span>}
                            </div>
                          </td>
                        )}
                        <td>{app.name}</td>
                        <td>
                          <span className={`status-badge status-${(app.status || 'Active').toLowerCase()}`}>
                            {app.status || 'Active'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={isSelectionMode ? 3 : 2} style={{ textAlign: 'center', color: 'var(--text-dim)' }}>
                        No applications found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="pagination-container">
                <Button 
                  variant="ghost" 
                  onClick={() => setPage(prev => Math.max(0, prev - 1))}
                  disabled={page === 0}
                >
                  Previous
                </Button>
                <span className="page-indicator">
                  Page {page + 1} of {totalPages}
                </span>
                <Button 
                  variant="ghost" 
                  onClick={() => setPage(prev => Math.min(totalPages - 1, prev + 1))}
                  disabled={page === totalPages - 1}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Applications;
