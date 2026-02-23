import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import BackButton from '../components/BackButton';
import Modal from '../components/Modal';
import './RegisterApp.css';

const RegisterApp = () => {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isUnsavedModalOpen, setIsUnsavedModalOpen] = useState(false);
  const navigate = useNavigate();

  const API_BASE_URL = 'http://localhost:8080/api';
  const token = localStorage.getItem('authToken');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setLoading(true);
      setError(null);
      
      const res = await fetch(`${API_BASE_URL}/apps/register`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name })
      });

      const data = await res.json();

      if (!res.ok) {
        let errorMessage = data.message || data.error || 'Failed to register application';
        
        // If there are detailed validation errors (common in Spring Boot @Valid responses)
        if (data.details && typeof data.details === 'object') {
           // Extracting messages from the 'details' map used by our backend GlobalExceptionHandler
           errorMessage = Object.values(data.details).join(', ');
        } else if (data.errors && Array.isArray(data.errors)) {
          errorMessage = data.errors.map((e: any) => e.defaultMessage || e).join(', ');
        } else if (data.errors && typeof data.errors === 'object') {
           errorMessage = Object.values(data.errors).join(', ');
        }
        
        throw new Error(errorMessage);
      }

      // Show Success Modal instead of redirecting immediately
      setIsSuccessModalOpen(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (name.trim()) {
      setIsUnsavedModalOpen(true);
    } else {
      navigate(-1);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="applications-container">
        <Modal 
          isOpen={isSuccessModalOpen}
          onClose={() => navigate('/')}
          title="Success!"
          message={`Application "${name}" has been successfully registered.`}
          onConfirm={() => navigate('/')}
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
            <h1>Register New App</h1>
          </div>
        </header>

        <div className="form-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="appName">Application Name</label>
              <input
                id="appName"
                type="text"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="form-input"
                autoFocus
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
                disabled={loading || !name.trim()}
              >
                {loading ? 'Registering...' : 'Save App'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RegisterApp;
