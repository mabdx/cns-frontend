import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BackButton from '../components/BackButton';
import Button from '../components/Button';
import './Applications.css';
import './AppDetails.css';

interface AppDetailsData {
  id: number;
  name: string;
  status: string;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

const AppDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState<AppDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  useEffect(() => {
    const fetchAppDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/apps/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        const data = await res.json();

        if (!res.ok) {
          // If the backend returns a structured error, we use its message
          const errorMessage = data.message || data.error || 'An unexpected error occurred';
          throw new Error(errorMessage);
        }
        
        setApp(data);
        setError(null);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchAppDetails();
  }, [id, token]);

  return (
    <div>
      <Navbar />
      <div className="applications-container detail-view">
        <header className="detail-header">
          <div className="header-left">
            <BackButton onClick={() => navigate('/')} />
            {app && <h1>{app.name}</h1>}
          </div>
          <div className="header-right">
            <Button variant="secondary" onClick={() => navigate(`/applications/${id}/edit`)}>
              Update Application
            </Button>
          </div>
        </header>

        {loading ? (
          <div className="loading-container">
            <p>Loading application details...</p>
          </div>
        ) : error ? (
          <div className="error-container">
            <p>Error: {error}</p>
          </div>
        ) : app ? (
          <div className="details-card">
            <div className="details-grid">
              <div className="detail-item">
                <label>Application ID</label>
                <span>{app.id}</span>
              </div>
              <div className="detail-item">
                <label>Status</label>
                <div className={`status-pill status-${app.status.toLowerCase()}`}>
                  {app.status}
                </div>
              </div>
              <div className="detail-item">
                <label>Created By</label>
                <span>{app.createdBy || 'System Agent'}</span>
              </div>
              <div className="detail-item">
                <label>Created At</label>
                <span>{new Date(app.createdAt).toLocaleString()}</span>
              </div>
              <div className="detail-item">
                <label>Last Updated By</label>
                <span>{app.updatedBy || 'N/A'}</span>
              </div>
              <div className="detail-item">
                <label>Last Updated At</label>
                <span>{app.updatedAt ? new Date(app.updatedAt).toLocaleString() : 'N/A'}</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AppDetails;
