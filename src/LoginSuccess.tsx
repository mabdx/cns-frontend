import { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

const LoginSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get('token');
    if (token) {
      localStorage.setItem('authToken', token);
      navigate('/');
    } else {
      // Handle cases where the token is missing
      navigate('/login-failed');
    }
  }, [searchParams, navigate]);

  return <div>Loading...</div>;
};

export default LoginSuccess;
