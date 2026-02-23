import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import BackButton from '../components/BackButton';
import Modal from '../components/Modal';
import Select from '../components/Select';
import './RegisterApp.css';
import './Applications.css';

interface AppOption {
  id: number;
  name: string;
}

const RegisterTemplate = () => {
  const [name, setName] = useState('');
  const [appId, setAppId] = useState('');
  const [subject, setSubject] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'DRAFT'>('DRAFT');
  const [htmlBody, setHtmlBody] = useState('');

  const [apps, setApps] = useState<AppOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isUnsavedModalOpen, setIsUnsavedModalOpen] = useState(false);

  const navigate = useNavigate();
  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  const hasUnsavedChanges = !!(name.trim() || appId || subject.trim() || htmlBody.trim());
  const isActiveWithoutContent =
    status === 'ACTIVE' && (!subject.trim() || !htmlBody.trim());

  useEffect(() => {
    const fetchApps = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/apps?size=1000`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) return;
        const data = await res.json();
        setApps(data.content || []);
      } catch (err) {
        console.error('Failed to load applications for templates form', err);
      }
    };

    fetchApps();
  }, [API_BASE_URL, token]);

  const handleBack = () => {
    if (hasUnsavedChanges) {
      setIsUnsavedModalOpen(true);
    } else {
      navigate(-1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !appId) return;
    if (isActiveWithoutContent) return;

    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`${API_BASE_URL}/templates/create`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          appId: Number(appId),
          name: name.trim(),
          subject: subject.trim() || null,
          htmlBody: htmlBody || null,
          status,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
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
      setError(err.message || 'Failed to create template');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <Modal
          isOpen={isSuccessModalOpen}
          onClose={() => navigate('/templates')}
          title="Template Created"
          message={`Template "${name}" has been successfully created.`}
          onConfirm={() => navigate('/templates')}
          confirmText="Back to Templates"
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
            <h1>Create Template</h1>
          </div>
        </header>

        <div className="form-card">
          <form onSubmit={handleSubmit}>
            {/* Row 1: Template Name + Application */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="templateName">Template Name</label>
                <input
                  id="templateName"
                  type="text"
                  placeholder="Enter template name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="form-input"
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>Application</label>
                <Select
                  value={appId}
                  onChange={setAppId}
                  options={apps.map((a) => ({ value: a.id.toString(), label: a.name }))}
                  placeholder="Select application..."
                  className="filter-select-custom"
                  showSearch
                />
              </div>
            </div>

            {/* Row 2: Subject + Status */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="subject">Subject</label>
                <input
                  id="subject"
                  type="text"
                  placeholder="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <Select
                  value={status}
                  onChange={(val) => setStatus((val as 'ACTIVE' | 'DRAFT') || 'DRAFT')}
                  options={[
                    { value: 'ACTIVE', label: 'Active' },
                    { value: 'DRAFT', label: 'Draft' },
                  ]}
                  placeholder="Select status..."
                  className="filter-select-custom"
                  showSearch={false}
                />
              </div>
            </div>

            {/* HTML Body */}
            <div className="form-group">
              <label htmlFor="htmlBody">HTML Body</label>
              <textarea
                id="htmlBody"
                placeholder="Paste or type your HTML body here..."
                value={htmlBody}
                onChange={(e) => setHtmlBody(e.target.value)}
                className="form-input form-textarea"
                rows={10}
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="form-footer">
              <Button
                type="submit"
                variant="primary"
                disabled={loading || !name.trim() || !appId || isActiveWithoutContent}
              >
                {loading ? 'Creating Template...' : 'Save Template'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RegisterTemplate;

