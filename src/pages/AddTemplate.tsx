import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Select from '../components/Select';
import Button from '../components/Button';
import BackButton from '../components/BackButton';
import Modal from '../components/Modal';
import './RegisterApp.css'; // Reusing form layouts

interface AppData {
  id: string;
  name: string;
}

const AddTemplate = () => {
  const [apps, setApps] = useState<AppData[]>([]);
  const [appId, setAppId] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [templateStatus, setTemplateStatus] = useState('DRAFT'); // This state is still used for the dropdown
  const [templateSubject, setTemplateSubject] = useState('');
  const [templateBody, setTemplateBody] = useState(''); // This will be htmlBody in the payload
  const [loadingApps, setLoadingApps] = useState(true);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isUnsavedModalOpen, setIsUnsavedModalOpen] = useState(false);

  const navigate = useNavigate();
  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  useEffect(() => {
    const fetchApps = async () => {
      try {
        setLoadingApps(true);
        const res = await fetch(`${API_BASE_URL}/apps?page=0&size=1000&status=ACTIVE`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch applications');
        const data = await res.json();
        setApps(data.content || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoadingApps(false);
      }
    };
    fetchApps();
  }, [token]);

  const hasUnsavedChanges = () => {
    return appId !== '' || templateName !== '' || templateStatus !== 'DRAFT' || templateSubject !== '' || templateBody !== '';
  };

  const handleBack = () => {
    if (hasUnsavedChanges()) {
      setIsUnsavedModalOpen(true);
    } else {
      navigate(-1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTemplate(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/templates/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          appId: parseInt(appId), // Convert to number
          name: templateName,
          subject: templateSubject,
          htmlBody: templateBody, // Changed from 'body' to 'htmlBody'
          // Removed 'status' from payload as per your JSON example
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        let errorMessage = data.message || data.error || 'Failed to create template';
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
      setSavingTemplate(false);
    }
  };

  const appOptions = apps.map(app => ({ value: app.id, label: app.name }));
  const statusOptions = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'DRAFT', label: 'Draft' },
  ];

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <Modal
          isOpen={isSuccessModalOpen}
          onClose={() => navigate('/templates', { replace: true })}
          title="Success!"
          message={`Template "${templateName}" has been successfully created.`}
          onConfirm={() => navigate('/templates', { replace: true })}
          confirmText="Return to Templates"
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
            <h1>Add New Template</h1>
          </div>
        </header>

        {loadingApps ? (
          <div className="loading-container">
            <p>Loading applications...</p>
          </div>
        ) : (
          <div className="form-card">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="app-name">App Name</label>
                <Select
                  options={appOptions}
                  value={appId}
                  onChange={setAppId}
                  placeholder="Select an application"
                  className="form-input" // Apply form-input styling to Select
                />
              </div>
              <div className="form-group">
                <label htmlFor="template-name">Template Name</label>
                <input
                  id="template-name"
                  type="text"
                  placeholder="Enter template name..."
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="template-status">Template Status</label>
                <Select
                  options={statusOptions}
                  value={templateStatus}
                  onChange={setTemplateStatus}
                  showSearch={false}
                  className="form-input" // Apply form-input styling to Select
                />
              </div>
              <div className="form-group">
                <label htmlFor="template-subject">Subject</label>
                <input
                  id="template-subject"
                  type="text"
                  placeholder="Enter subject..."
                  value={templateSubject}
                  onChange={(e) => setTemplateSubject(e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="template-body">Body</label>
                <textarea
                  id="template-body"
                  placeholder="Enter template body..."
                  rows={10}
                  value={templateBody}
                  onChange={(e) => setTemplateBody(e.target.value)}
                  className="form-input form-textarea" // Apply form-input and form-textarea styling
                ></textarea>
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
                  disabled={savingTemplate || !appId || !templateName.trim() || !templateSubject.trim() || !templateBody.trim()}
                >
                  {savingTemplate ? 'Saving...' : 'Save Template'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default AddTemplate;
