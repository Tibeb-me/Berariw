import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const DashHeader = React.memo(function DashHeader({
  searchTerm,
  onSearch,
  user,
  t,
  searchInputRef,
  onSupportClick,
  supportUnreadCount = 0
}) {
  const navigate = useNavigate();
  const localInputRef = useRef(null);
  
  const inputRef = searchInputRef || localInputRef;

  const handleSearchChange = (e) => {
    onSearch(e);
  };

  const handleSearchFocus = () => {
    inputRef.current?.focus();
  };

  const handleLogin = () => navigate('/login');
  const handleSignup = () => navigate('/signup');

  return (
    <header className="dash-dashboard-header">
      <div className="dash-header-content">
        <div className="dash-search-bar">
          <input
            ref={inputRef}
            type="text"
            placeholder={t('searchPlaceholder', 'Search listings...')}
            className="dash-header-search-input"
            defaultValue={searchTerm}
            onChange={handleSearchChange}
            aria-label={t('searchPlaceholder', 'Search listings...')}
          />
          <button 
            type="button" 
            className="dash-header-search-btn"
            onClick={handleSearchFocus}
            aria-label="Search"
          >
            <i className="fas fa-search dash-search-icon"></i>
          </button>
        </div>
        
        <div className="dash-header-right">
          {user ? (
            <div className="dash-header-actions">
              {/* SUPPORT BUTTON WITH RED BADGE */}
              <button 
                type="button"
                onClick={onSupportClick} 
                className="dash-header-support-btn"
                aria-label={t('support', 'Support')}
              >
                <span className="dash-support-icon">🎧</span>
                <span className="dash-support-text">{t('support', 'Support')}</span>
                {supportUnreadCount > 0 && (
                  <span className="dash-support-badge">
                    {supportUnreadCount > 99 ? '99+' : supportUnreadCount}
                  </span>
                )}
              </button>
            </div>
          ) : (
            <div className="dash-auth-buttons-header">
              <button 
                type="button"
                onClick={handleLogin} 
                className="dash-login-header-btn"
              >
                {t('login', 'Login')}
              </button>
              <button 
                type="button"
                onClick={handleSignup} 
                className="dash-signup-header-btn"
              >
                {t('signUp', 'Sign Up')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
});

export default DashHeader;