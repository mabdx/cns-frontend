import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BackButton from '../components/BackButton';
import Button from '../components/Button';
import './RegisterApp.css'; // Reusing form layouts
import './TemplateDetails.css'; // Import the new CSS file

// TypeScript interface for the TemplateResponseDto
interface TagInfo {
  tagName: string;
  datatype: string;
}

interface TemplateResponseDto {
  id: number;
  appId: number;
  appName: string;
  name: string;
  subject: string;
  htmlBody: string;
  status: string;
  detectedTags: TagInfo[];
  isDeleted: boolean;
  createdAt: string; // Assuming ISO string format
  updatedAt: string; // Assuming ISO string format
  createdBy: string;
  updatedBy: string;
}

const TemplateDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<TemplateResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  useEffect(() => {
    const fetchTemplateDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/templates/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || 'Failed to fetch template details');
        }

        const data: TemplateResponseDto = await res.json();
        setTemplate(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchTemplateDetails();
    }
  }, [id, token]);

  const formatDateTime = (dateTimeString: string | undefined) => {
    if (!dateTimeString) return 'N/A';
    try {
      return new Date(dateTimeString).toLocaleString();
    } catch {
      return dateTimeString; // Return original if parsing fails
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="applications-container">
          <div className="loading-container">
            <p>Loading template details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Navbar />
        <div className="applications-container">
          <div className="error-message">
            <p>Error: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!template) {
    return (
      <div>
        <Navbar />
        <div className="applications-container">
          <div className="error-message">
            <p>Template not found.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <header className="detail-header">
          <div className="header-left">
            <BackButton onClick={() => navigate('/templates')} />
            <h1>{template.name}</h1>
          </div>
          <div className="header-actions">
            <Button variant="secondary" onClick={() => navigate(`/templates/${template.id}/edit`)}>
              Edit Template
            </Button>
          </div>
        </header>

        <div className="form-card">
          <div className="form-row">
            <div className="form-group">
              <label>Application Name</label>
              <p className="detail-value">{template.appName}</p>
            </div>
            <div className="form-group">
              <label>Status</label>
              <p className="detail-value">{template.status}</p>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Created By</label>
              <p className="detail-value">{template.createdBy || 'N/A'}</p>
            </div>
            <div className="form-group">
              <label>Created At</label>
              <p className="detail-value">{formatDateTime(template.createdAt)}</p>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Updated By</label>
              <p className="detail-value">{template.updatedBy || 'N/A'}</p>
            </div>
            <div className="form-group">
              <label>Updated At</label>
              <p className="detail-value">{formatDateTime(template.updatedAt)}</p>
            </div>
          </div>

          <div className="form-group">
            <label>Subject</label>
            <p className="detail-value">{template.subject}</p>
          </div>

          <div className="form-group">
            <label>Detected Tags</label>
            <div className="detail-value tags-container">
              {template.detectedTags && template.detectedTags.length > 0 ? (
                template.detectedTags.map((tag, index) => (
                  <span key={index} className="tag-badge">
                    {tag.tagName} ({tag.datatype})
                  </span>
                ))
              ) : (
                <span>No tags detected</span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label>HTML Body</label>
            <div className="detail-value html-body-preview" dangerouslySetInnerHTML={{ __html: template.htmlBody }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplateDetails;
