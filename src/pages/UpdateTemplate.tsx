import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import BackButton from '../components/BackButton';
import Select from '../components/Select';
import Modal from '../components/Modal';
import './RegisterApp.css'; // Reusing form layouts

interface TemplateDetails {
  name: string;
  status: string;
  subject: string;
  htmlBody: string;
}

const UpdateTemplate = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // State for form fields
  const [formData, setFormData] = useState<TemplateDetails>({
    name: '',
    status: 'ACTIVE',
    subject: '',
    htmlBody: '',
  });

  // State to track original data for changes comparison
  const [originalData, setOriginalData] = useState<TemplateDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isUnsavedModalOpen, setIsUnsavedModalOpen] = useState(false);

  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  // Fetch current template details
  useEffect(() => {
    const fetchCurrentDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/templates/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load template details');

        const details = {
          name: data.name,
          status: data.status || 'ACTIVE',
          subject: data.subject,
          htmlBody: data.htmlBody,
        };
        setFormData(details);
        setOriginalData(details);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchCurrentDetails();
  }, [id, token]);

  const hasChanges = originalData ? JSON.stringify(formData) !== JSON.stringify(originalData) : false;

  const handleBack = () => {
    if (hasChanges) {
      setIsUnsavedModalOpen(true);
    } else {
      navigate(-1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      setSaving(true);
      setError(null);

      const res = await fetch(`${API_BASE_URL}/templates/${id}`, {
        method: 'PATCH', // Using PATCH for partial updates
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update template');
      }

      setIsSuccessModalOpen(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const statusOptions = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'ARCHIVED', label: 'Archived' },
  ];

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <Modal
          isOpen={isSuccessModalOpen}
          onClose={() => navigate(`/templates/${id}`, { replace: true })}
          title="Updated!"
          message={`Template "${formData.name}" has been successfully updated.`}
          onConfirm={() => navigate(`/templates/${id}`, { replace: true })}
          confirmText="Return to Details"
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
            <h1>Update Template</h1>
          </div>
        </header>

        {loading ? (
          <div className="loading-container"><p>Loading template data...</p></div>
        ) : (
          <div className="form-card">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="templateName">Template Name</label>
                <input
                  id="templateName"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <Select
                  value={formData.status}
                  onChange={(val) => setFormData(prev => ({ ...prev, status: val }))}
                  options={statusOptions}
                  showSearch={false}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="templateSubject">Subject</label>
                <input
                  id="templateSubject"
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="templateBody">HTML Body</label>
                <textarea
                  id="templateBody"
                  value={formData.htmlBody}
                  onChange={(e) => setFormData(prev => ({ ...prev, htmlBody: e.target.value }))}
                  className="form-input form-textarea"
                  rows={12}
                ></textarea>
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="form-footer">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={saving || !hasChanges}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpdateTemplate;
