import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import BackButton from '../components/BackButton';
import Select from '../components/Select';
import Modal from '../components/Modal';
import './RegisterApp.css'; // Reusing form layouts

const UpdateApp = () => {
  const { id } = useParams();
  const [name, setName] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [originalName, setOriginalName] = useState('');
  const [originalStatus, setOriginalStatus] = useState('ACTIVE');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isUnsavedModalOpen, setIsUnsavedModalOpen] = useState(false);
  const navigate = useNavigate();

  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  useEffect(() => {
    const fetchCurrentDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/apps/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load app details');

        setName(data.name);
        setStatus(data.status || 'ACTIVE');
        setOriginalName(data.name);
        setOriginalStatus(data.status || 'ACTIVE');
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchCurrentDetails();
  }, [id, token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setSaving(true);
      setError(null);
      
      const res = await fetch(`${API_BASE_URL}/apps/${id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, status })
      });

      const data = await res.json();

      if (!res.ok) {
        let errorMessage = data.message || data.error || 'Failed to update application';
        
        if (data.details && typeof data.details === 'object') {
           errorMessage = Object.values(data.details).join(', ');
        } else if (data.errors && Array.isArray(data.errors)) {
          errorMessage = data.errors.map((e: any) => e.defaultMessage || e).join(', ');
        } else if (data.errors && typeof data.errors === 'object') {
           errorMessage = Object.values(data.errors).join(', ');
        }
        
        throw new Error(errorMessage);
      }

      setIsSuccessModalOpen(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    const hasChanges = name !== originalName || status !== originalStatus;
    if (hasChanges) {
      setIsUnsavedModalOpen(true);
    } else {
      navigate(-1);
    }
  };

  const statusOptions = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'ARCHIVED', label: 'Archived' }
  ];

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <Modal 
          isOpen={isSuccessModalOpen}
          onClose={() => navigate(`/applications/${id}`, { replace: true })}
          title="Updated!"
          message={`Application "${name}" has been successfully updated.`}
          onConfirm={() => navigate(`/applications/${id}`, { replace: true })}
          confirmText="Return"
          confirmVariant="primary"
          showCancel={false}
        />
        <Modal 
          isOpen={isUnsavedModalOpen}
          onClose={() => setIsUnsavedModalOpen(false)}
          title="Unsaved Changes"
          message="You have unsaved changes. Are you sure you want to go back? Changes will be discarded."
          onConfirm={() => navigate(-1)}
          confirmText="Discard & Go Back"
          cancelText="Stay on Page"
          confirmVariant="danger"
        />
        
        <header className="detail-header">
          <div className="header-left">
            <BackButton onClick={handleBack} />
            <h1>Update Application</h1>
          </div>
        </header>

        {loading ? (
          <div className="loading-container">
            <p>Loading application data...</p>
          </div>
        ) : (
          <div className="form-card">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="appName">Application Name</label>
                <input
                  id="appName"
                  type="text"
                  placeholder="Enter application name..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <Select 
                  value={status} 
                  onChange={setStatus} 
                  options={statusOptions} 
                  showSearch={false}
                />
              </div>

              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              <div className="form-footer">
                <Button 
                  type="submit" 
                  variant="primary" 
                  disabled={saving || !name.trim()}
                >
                  {saving ? 'Updating...' : 'Update Application'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpdateApp;
