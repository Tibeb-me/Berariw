// Signup.jsx - Fully Scoped (Amharic + Spaces Supported)
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';
import { useNavigate, Link } from 'react-router-dom';
import './signup.css';

const Signup = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    phone: '',
    user_type: 'buyer',
    password: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [translations, setTranslations] = useState({});
  const [loadingTranslations, setLoadingTranslations] = useState(false);

  // Load translations
  useEffect(() => {
    const lang = localStorage.getItem('preferredLanguage') || 'en';

    const loadTranslations = async () => {
      setLoadingTranslations(true);
      try {
        const res = await fetch(`https://berariw.negattech.com/language/lang-${lang}.php`);
        if (!res.ok) throw new Error('Failed to load translations');

        const text = await res.text();
        try {
          setTranslations(JSON.parse(text));
        } catch {
          setTranslations({});
        }

        localStorage.setItem('preferredLanguage', lang);
      } catch {
        setTranslations({});
      } finally {
        setLoadingTranslations(false);
      }
    };

    loadTranslations();
  }, []);

  const t = (key, fallback = '') => {
    if (loadingTranslations) return fallback || key;
    return translations[key] || fallback || key;
  };

  // Validation
  const validateForm = () => {
    const errors = {};
    const username = formData.username.trim();

    // ✅ Username validation (Amharic + English + spaces only)
    if (!username) {
      errors.username = t('usernameRequired', 'Username required');
    } else if (!/^[\p{L} ]+$/u.test(username)) {
      errors.username = t(
        'usernameInvalid',
        'Username can only contain letters and spaces'
      );
    }

    // Phone validation (Ethiopian format)
    if (!formData.phone.trim()) {
      errors.phone = t('phoneRequired', 'Phone required');
    } else if (!/^(09|07)[0-9]{8}$/.test(formData.phone)) {
      errors.phone = t(
        'invalidPhone',
        'Phone must start with 09 or 07 and be 10 digits'
      );
    }

    // Password validation
    if (!formData.password) {
      errors.password = t('passwordRequired', 'Password required');
    } else if (formData.password.length < 6) {
      errors.password = t(
        'passwordMinLength',
        'Password must be at least 6 characters'
      );
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    if (formErrors[name]) {
      setFormErrors((prev) => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      setError(t('fixErrors', 'Please fix the errors below'));
      return;
    }

    setLoading(true);

    try {
      const cleanedData = {
        ...formData,
        username: formData.username.trim() // only trim start/end
      };

      const res = await fetch('https://berariw.negattech.com/api/signup.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanedData)
      });

      const data = await res.json();

      if (data.success) {
        login(data.user);
        navigate('/dashboard');
      } else {
        setError(data.message || t('registrationError', 'Registration failed'));
      }
    } catch {
      setError(
        t('registrationFailed', 'Registration failed. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  if (loadingTranslations) {
    return (
      <div className="brw-signup-page">
        <div className="brw-signup-container">
          <div className="brw-signup-card">
            <div className="brw-loading-text">
              {t('loading', 'Loading...')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="brw-signup-page">
      <div className="brw-signup-container">
        <div className="brw-signup-card">
          <div className="brw-signup-header">
            <div className="brw-signup-logo">🔑</div>
            <h1 className="brw-signup-title">
              {t('createYourAccount', 'Create Your Account')}
            </h1>
            <p className="brw-signup-subtitle">
              {t('alreadyHaveAccount', 'Already have an account?')}{' '}
              <Link to="/login" className="brw-login-link">
                {t('signInLink', 'Sign In')}
              </Link>
            </p>
          </div>

          <form
            className="brw-signup-form"
            onSubmit={handleSubmit}
            noValidate
          >
            {/* Username */}
            <div className="brw-form-group">
              <label>
                {t('fullName', 'Full Name')}
                <span className="brw-required"> *</span>
              </label>
              <input
                type="text"
                name="username"
                className={`brw-form-input ${
                  formErrors.username ? 'brw-error' : ''
                }`}
                value={formData.username}
                onChange={handleChange}
                placeholder={t(
                  'fullNamePlaceholder',
                  'e.g., daniel'
                )}
                disabled={loading}
                required
              />
              {formErrors.username && (
                <div className="brw-error-message-field">
                  {formErrors.username}
                </div>
              )}
            </div>

            {/* Phone */}
            <div className="brw-form-group">
              <label>
                {t('phoneNumber', 'Phone Number')}
                <span className="brw-required"> *</span>
              </label>
              <input
                type="tel"
                name="phone"
                className={`brw-form-input ${
                  formErrors.phone ? 'brw-error' : ''
                }`}
                value={formData.phone}
                onChange={handleChange}
                placeholder={t('phonePlaceholder', 'e.g., 0912345678')}
                disabled={loading}
                required
                maxLength="10"
              />
              {formErrors.phone && (
                <div className="brw-error-message-field">
                  {formErrors.phone}
                </div>
              )}
            </div>

            {/* Password */}
            <div className="brw-form-group">
              <label>
                {t('password', 'Password')}
                <span className="brw-required"> *</span>
              </label>
              <div className="brw-password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  className={`brw-form-input brw-password-input ${
                    formErrors.password ? 'brw-error' : ''
                  }`}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  disabled={loading}
                  required
                  minLength="6"
                />
                <button
                  type="button"
                  className="brw-password-toggle"
                  onClick={togglePasswordVisibility}
                  tabIndex="-1"
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {formErrors.password && (
                <div className="brw-error-message-field">
                  {formErrors.password}
                </div>
              )}
            </div>

            {error && (
              <div className="brw-error-message-main">{error}</div>
            )}

            <button
              type="submit"
              className="brw-submit-button"
              disabled={loading}
            >
              {loading
                ? t('creatingAccount', 'Creating account...')
                : t('signUp', 'Sign Up')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Signup;
