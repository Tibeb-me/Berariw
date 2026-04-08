import React, { useState, useEffect } from 'react';
import { getImageUrl, isCar, isHouse, isOthers, formatPrice, formatBalance, getPropertyTypeLabel, getAdTypeLabel } from './accountapi.jsx';
import { ProfileAvatar } from './accountmodal.jsx';

// Image With Fallback Component
export const ImageWithFallback = React.memo(function ImageWithFallback({ src, alt, className, onLoad, onError }) {
  const [imgSrc, setImgSrc] = useState(src);
  const [hasError, setHasError] = useState(false);
  
  useEffect(() => {
    setImgSrc(src);
    setHasError(false);
  }, [src]);
  
  if (hasError || !src) {
    return (
      <div className={`no-image ${className || ''}`}>
        <div className="no-image-icon">
          {alt?.includes('house') || alt?.toLowerCase().includes('house') ? '🏠' : 
           alt?.includes('car') || alt?.toLowerCase().includes('car') ? '🚗' : '📦'}
        </div>
      </div>
    );
  }
  
  return (
    <img 
      src={imgSrc}
      alt={alt}
      className={className}
      onError={(e) => {
        setHasError(true);
        if (onError) onError(e);
      }}
      onLoad={onLoad}
    />
  );
});

export const AccountHeader = React.memo(function AccountHeader({
  userProfile,
  language,
  handleLanguageChange,
  formatBalance,
  getUserBalance,
  t,
  setShowEditProfileModal  // ADD THIS PROP
}) {
  return (
    <div className="account-header">
      {/* Top blue bar with ACCOUNT title and balance */}
      <div className="header-bar">
        <h2 className="header-title">ACCOUNT</h2>
        <div className="balance-chip">
          <strong>{formatBalance(getUserBalance())}</strong>
        </div>
      </div>

      {/* White profile section */}
      <div className="profile-section">
        {/* Make avatar clickable */}
        <div 
          className="avatar-circle clickable"
          onClick={() => setShowEditProfileModal(true)}
          style={{ cursor: 'pointer' }}
        >
          <ProfileAvatar profile={userProfile} size="large" />
        </div>

        <h3 className="profile-username">{userProfile?.username || "User"}</h3>

        {/* Optional: Add edit text below username */}
        <button 
          onClick={() => setShowEditProfileModal(true)}
          className="edit-profile-text-btn"
          style={{
            background: 'none',
            border: 'none',
            color: '#4A90E2',
            cursor: 'pointer',
            fontSize: '12px',
            marginTop: '4px',
            marginBottom: '8px'
          }}
        >
          {t('editProfile', 'Edit Profile')}
        </button>

        <div className="lang-inline">
          <span className="lang-label">
            {language === "en" ? "English" : "አማርኛ"}
          </span>
          <label className="lang-switch">
            <input
              type="checkbox"
              checked={language === "en"}
              onChange={(e) => {
                const newLang = e.target.checked ? "en" : "am";
                handleLanguageChange(newLang);
              }}
            />
            <span className="lang-slider"></span>
          </label>
        </div>
      </div>
    </div>
  );
});

// My Ads Section Component
export const MyAdsSection = React.memo(function MyAdsSection({
  userListings,
  t,
  navigate,
  getImageUrl,
  isCar,
  isHouse,
  isOthers,
  formatPrice,
  getAdTypeLabel,
  getPropertyTypeLabel,
  toggleActionsMenu,
  showActionsMenu,
  handleOpenEditPage,
  handleOpenDeleteModal
}) {
  if (userListings.length === 0) {
    return (
      <div className="my-ads-section">
        <div className="section-header">
          <h2>{t('myAds', 'My Ads')}</h2>
        </div>
        <div className="no-ads">
          <div className="no-ads-icon">🚗🏠📦</div>
          <h3>{t('noAds', 'No Ads Posted')}</h3>
          <p>{t('noAdsDesc', 'You haven\'t posted any ads yet')}</p>
          <button 
            onClick={() => navigate('/post')}
            className="post-first-ad-btn"
          >
            {t('postFirstAd', 'Post Your First Ad')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="my-ads-section">
      <div className="section-header">
        <h2>{t('myAds', 'My Ads')}</h2>
      </div>
      <div className="ads-list">
        {userListings.map(listing => (
          <AdItem
            key={listing.id}
            listing={listing}
            getImageUrl={getImageUrl}
            isCar={isCar}
            isHouse={isHouse}
            isOthers={isOthers}
            formatPrice={formatPrice}
            getAdTypeLabel={getAdTypeLabel}
            getPropertyTypeLabel={getPropertyTypeLabel}
            toggleActionsMenu={toggleActionsMenu}
            showActionsMenu={showActionsMenu}
            handleOpenEditPage={handleOpenEditPage}
            handleOpenDeleteModal={handleOpenDeleteModal}
            t={t}
          />
        ))}
      </div>
    </div>
  );
});

// Ad Item Component
export const AdItem = React.memo(function AdItem({
  listing,
  getImageUrl,
  isCar,
  isHouse,
  isOthers,
  formatPrice,
  getAdTypeLabel,
  getPropertyTypeLabel,
  toggleActionsMenu,
  showActionsMenu,
  handleOpenEditPage,
  handleOpenDeleteModal,
  t
}) {
  const getListingIcon = () => {
    if (isCar(listing)) return '🚗';
    if (isHouse(listing)) return '🏠';
    if (isOthers(listing)) return '📦';
    return '📋';
  };

  const getListingTitle = () => {
    if (isCar(listing)) {
      return `${listing.make || ''} ${listing.model || ''} ${listing.year ? `(${listing.year})` : ''}`.trim();
    }
    if (isHouse(listing)) {
      const type = getPropertyTypeLabel(listing);
      const details = [];
      if (listing.bedrooms) details.push(`${listing.bedrooms} BR`);
      if (listing.area) details.push(`${listing.area} sq ft`);
      const detailsStr = details.length > 0 ? ` • ${details.join(' • ')}` : '';
      return `${type}${detailsStr}`;
    }
    if (isOthers(listing)) {
      return listing.title || listing.sub_category || 'Item';
    }
    return 'Listing';
  };

  return (
    <div className="ad-item">
      <div className="ad-content">
        <div className="ad-image">
          {listing.photos && listing.photos.length > 0 && listing.photos[0] ? (
            <ImageWithFallback 
              src={getImageUrl(listing.photos[0])}
              alt={getListingTitle()}
            />
          ) : (
            <div className="no-image">
              <div className="no-image-icon">{getListingIcon()}</div>
            </div>
          )}
        </div>
        
        <div className="ad-info">
          <div className="ad-price-status">
            <span className="ad-price">{formatPrice(listing.price)}</span>
            <span className="ad-status">
              {getAdTypeLabel(listing.ad_type)}
            </span>
          </div>
          
          <div className="ad-views">
            <span className="views-count">{listing.views || 0} {t('views', 'Views')}</span>
            <span className={`ad-active ${listing.status === 'active' || listing.status === 'available' ? 'active' : 'inactive'}`}>
              {listing.status === 'active' || listing.status === 'available' 
                ? t('active', 'Active')
                : listing.status === 'sold'
                ? t('sold', 'Sold')
                : t('pending', 'Pending')
              }
            </span>
          </div>
          
          <h3 className="ad-title">{getListingTitle()}</h3>
          
          <div className="ad-location">
            📍 {listing.location || 'Location not specified'}
          </div>

          {/* Show additional details for specific categories */}
          {isCar(listing) && (
            <div className="ad-details">
              {listing.mileage && <span>⚡ {listing.mileage} km</span>}
              {listing.fuel_type && <span>⛽ {listing.fuel_type}</span>}
            </div>
          )}
          
          {isHouse(listing) && (
            <div className="ad-details">
              {listing.bathrooms && <span>🛁 {listing.bathrooms} Bath</span>}
              {listing.furnished && <span>🛋️ Furnished</span>}
            </div>
          )}
          
          {isOthers(listing) && (
            <div className="ad-details">
              {listing.main_category && <span>📋 {listing.main_category}</span>}
              {listing.sub_category && <span>🔖 {listing.sub_category}</span>}
            </div>
          )}
        </div>
        
        <div className="ad-actions-menu">
          <button 
            className="ad-actions-menu-btn"
            onClick={() => toggleActionsMenu(listing.id)}
            aria-label="Actions"
          >
            ⋮
          </button>
          
          {showActionsMenu === listing.id && (
            <div className="ad-actions-popup">
              <button 
                onClick={() => handleOpenEditPage(listing)}
                className="edit-ad-btn"
              >
                <span>✏️</span> {t('edit', 'Edit')}
              </button>
              <button 
                onClick={() => handleOpenDeleteModal(listing)}
                className="delete-ad-btn"
              >
                <span>🗑️</span> {t('delete', 'Delete')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

// Dashboard Footer Component
export const DashboardFooter = React.memo(function DashboardFooter({
  navItems,
  activeTab,
  handleNavClick
}) {
  return (
    <footer className="dash-dashboard-footer">
      <div className="dash-nav-tabs">
        {navItems.map(item => (
          <button
            key={item.id}
            type="button"
            className={`dash-nav-tab ${activeTab === item.id ? 'dash-active' : ''}`}
            onClick={(e) => handleNavClick(item.id, e)}
          >
            <span className="dash-nav-icon">{item.icon}</span>
            <span className="dash-nav-label">{item.label}</span>
            {item.showCount && item.count > 0 && (
              <span className="dash-unread-messages-badge">{item.count}</span>
            )}
          </button>
        ))}
      </div>
    </footer>
  );
});

// Loading Component
export const AccountLoading = React.memo(function AccountLoading({ t }) {
  return (
    <div className="account-container">
      <div className="account-content-wrapper">
        <div className="account-loading">
          <div className="spinner"></div>
          <p>{t('loadingAccount', 'Loading account information...')}</p>
        </div>
      </div>
    </div>
  );
});

// Message Component
export const MessageAlert = React.memo(function MessageAlert({ message }) {
  if (!message || !message.text) return null;
  
  return (
    <div className={`message-alert ${message.type}`}>
      {message.text}
    </div>
  );
});

// ============================================
// Edit Page Layout Components
// ============================================

// Edit Page Layout
export const EditPageLayout = React.memo(function EditPageLayout({ 
  children, 
  title, 
  onBack, 
  message,
  isLoading 
}) {
  return (
    <div className="am-page-container">
      <div className="am-page-header">
        <button onClick={onBack} className="am-back-btn" disabled={isLoading}>
          ← Back to Account
        </button>
        <h1>{title}</h1>
      </div>

      {message?.text && (
        <div className={`am-message ${message.type}`}>
          {message.text}
        </div>
      )}

      {children}
    </div>
  );
});

// Image Upload Grid Component
export const ImageUploadGrid = React.memo(function ImageUploadGrid({
  images,
  onRemove,
  onUpload,
  uploading,
  maxTotal = 10,
  minRequired = 3,
  t
}) {
  const fileInputRef = React.useRef(null);
  const imagesNeeded = Math.max(0, minRequired - images.length);

  return (
    <div className="am-image-management-section">
      <h4>
        Listing Images {images.length < minRequired && '*'} 
        <span className="am-image-count">({images.length}/{maxTotal})</span>
      </h4>
      
      {images.length < minRequired && (
        <div className="am-image-count-warning">
          ⚠️ Need {imagesNeeded} more image{imagesNeeded > 1 ? 's' : ''}
        </div>
      )}
      
      <div className="am-images-grid">
        {images.map((image, index) => (
          <div key={image.id || index} className="am-image-item">
            <img src={image.preview || image.url} alt={`Listing ${index + 1}`} />
            <button 
              type="button"
              onClick={() => onRemove(index, image.isNew)}
              className="am-remove-image-btn"
              disabled={uploading}
            >
              ×
            </button>
          </div>
        ))}
        
        {images.length < maxTotal && (
          <div 
            className={`am-upload-placeholder ${uploading ? 'am-disabled' : ''}`}
            onClick={() => !uploading && fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={onUpload}
              accept="image/*"
              multiple
              hidden
              disabled={uploading}
            />
            <span>{uploading ? '⏳' : '+'}</span>
            <p>{uploading ? 'Uploading...' : 'Add Image'}</p>
          </div>
        )}
      </div>
      
      {uploading && (
        <div className="am-uploading-indicator">
          <div className="am-spinner-small"></div>
          <span>Uploading images...</span>
        </div>
      )}
    </div>
  );
});

// Form Actions Component
export const FormActions = React.memo(function FormActions({
  onCancel,
  onSubmit,
  isSubmitting,
  submitText = 'Save Changes',
  cancelText = 'Cancel'
}) {
  return (
    <div className="am-form-actions">
      <button 
        type="button" 
        onClick={onCancel} 
        className="am-cancel-btn"
        disabled={isSubmitting}
      >
        {cancelText}
      </button>
      <button 
        type="submit" 
        onClick={onSubmit}
        className="am-save-btn" 
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Saving...' : submitText}
      </button>
    </div>
  );
});