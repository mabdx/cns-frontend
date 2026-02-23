import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Select from '../components/Select';
import './Applications.css';

interface TemplateData {
  id: number;
  appId: number;
  appName: string;
  name: string;
  subject: string;
  status: string;
  createdAt: string;
}

const Templates = () => {
  const [templates, setTemplates] = useState<TemplateData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selection state
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<number[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Filters & pagination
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
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const queryParams = new URLSearchParams();
      if (nameFilter) queryParams.append('name', nameFilter);
      if (statusFilter) queryParams.append('status', statusFilter);
      queryParams.append('page', page.toString());
      queryParams.append('size', pageSize.toString());
      queryParams.append('sort', `createdAt,${sortDir}`);

      const res = await fetch(`${API_BASE_URL}/templates?${queryParams.toString()}`, {
        headers,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const message = data.message || data.error || 'Failed to fetch templates';
        throw new Error(message);
      }

      const data = await res.json();
      setTemplates(data.content || []);
      setTotalPages(data.totalPages || 0);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [page, statusFilter, sortDir]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchData();
  };

  const handleTemplateClick = (tpl: TemplateData) => {
    if (isSelectionMode) {
      toggleSelection(tpl.id);
    } else {
      // In future we can navigate to a template details page.
      // For now, do nothing on click when not in selection mode.
      return;
    }
  };

  const toggleSelection = (id: number) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectionMode = () => {
    setIsSelectionMode((prev) => !prev);
    setSelectedTemplateIds([]);
  };

  const handleDeleteSelected = () => {
    if (selectedTemplateIds.length === 0) return;
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    try {
      setLoading(true);
      await Promise.all(
        selectedTemplateIds.map((id) =>
          fetch(`${API_BASE_URL}/templates/${id}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ),
      );

      setSelectedTemplateIds([]);
      setIsSelectionMode(false);
      await fetchData();
    } catch (err: any) {
      setError('Failed to delete some templates.');
    } finally {
      setLoading(false);
      setIsDeleteModalOpen(false);
    }
  };

  const handleAddTemplate = () => {
    navigate('/templates/create');
  };

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <header className="applications-header">
          <h1>Templates</h1>
          <div className="header-actions">
            {isSelectionMode ? (
              <>
                {selectedTemplateIds.length > 0 && (
                  <Button variant="danger" onClick={handleDeleteSelected}>
                    Delete Selected ({selectedTemplateIds.length})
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
                <Button variant="secondary" onClick={handleAddTemplate}>
                  + Add New Template
                </Button>
              </>
            )}
          </div>
        </header>

        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Delete Templates"
          message={`Are you sure you want to delete ${selectedTemplateIds.length} template(s)? This action cannot be undone.`}
          onConfirm={executeDelete}
          confirmText="Delete Templates"
          confirmVariant="danger"
        />

        {loading && templates.length === 0 ? (
          <div className="loading-container">
            <p>Loading templates...</p>
          </div>
        ) : error ? (
          <div className="error-container">
            <p>Error: {error}</p>
          </div>
        ) : (
          <>
            <div className="filters-container">
              <form onSubmit={handleSearch} className="search-form">
                <input
                  type="text"
                  placeholder="Search by template name..."
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  className="filter-input"
                />
                <Button type="submit" variant="ghost">
                  Search
                </Button>
              </form>
              <Select
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setPage(0);
                }}
                options={[
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'ARCHIVED', label: 'Archived' },
                  { value: 'DRAFT', label: 'Draft' },
                  { value: 'DELETED', label: 'Deleted' },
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

            <div className="applications-table-container">
              <table className="templates-table">
                <thead>
                  <tr>
                    <th>Template Name</th>
                    <th>Application</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {templates.length > 0 ? (
                    templates.map((tpl) => (
                      <tr
                        key={tpl.id}
                        onClick={() => handleTemplateClick(tpl)}
                        className={selectedTemplateIds.includes(tpl.id) ? 'row-selected' : ''}
                      >
                        <td>
                          <div className="template-name-cell">
                            {isSelectionMode && (
                              <div
                                className={`custom-checkbox ${
                                  selectedTemplateIds.includes(tpl.id) ? 'checked' : ''
                                }`}
                              >
                                {selectedTemplateIds.includes(tpl.id) && <span>✓</span>}
                              </div>
                            )}
                            <span>{tpl.name}</span>
                          </div>
                        </td>
                        <td>{tpl.appName}</td>
                        <td>
                          <span
                            className={`status-badge status-${(tpl.status || 'ACTIVE').toLowerCase()}`}
                          >
                            {tpl.status || 'ACTIVE'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-dim)' }}>
                        No templates found.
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
                  onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                  disabled={page === 0}
                >
                  Previous
                </Button>
                <span className="page-indicator">
                  Page {page + 1} of {totalPages}
                </span>
                <Button
                  variant="ghost"
                  onClick={() => setPage((prev) => Math.min(totalPages - 1, prev + 1))}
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

export default Templates;
