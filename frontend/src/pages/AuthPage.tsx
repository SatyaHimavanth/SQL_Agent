import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Terminal, ArrowRight, Loader2 } from 'lucide-react';
import { authAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';

const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('error');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setToken } = useAuth();
  const { theme } = useTheme();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (isLogin) {
        const response = await authAPI.login({ user_name: username, password });
        if (response.data.data.auth_token) {
          setToken(response.data.data.auth_token, username);
          setMessageType('success');
          setMessage('Login successful! Redirecting...');
          setTimeout(() => navigate('/'), 1000);
        } else {
          setMessageType('error');
          setMessage(response.data.message);
        }
      } else {
        await authAPI.register({ user_name: username, password });
        setMessageType('success');
        setMessage('Registration successful! Please login.');
        setTimeout(() => setIsLogin(true), 1500);
        setUsername('');
        setPassword('');
      }
    } catch (error) {
      setMessageType('error');
      const errMsg = (error as any).response?.data?.message || 'An error occurred';
      setMessage(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        backgroundColor: theme === 'dark' ? '#1a1a1a' : '#ffffff'
      }}
    >
      <div style={{ width: '100%', maxWidth: '400px' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: '#10a37f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px auto'
            }}
          >
            <Terminal size={28} style={{ color: 'white' }} />
          </div>
          <h1 style={{ 
            fontSize: '24px', 
            fontWeight: '600', 
            color: theme === 'dark' ? '#ececec' : '#111827', 
            marginBottom: '8px' 
          }}>
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h1>
          <p style={{ 
            fontSize: '14px', 
            color: theme === 'dark' ? '#8e8e8e' : '#9ca3af' 
          }}>
            {isLogin ? 'Sign in to continue to SQL Agent' : 'Get started with SQL Agent'}
          </p>
        </div>

        {/* Form Card */}
        <div
          style={{
            backgroundColor: theme === 'dark' ? '#2f2f2f' : '#f9fafb',
            borderRadius: '12px',
            padding: '24px',
            border: `1px solid ${theme === 'dark' ? '#424242' : '#e5e7eb'}`
          }}
        >
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#b4b4b4', marginBottom: '8px' }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                disabled={loading}
                required
                className="form-input"
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#b4b4b4', marginBottom: '8px' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={loading}
                required
                className="form-input"
              />
            </div>

            {message && (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  marginBottom: '16px',
                  backgroundColor: messageType === 'success' ? 'rgba(16, 163, 127, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  color: messageType === 'success' ? '#10a37f' : '#ef4444',
                  border: `1px solid ${messageType === 'success' ? 'rgba(16, 163, 127, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                }}
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  {isLogin ? 'Continue' : 'Sign up'}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Toggle */}
          <div style={{ marginTop: '24px', textAlign: 'center', paddingTop: '16px', borderTop: '1px solid #424242' }}>
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setMessage('');
              }}
              style={{
                fontSize: '14px',
                color: '#8e8e8e',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <span style={{ color: '#10a37f' }}>
                {isLogin ? 'Sign up' : 'Log in'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
