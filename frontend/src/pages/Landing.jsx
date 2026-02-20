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
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [signupEmail, setSignupEmail] = useState('');

  const [loginForm, setLoginForm] = useState({ emailOrUsername: '', password: '' });
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    username: '',
    password: '',
  });
  const [otp, setOtp] = useState('');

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

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login(loginForm.emailOrUsername, loginForm.password);
      login(res.token, res.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.signup({
        name: signupForm.name,
        email: signupForm.email,
        username: signupForm.username,
        password: signupForm.password,
      });
      setSignupEmail(signupForm.email.trim());
      setOtpStep(true);
      setOtp('');
      setError('');
    } catch (err) {
      setError(err.message || 'Sign up failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyOtp(signupEmail, otp);
      login(res.token, res.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const backFromOtp = () => {
    setOtpStep(false);
    setOtp('');
    setError('');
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
          {!otpStep ? (
            <>
              <div className="auth-tabs">
                <button
                  type="button"
                  className={tab === 'login' ? 'auth-tab active' : 'auth-tab'}
                  onClick={() => { setTab('login'); setError(''); }}
                >
                  Login
                </button>
                <button
                  type="button"
                  className={tab === 'signup' ? 'auth-tab active' : 'auth-tab'}
                  onClick={() => { setTab('signup'); setError(''); }}
                >
                  Sign up
                </button>
              </div>

              {tab === 'login' && (
                <form className="auth-form" onSubmit={handleLogin}>
                  <input
                    type="text"
                    placeholder="Email or username"
                    value={loginForm.emailOrUsername}
                    onChange={(e) => setLoginForm((p) => ({ ...p, emailOrUsername: e.target.value }))}
                    required
                    autoComplete="username"
                  />
                  <input
                    type="password"
                    placeholder="Password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                    required
                    autoComplete="current-password"
                  />
                  <button type="submit" className="auth-submit" disabled={loading}>
                    {loading ? 'Signing in…' : 'Login'}
                  </button>
                </form>
              )}

              {tab === 'signup' && (
                <form className="auth-form" onSubmit={handleSignup}>
                  <input
                    type="text"
                    placeholder="Name"
                    value={signupForm.name}
                    onChange={(e) => setSignupForm((p) => ({ ...p, name: e.target.value }))}
                    required
                    autoComplete="name"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={signupForm.email}
                    onChange={(e) => setSignupForm((p) => ({ ...p, email: e.target.value }))}
                    required
                    autoComplete="email"
                  />
                  <input
                    type="text"
                    placeholder="Username"
                    value={signupForm.username}
                    onChange={(e) => setSignupForm((p) => ({ ...p, username: e.target.value }))}
                    required
                    autoComplete="username"
                  />
                  <input
                    type="password"
                    placeholder="Password (min 6 characters)"
                    value={signupForm.password}
                    onChange={(e) => setSignupForm((p) => ({ ...p, password: e.target.value }))}
                    required
                    minLength={6}
                    autoComplete="new-password"
                  />
                  <button type="submit" className="auth-submit" disabled={loading}>
                    {loading ? 'Sending OTP…' : 'Sign up (send OTP)'}
                  </button>
                </form>
              )}

              <div className="auth-divider">or continue with</div>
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
            </>
          ) : (
            <form className="auth-form otp-form" onSubmit={handleVerifyOtp}>
              <p className="otp-hint">We sent a 6-digit code to <strong>{signupEmail}</strong>. Enter it below.</p>
              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                required
                autoComplete="one-time-code"
              />
              <button type="submit" className="auth-submit" disabled={loading || otp.length !== 6}>
                {loading ? 'Verifying…' : 'Verify & sign in'}
              </button>
              <button type="button" className="auth-back" onClick={backFromOtp}>
                Back
              </button>
            </form>
          )}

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
