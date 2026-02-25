import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Select from '../components/Select';
import Button from '../components/Button';
import BackButton from '../components/BackButton';
import Modal from '../components/Modal';
import './RegisterApp.css'; // Reusing form layouts
import './SendNotification.css'; // Specific styles for this page

// --- Interfaces ---
interface AppData {
  id: string;
  name: string;
  apiKey: string;
}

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
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

interface TemplateDataForDropdown {
  id: string;
  name: string;
}

interface RecipientInput {
  id: number;
  email: string;
  placeholders: Record<string, string>;
}

type NotificationType = 'single' | 'multiple' | 'personalized_bulk_no_global' | 'personalized_bulk_with_global';

// --- Component ---
const SendNotification = () => {
  // --- State Declarations ---
  const [apps, setApps] = useState<AppData[]>([]);
  const [templates, setTemplates] = useState<TemplateDataForDropdown[]>([]);
  const [selectedAppId, setSelectedAppId] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedTemplateDetails, setSelectedTemplateDetails] = useState<TemplateResponseDto | null>(null);
  const [notificationType, setNotificationType] = useState<NotificationType>('single');
  const [globalPlaceholders, setGlobalPlaceholders] = useState<Record<string, string>>({});
  const [singleRecipientEmail, setSingleRecipientEmail] = useState('');
  const [recipients, setRecipients] = useState<RecipientInput[]>([{ id: Date.now(), email: '', placeholders: {} }]);
  const [tagToAddAsGlobal, setTagToAddAsGlobal] = useState('');
  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [sendingNotification, setSendingNotification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const navigate = useNavigate();
  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  // --- useEffects for data fetching ---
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

  useEffect(() => {
    setTemplates([]);
    setSelectedTemplateId('');
    if (selectedAppId) {
      const fetchTemplatesForApp = async () => {
        try {
          setLoadingTemplates(true);
          const res = await fetch(`${API_BASE_URL}/templates?appId=${selectedAppId}&page=0&size=1000&status=ACTIVE`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) throw new Error('Failed to fetch templates for the selected application');
          const data = await res.json();
          setTemplates(data.content || []);
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoadingTemplates(false);
        }
      };
      fetchTemplatesForApp();
    }
  }, [selectedAppId, token]);

  useEffect(() => {
    if (selectedTemplateId) {
      const fetchTemplateDetails = async () => {
        try {
          setLoadingTemplates(true);
          const res = await fetch(`${API_BASE_URL}/templates/${selectedTemplateId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) throw new Error('Failed to fetch template details');
          const data: TemplateResponseDto = await res.json();
          setSelectedTemplateDetails(data);
        } catch (err: any) {
          setError(err.message);
          setSelectedTemplateDetails(null);
        } finally {
          setLoadingTemplates(false);
        }
      };
      fetchTemplateDetails();
    } else {
      setSelectedTemplateDetails(null);
    }
  }, [selectedTemplateId, token]);

  useEffect(() => {
    setGlobalPlaceholders({});
    setSingleRecipientEmail('');
    setRecipients([{ id: Date.now(), email: '', placeholders: {} }]);
    setError(null);
    setTagToAddAsGlobal('');
  }, [notificationType, selectedTemplateId]);


  // --- Helper Functions ---
  const getApiKey = () => apps.find(a => a.id === selectedAppId)?.apiKey || '';

  const handleGlobalPlaceholderChange = (tag: string, value: string) => {
    setGlobalPlaceholders(prev => ({ ...prev, [tag]: value }));
  };

  const addGlobalPlaceholder = () => {
    if (tagToAddAsGlobal && !(tagToAddAsGlobal in globalPlaceholders)) {
      setGlobalPlaceholders(prev => ({ ...prev, [tagToAddAsGlobal]: '' }));
      setTagToAddAsGlobal('');
    }
  };

  const removeGlobalPlaceholder = (tag: string) => {
    setGlobalPlaceholders(prev => {
      const newPlaceholders = { ...prev };
      delete newPlaceholders[tag];
      return newPlaceholders;
    });
  };

  const handleRecipientEmailChange = (id: number, email: string) => {
    setRecipients(prev => prev.map(rec => rec.id === id ? { ...rec, email } : rec));
  };

  const handleRecipientPlaceholderChange = (recipientId: number, tag: string, value: string) => {
    setRecipients(prev => prev.map(rec => rec.id === recipientId ? { ...rec, placeholders: { ...rec.placeholders, [tag]: value } } : rec));
  };

  const addRecipient = () => {
    const lastRecipient = recipients[recipients.length - 1];
    if (lastRecipient && lastRecipient.email.trim() === '') {
      setError("Please fill the current recipient's email before adding a new one.");
      return;
    }
    setRecipients(prev => [...prev, { id: Date.now(), email: '', placeholders: {} }]);
    setError(null);
  };

  const removeRecipient = (id: number) => {
    setRecipients(prev => prev.filter(rec => rec.id !== id));
  };

  // --- Memoized values for filtered tags ---
  const allDetectedTags = useMemo(() => selectedTemplateDetails?.detectedTags || [], [selectedTemplateDetails]);
  const personalTags = useMemo(() => allDetectedTags.filter(tag => !globalPlaceholders.hasOwnProperty(tag.tagName)), [allDetectedTags, globalPlaceholders]);
  const availableGlobalTags = useMemo(() => allDetectedTags.filter(tag => !globalPlaceholders.hasOwnProperty(tag.tagName)), [allDetectedTags, globalPlaceholders]);

  // --- Render function for placeholder inputs ---
  const renderPlaceholderInputs = (
    currentPlaceholders: Record<string, string>,
    onPlaceholderChange: (tag: string, value: string) => void,
    tags: TagInfo[],
    disabled: boolean,
    prefix: string = ''
  ) => {
    if (!tags || tags.length === 0) {
      return <p className="no-placeholders-message">No placeholders to fill.</p>;
    }
    return tags.map(tag => (
      <div className="form-group" key={`${prefix}-${tag.tagName}`}>
        <label htmlFor={`${prefix}-${tag.tagName}`}>{tag.tagName} ({tag.datatype})</label>
        <input
          id={`${prefix}-${tag.tagName}`}
          type="text"
          className="form-input"
          placeholder={`Enter value for ${tag.tagName}`}
          value={currentPlaceholders[tag.tagName] || ''}
          onChange={(e) => onPlaceholderChange(tag.tagName, e.target.value)}
          disabled={disabled}
        />
      </div>
    ));
  };

  // --- handleSubmit ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingNotification(true);
    setError(null);

    const apiKey = getApiKey();
    if (!apiKey || !selectedTemplateId) {
      setError('Please select an application and a template.');
      setSendingNotification(false);
      return;
    }

    let payload: any = { apiKey, templateId: parseInt(selectedTemplateId) };
    let endpoint = `${API_BASE_URL}/notifications/send`;

    try {
      const getCleanedPlaceholders = (placeholders: Record<string, string>) => {
        const cleaned = Object.entries(placeholders)
          .filter(([_, value]) => value != null && value.trim() !== '')
          .reduce((obj, [key, value]) => {
            obj[key] = value;
            return obj;
          }, {} as Record<string, string>);
        return Object.keys(cleaned).length > 0 ? cleaned : null;
      };

      const createRecipientPayload = (recipient: RecipientInput) => {
        const recipientPayload: any = { email: recipient.email.trim() };
        const cleanedPersonalPlaceholders = getCleanedPlaceholders(recipient.placeholders);
        if (cleanedPersonalPlaceholders) {
          recipientPayload.placeholders = cleanedPersonalPlaceholders;
        }
        return recipientPayload;
      };

      switch (notificationType) {
        case 'single':
        case 'multiple':
          const cleanedPlaceholders = getCleanedPlaceholders(globalPlaceholders);
          if (cleanedPlaceholders) {
            payload.placeholders = cleanedPlaceholders;
          }
          if (notificationType === 'single') {
            if (!singleRecipientEmail.trim()) throw new Error('Recipient email is required.');
            payload.recipient = singleRecipientEmail.trim();
          } else {
            const multipleRecipients = recipients.map(r => r.email.trim()).filter(Boolean);
            if (multipleRecipients.length === 0) throw new Error('At least one recipient email is required.');
            payload.recipients = multipleRecipients;
          }
          break;

        case 'personalized_bulk_no_global':
        case 'personalized_bulk_with_global':
          endpoint = `${API_BASE_URL}/notifications/send/bulk`;
          const recipientPayloads = recipients
            .filter(r => r.email.trim())
            .map(createRecipientPayload);

          if (recipientPayloads.length === 0) throw new Error('At least one personalized recipient is required.');
          payload.recipients = recipientPayloads;

          if (notificationType === 'personalized_bulk_with_global') {
            const cleanedGlobal = getCleanedPlaceholders(globalPlaceholders);
            if (cleanedGlobal) {
              payload.globalPlaceholders = cleanedGlobal;
            }
          }
          break;

        default:
          throw new Error('Invalid notification type selected.');
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to send notification');
      }

      const result = await res.json();
      setSuccessMessage(result.message || 'Notification sent successfully!');
      setIsSuccessModalOpen(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSendingNotification(false);
    }
  };

  // --- JSX ---
  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <Modal isOpen={isSuccessModalOpen} onClose={() => setIsSuccessModalOpen(false)} title="Success!" message={successMessage} onConfirm={() => setIsSuccessModalOpen(false)} confirmText="OK" confirmVariant="primary" showCancel={false} />
        <header className="detail-header">
          <div className="header-left">
            <BackButton onClick={() => navigate(-1)} />
            <h1>Send Notification</h1>
          </div>
        </header>
        <div className="form-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Application</label>
              <Select options={apps.map(app => ({ value: app.id, label: app.name }))} value={selectedAppId} onChange={setSelectedAppId} placeholder="Select an application" className="form-input" disabled={loadingApps || sendingNotification} />
            </div>
            <div className="form-group">
              <label>Template</label>
              <Select options={templates.map(tpl => ({ value: tpl.id.toString(), label: tpl.name }))} value={selectedTemplateId} onChange={setSelectedTemplateId} placeholder={selectedAppId ? "Select a template" : "Select an application first"} className="form-input" disabled={!selectedAppId || loadingTemplates || sendingNotification} />
            </div>
            <div className="form-group">
              <label>Notification Type</label>
              <div className="notification-type-selector">
                <label><input type="radio" value="single" checked={notificationType === 'single'} onChange={() => setNotificationType('single')} disabled={sendingNotification} /> Single Recipient</label>
                <label><input type="radio" value="multiple" checked={notificationType === 'multiple'} onChange={() => setNotificationType('multiple')} disabled={sendingNotification} /> Multiple Recipients</label>
                <label><input type="radio" value="personalized_bulk_no_global" checked={notificationType === 'personalized_bulk_no_global'} onChange={() => setNotificationType('personalized_bulk_no_global')} disabled={sendingNotification} /> Personalized Bulk</label>
                <label><input type="radio" value="personalized_bulk_with_global" checked={notificationType === 'personalized_bulk_with_global'} onChange={() => setNotificationType('personalized_bulk_with_global')} disabled={sendingNotification} /> Personalized Bulk with Global</label>
              </div>
            </div>

            {notificationType === 'personalized_bulk_with_global' && (
              <div className="form-section">
                <h3>Global Placeholders</h3>
                <div className="add-global-placeholder-controls">
                  <Select options={availableGlobalTags.map(tag => ({ value: tag.tagName, label: tag.tagName }))} value={tagToAddAsGlobal} onChange={setTagToAddAsGlobal} placeholder="Select a tag to make global" className="form-input" />
                  <Button type="button" variant="secondary" onClick={addGlobalPlaceholder}>+ Add</Button>
                </div>
                {Object.keys(globalPlaceholders).map(tag => (
                  <div className="form-group" key={`global-${tag}`}>
                    <label>{tag}</label>
                    <div className="global-placeholder-input">
                      <input type="text" className="form-input" value={globalPlaceholders[tag]} onChange={(e) => handleGlobalPlaceholderChange(tag, e.target.value)} disabled={sendingNotification} />
                      <Button type="button" variant="danger" onClick={() => removeGlobalPlaceholder(tag)}>Remove</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(notificationType === 'single' || notificationType === 'multiple') && (
              <div className="form-section">
                <h3>Placeholders</h3>
                {renderPlaceholderInputs(globalPlaceholders, handleGlobalPlaceholderChange, allDetectedTags, sendingNotification, 'global')}
              </div>
            )}

            {notificationType === 'single' && (
              <div className="form-group">
                <label>Recipient Email</label>
                <input type="email" className="form-input" value={singleRecipientEmail} onChange={(e) => setSingleRecipientEmail(e.target.value)} disabled={sendingNotification} />
              </div>
            )}

            {(notificationType === 'multiple' || notificationType === 'personalized_bulk_no_global' || notificationType === 'personalized_bulk_with_global') && (
              <div className="form-section">
                <h3>Recipients</h3>
                {recipients.map((recipient, index) => (
                  <div key={recipient.id} className="recipient-block">
                    <div className="form-group">
                      <label>Recipient Email</label>
                      <input type="email" className="form-input" value={recipient.email} onChange={(e) => handleRecipientEmailChange(recipient.id, e.target.value)} disabled={sendingNotification} />
                    </div>
                    {(notificationType === 'personalized_bulk_no_global' || notificationType === 'personalized_bulk_with_global') && (
                      <div className="personalized-placeholders">
                        <h4>Personalized Placeholders for {recipient.email || `Recipient ${index + 1}`}</h4>
                        {renderPlaceholderInputs(recipient.placeholders, (tag, value) => handleRecipientPlaceholderChange(recipient.id, tag, value), personalTags, sendingNotification, `recipient-${recipient.id}`)}
                      </div>
                    )}
                    <div className="recipient-actions">
                      {recipients.length > 1 && <Button type="button" variant="danger" onClick={() => removeRecipient(recipient.id)} disabled={sendingNotification}>Remove</Button>}
                    </div>
                  </div>
                ))}
                <Button type="button" variant="secondary" onClick={addRecipient} disabled={sendingNotification}>+ Add Recipient</Button>
              </div>
            )}

            {error && <div className="error-message">{error}</div>}
            <div className="form-footer">
              <Button type="submit" variant="primary" disabled={sendingNotification || loadingApps || loadingTemplates}>Send Notification</Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SendNotification;
