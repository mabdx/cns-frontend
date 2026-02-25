import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import Select from '../components/Select';
import './Logs.css';
import './LogDetails.css';
import './Applications.css'; 

interface LogData {
  id: number;
  appName: string;
  templateId: number;
  recipientEmail: string;
  subject: string;
  status: string;
  createdAt: string;
  errorDetails?: string;
}

interface AppOption {
  id: number;
  name: string;
}

interface TemplateOption {
  id: number;
  name: string;
}

const Logs = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<LogData[]>([]);
  const [apps, setApps] = useState<AppOption[]>([]);
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [appFilter, setAppFilter] = useState('');
  const [templateFilter, setTemplateFilter] = useState('');
  const [emailFilter, setEmailFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Sort/Pagination States
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const pageSize = 10;

  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // Build Query Params
      const queryParams = new URLSearchParams();
      if (appFilter) queryParams.append('appId', appFilter);
      if (templateFilter) queryParams.append('templateId', templateFilter);
      if (emailFilter) queryParams.append('recipientEmail', emailFilter);
      if (subjectFilter) queryParams.append('subject', subjectFilter);
      if (statusFilter) queryParams.append('status', statusFilter);
      
      queryParams.append('page', page.toString());
      queryParams.append('size', pageSize.toString());
      queryParams.append('sortBy', sortBy);
      queryParams.append('sortDir', sortDir);

      const res = await fetch(`${API_BASE_URL}/notifications/logs?${queryParams.toString()}`, { headers });
      if (!res.ok) throw new Error('Failed to fetch logs');
      
      const data = await res.json();
      setLogs(data.content || []);
      setTotalPages(data.totalPages || 0);

      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const appsRes = await fetch(`${API_BASE_URL}/apps?size=1000`, { headers });
      if (appsRes.ok) {
        const data = await appsRes.json();
        setApps(data.content || []);
      }

      const tempsRes = await fetch(`${API_BASE_URL}/templates?size=1000`, { headers });
      if (tempsRes.ok) {
        const data = await tempsRes.json();
        setTemplates(data.content || []);
      }
    } catch (err) {
      console.error('Failed to fetch filter options', err);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, []);

  useEffect(() => {
    fetchData();
  }, [page, statusFilter, appFilter, templateFilter, sortBy, sortDir]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchData();
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(0);
  };

  const renderSortIcon = (field: string) => {
    if (sortBy !== field) return null;
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <header className="applications-header">
          <h1>Notification Logs</h1>
          <div className="header-actions">
            <Button variant="ghost" onClick={fetchData}>
              Refresh Logs
            </Button>
          </div>
        </header>

        <div className="logs-filters">
          <form onSubmit={handleSearch} className="logs-search-grid">
            <Select 
              value={appFilter}
              onChange={(val) => { setAppFilter(val); setPage(0); }}
              options={apps.map(a => ({ value: a.id.toString(), label: a.name }))}
              placeholder="All Applications"
            />
            <Select 
              value={templateFilter}
              onChange={(val) => { setTemplateFilter(val); setPage(0); }}
              options={templates.map(t => ({ value: t.id.toString(), label: t.name }))}
              placeholder="All Templates"
            />
            <input 
              type="text"
              placeholder="Email..."
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
              className="filter-input"
            />
            <input 
              type="text"
              placeholder="Subject..."
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="filter-input"
            />
            <Select 
              value={statusFilter}
              onChange={(val) => { setStatusFilter(val); setPage(0); }}
              options={[
                { value: 'SENT', label: 'Sent' },
                { value: 'FAILED', label: 'Failed' },
                { value: 'PENDING', label: 'Pending' }
              ]}
              placeholder="All Statuses"
              showSearch={false}
            />
            <div className="sort-controls">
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
              <Button type="submit" variant="secondary">Search</Button>
            </div>
          </form>
        </div>

        {loading && logs.length === 0 ? (
          <div className="loading-container">
            <p>Loading logs...</p>
          </div>
        ) : error ? (
          <div className="error-container">
            <p>Error: {error}</p>
          </div>
        ) : (
          <>
            <div className="applications-table-container">
              <table className="logs-table">
                <thead>
                  <tr>
                    <th
                      style={{ width: '150px' }}
                      onClick={() => handleSort('createdAt')}
                      className="sortable-header"
                    >
                      Date {renderSortIcon('createdAt')}
                    </th>
                    <th style={{ width: '150px' }}>App</th>
                    <th style={{ width: '150px' }}>Template</th>
                    <th
                      onClick={() => handleSort('recipientEmail')}
                      className="sortable-header"
                    >
                      Recipient {renderSortIcon('recipientEmail')}
                    </th>
                    <th
                      onClick={() => handleSort('subject')}
                      className="sortable-header"
                    >
                      Subject {renderSortIcon('subject')}
                    </th>
                    <th
                      style={{ width: '120px' }}
                      onClick={() => handleSort('status')}
                      className="sortable-header"
                    >
                      Status {renderSortIcon('status')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length > 0 ? (
                    logs.map((log) => (
                      <tr 
                        key={log.id} 
                        onClick={() => navigate(`/logs/${log.id}`)}
                        className="clickable-row"
                      >
                        <td className="date-cell">{new Date(log.createdAt).toLocaleString()}</td>
                        <td>{log.appName}</td>
                        <td>
                          {templates.find((t) => t.id === log.templateId)?.name ??
                            `Template #${log.templateId}`}
                        </td>
                        <td className="email-cell">{log.recipientEmail}</td>
                        <td className="subject-cell">{log.subject}</td>
                        <td>
                          <span className={`status-badge status-${log.status.toLowerCase()}`}>
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-dim)' }}>
                        No logs found.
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

export default Logs;
