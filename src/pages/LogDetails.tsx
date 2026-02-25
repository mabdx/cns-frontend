import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BackButton from '../components/BackButton';
import Button from '../components/Button';
import './Applications.css'; 
import './AppDetails.css'; // Reusing details layout

interface LogDetailsData {
  id: number;
  appName: string;
  templateId: number;
  recipientEmail: string;
  subject: string;
  body: string;
  status: string;
  retryCount: number;
  createdAt: string;
}

const LogDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [log, setLog] = useState<LogDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState<string | null>(null);

  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  useEffect(() => {
    const fetchLogDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/notifications/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        const data = await res.json();

        if (!res.ok) {
          const errorMessage = data.message || data.error || 'Failed to fetch log details';
          throw new Error(errorMessage);
        }
        
        setLog(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchLogDetails();
  }, [id, token]);

  useEffect(() => {
    const fetchTemplateName = async () => {
      if (!log?.templateId) return;

      try {
        const res = await fetch(`${API_BASE_URL}/templates/${log.templateId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!res.ok) return;

        const data = await res.json();
        if (data?.name) {
          setTemplateName(data.name);
        }
      } catch (err) {
        console.error('Failed to fetch template name', err);
      }
    };

    fetchTemplateName();
  }, [log?.templateId, token]);

  const handleRetry = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/notifications/${id}/retry`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (res.ok) {
        // Refresh data after retry
        window.location.reload();
      }
    } catch (err) {
      console.error('Retry failed', err);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="applications-container detail-view">
        <header className="detail-header">
          <div className="header-left">
            <BackButton onClick={() => navigate('/logs')} />
            <h1>Notification Details</h1>
          </div>
          <div className="header-right">
            {log?.status === 'FAILED' && (
              <Button variant="primary" onClick={handleRetry}>
                Retry Notification
              </Button>
            )}
          </div>
        </header>

        {loading ? (
          <div className="loading-container">
            <p>Loading notification data...</p>
          </div>
        ) : error ? (
          <div className="error-container">
            <p>Error: {error}</p>
          </div>
        ) : log ? (
          <div className="details-card">
            <div className="details-grid">
              {/* Row 1: App + Template */}
              <div className="detail-item">
                <label>Application</label>
                <span>{log.appName}</span>
              </div>
              <div className="detail-item">
                <label>Template</label>
                <span>{templateName ?? `Template #${log.templateId}`}</span>
              </div>

              {/* Row 2: Created At + Status */}
              <div className="detail-item">
                <label>Created At</label>
                <span>{new Date(log.createdAt).toLocaleString()}</span>
              </div>
              <div className="detail-item">
                <label>Status</label>
                <div className={`status-pill status-${log.status.toLowerCase()}`}>
                  {log.status}
                </div>
              </div>

              {/* Row 3: Subject + Recipient */}
              <div className="detail-item">
                <label>Subject</label>
                <span>{log.subject}</span>
              </div>
              <div className="detail-item">
                <label>Recipient</label>
                <span className="email-text">{log.recipientEmail}</span>
              </div>

              {/* Row 4: Retry Count (conditional) */}
              {log.retryCount > 0 && (
                <div className="detail-item">
                  <label>Retry Count</label>
                  <span>{log.retryCount}</span>
                </div>
              )}

              {/* Body */}
              <div className="detail-item full-width body-section">
                <label>Message Body</label>
                <div className="message-content-box" dangerouslySetInnerHTML={{ __html: log.body }}>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default LogDetails;
