import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { auth as authApi } from '../api/client';
import './Landing.css';

export default function Landing() {
  const navigate = useNavigate();
  const { login, isLoggedIn } = useAuth();
  const { theme, toggle } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isLoggedIn) navigate('/dashboard', { replace: true });
  }, [isLoggedIn, navigate]);

  const handleGoogleSuccess = async (credentialResponse) => {
    const idToken = credentialResponse?.credential;
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const res = await authApi.google(idToken);
      login(res.token, res.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="landing">
      <button type="button" className="theme-toggle" onClick={toggle} aria-label="Toggle theme">
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>
      <div className="landing-hero">
        <h1 className="landing-title">
          <span className="title-yellow">Smart</span>{' '}
          <span className="title-red">Bookmark</span>{' '}
          <span className="title-white">Saver</span>
        </h1>
        <p className="landing-subtitle">Save links in one place. Pin favorites. Stay in sync across tabs.</p>
        <div className="landing-cta">
          <div className="google-btn-wrap">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => { setError('Google sign-in failed.'); setLoading(false); }}
              useOneTap={false}
              theme={theme === 'dark' ? 'filled_black' : 'outline'}
              size="large"
              text="continue_with"
              shape="pill"
            />
          </div>
          {loading && <p className="landing-loading">Signing in…</p>}
          {error && <p className="landing-error">{error}</p>}
        </div>
      </div>
      <div className="landing-features">
        <div className="feature-card">
          <span className="feature-icon">📌</span>
          <h3>Pin up to 3</h3>
          <p>Keep your top links at the top.</p>
        </div>
        <div className="feature-card">
          <span className="feature-icon">⚡</span>
          <h3>Real-time sync</h3>
          <p>Add in one tab, see it everywhere.</p>
        </div>
        <div className="feature-card">
          <span className="feature-icon">🔒</span>
          <h3>Private</h3>
          <p>Your bookmarks are only yours.</p>
        </div>
      </div>
    </div>
  );
}
