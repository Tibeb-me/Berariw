// Login.jsx - Fully Scoped, Collision-Free
import React, { useState, useEffect, useContext, useCallback, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import './login.css';

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [translations, setTranslations] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const identifierInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  // Load translations
  useEffect(() => {
    const lang = localStorage.getItem('preferredLanguage') || 'en';
    fetch(`https://berariw.negattech.com/language/lang-${lang}.php`, { cache: 'force-cache' })
      .then(res => res.ok ? res.text() : null)
      .then(text => {
        try { if (text) setTranslations(JSON.parse(text)); } catch { setTranslations({}); }
      })
      .catch(() => setTranslations({}));
  }, []);

  // Auto-focus identifier input
  useEffect(() => {
    setTimeout(() => identifierInputRef.current?.focus(), 300);
  }, []);

  const t = (key, fallback) => translations[key] || fallback || key;

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (window.navigator?.vibrate) window.navigator.vibrate(10);

    try {
      const res = await fetch('https://berariw.negattech.com/api/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (data.success) {
        login(data.user);
        navigate(data.user.role === 'admin' ? '/admin/payments' : '/dashboard');
      } else {
        setError(data.message || t('loginError', 'Login failed'));
      }
    } catch {
      setError(t('loginFailed', 'Login failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [identifier, password, login, navigate]);

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
    if (window.navigator?.vibrate) window.navigator.vibrate(5);
  };

  return (
    <div className="brw-login-container">
      <div className="brw-login-decoration">
        <div className="brw-circle brw-circle-1"></div>
        <div className="brw-circle brw-circle-2"></div>
        <div className="brw-circle brw-circle-3"></div>
      </div>

      <div className={`brw-login-card ${error ? 'brw-shake' : ''}`}>
        {/* Header */}
        <div className="brw-login-header">
          <div className="brw-logo-wrapper">
            <div className="brw-logo-glow"></div>
            <div className="brw-logo">🔐</div>
          </div>
          <h1 className="brw-app-name">{t('appName', 'Berariw')}</h1>
          <h2 className="brw-login-title">{t('welcomeBack', 'Welcome Back!')}</h2>
          <p className="brw-login-subtitle">{t('signInToContinue', 'Sign in to continue')}</p>
        </div>

        {/* Form */}
        <form className="brw-login-form" onSubmit={handleSubmit} noValidate>

          {/* Identifier */}
          <div className="brw-input-group">
            <div className="brw-input-icon">📱</div>
            <div className="brw-input-field-wrapper">
              <input
                ref={identifierInputRef}
                type="text"
                className={`brw-form-input ${identifier ? 'brw-filled' : ''}`}
                placeholder=" "
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={loading}
                autoComplete="username"
                required
              />
              <label className="brw-input-label">{t('phoneOrEmail', 'Phone or Email')}</label>
            </div>
          </div>

          {/* Password */}
          <div className="brw-input-group">
            <div className="brw-input-icon">🔒</div>
            <div className="brw-input-field-wrapper">
              <input
                ref={passwordInputRef}
                type={showPassword ? 'text' : 'password'}
                className={`brw-form-input ${password ? 'brw-filled' : ''}`}
                placeholder=" "
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete="current-password"
                required
              />
              <label className="brw-input-label">{t('password', 'Password')}</label>
              <button
                type="button"
                className="brw-password-toggle"
                onClick={togglePasswordVisibility}
                tabIndex="-1"
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
          </div>


          {/* Error */}
          {error && (
            <div className="brw-error-message">
              <span className="brw-error-icon">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className={`brw-login-button ${loading ? 'brw-loading' : ''}`}
            disabled={loading}
          >
            {loading ? t('signingIn', 'Signing In...') : t('signIn', 'Sign In')}
          </button>

          {/* Divider */}
          <div className="brw-divider">
            <span className="brw-divider-line"></span>
            <span className="brw-divider-text">{t('or', 'OR')}</span>
            <span className="brw-divider-line"></span>
          </div>

          {/* Signup */}
          <Link to="/signup" className="brw-create-account-button">
            {t('createAccount', 'Create New Account')}
          </Link>
        </form>

       
      </div>
    </div>
  );
};

export default Login;
