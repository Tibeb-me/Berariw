import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ImageWithFallback } from './renderaccount.jsx';
import { 
  FUEL_TYPES, 
  TRANSMISSION_TYPES, 
  HOUSE_TYPES, 
  FURNISHED_OPTIONS,
  IMAGE_LIMITS 
} from './constants.jsx';
import { 
  getImageUrl, 
  extractFilename, 
  shouldFilterImage,
  handlePageUpdateListing,
  processExistingImages
} from './accountapi.jsx';

// ============================================
// HELPER FUNCTIONS (from post forms)
// ============================================

const formatNumberWithCommas = (value) => {
  if (!value) return '';
  const number = value.toString().replace(/,/g, '').replace(/[^\d.]/g, '');
  if (!number) return '';
  const parts = number.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
};

const parseFormattedNumber = (value) => {
  if (!value) return '';
  return value.toString().replace(/,/g, '');
};

// ============================================
// SHARED COMPONENTS
// ============================================

// Profile Avatar Component
export const ProfileAvatar = React.memo(function ProfileAvatar({ profile, size = 'medium', className = '' }) {
  const [hasError, setHasError] = useState(false);
  
  const getImageUrlLocal = (photoUrl) => {
    if (!photoUrl) return null;
    if (photoUrl.startsWith('http')) return photoUrl;
    const filename = typeof photoUrl === 'string' ? photoUrl.split('/').pop() : photoUrl;
    return `https://berariw.negattech.com/uploads/${filename}`;
  };
  
  if (hasError || !profile?.profile_pic) {
    return (
      <div className={`am-default-avatar ${size} ${className}`}>
        {profile?.username?.charAt(0)?.toUpperCase() || 'U'}
      </div>
    );
  }
  
  return (
    <img 
      src={getImageUrlLocal(profile.profile_pic)} 
      alt={profile?.username || 'User'}
      className={`am-profile-avatar ${size} ${className}`}
      onError={() => setHasError(true)}
    />
  );
});

// ============================================
// EDIT CAR PAGE - With wanted ad support (no images for wanted)
// ============================================
export const EditCarPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { listing, userId, language } = location.state || {};
  
  const [translations, setTranslations] = useState({});
  const [loadingTranslations, setLoadingTranslations] = useState(false);
  
  // Translation function
  const t = useCallback((key, defaultValue = '') => {
    if (translations[key]) return translations[key];
    return defaultValue || key;
  }, [translations]);

  // Load translations
  useEffect(() => {
    const loadTranslations = async () => {
      if (!language) return;
      setLoadingTranslations(true);
      try {
        const response = await fetch(`https://berariw.negattech.com/language/lang-${language}.php`);
        const data = await response.json();
        setTranslations(data);
      } catch (error) {
        console.warn('Failed to load translations');
        setTranslations({});
      } finally {
        setLoadingTranslations(false);
      }
    };
    loadTranslations();
  }, [language]);
  
  // State for formatted display values
  const [formattedPrice, setFormattedPrice] = useState('');
  const [formattedMileage, setFormattedMileage] = useState('');
  const [formattedCommissionFixed, setFormattedCommissionFixed] = useState('');
  
  const [editForm, setEditForm] = useState({
    property_type: 'car',
    make: listing?.make || '',
    model: listing?.model || '',
    year: listing?.year?.toString() || '',
    price: listing?.price?.toString() || '',
    location: listing?.location || '',
    address: listing?.address || '',
    mileage: listing?.mileage?.toString() || '',
    fuel_type: listing?.fuel_type || 'petrol',
    transmission: listing?.transmission || 'manual',
    description: listing?.description || '',
    // Commission fields for agent-sale
    commission_type: listing?.commission_type || '',
    commission_percentage: listing?.commission_percentage?.toString() || '',
    commission_fixed: listing?.commission_fixed?.toString() || '',
    agency_name: listing?.agency_name || '',
    license_number: listing?.license_number || '',
    existingImages: [],
    newImages: [],
    removedImages: []
  });

  // Initialize formatted values from editForm
  useEffect(() => {
    if (editForm.price) {
      setFormattedPrice(formatNumberWithCommas(editForm.price));
    }
    if (editForm.mileage) {
      setFormattedMileage(formatNumberWithCommas(editForm.mileage));
    }
    if (editForm.commission_fixed) {
      setFormattedCommissionFixed(formatNumberWithCommas(editForm.commission_fixed));
    }
  }, [editForm.price, editForm.mileage, editForm.commission_fixed]);

  const [uploadingImages, setUploadingImages] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  // Determine listing types
  const isAgentSale = listing?.ad_type === 'agent-sale' || listing?.is_agent_sale === 1;
  const isWanted = listing?.ad_type === 'wanted' || listing?.is_wanted === 1;

  // Process existing images on mount - ONLY for non-wanted ads
  useEffect(() => {
    if (!isWanted && listing?.photos) {
      const processed = processExistingImages(
        listing.photos,
        getImageUrl,
        extractFilename,
        shouldFilterImage
      );
      setEditForm(prev => ({ ...prev, existingImages: processed }));
    }
    // For wanted ads, ensure no images
  }, [listing, isWanted]);

  // Translate fuel types
  const fuelTypesWithLabels = FUEL_TYPES.map(type => ({
    ...type,
    label: t(type.label, type.label)
  }));
  
  // Translate transmission types
  const transmissionTypesWithLabels = TRANSMISSION_TYPES.map(type => ({
    ...type,
    label: t(type.label, type.label)
  }));

  // Handle price change with formatting
  const handlePriceChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedPrice(formatted);
    setEditForm(prev => ({ ...prev, price: numericValue }));
  };

  // Handle mileage change with formatting
  const handleMileageChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue.replace(/[^\d]/g, '');
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedMileage(formatted);
    setEditForm(prev => ({ ...prev, mileage: numericValue }));
  };

  // Handle commission fixed change with formatting
  const handleCommissionFixedChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedCommissionFixed(formatted);
    setEditForm(prev => ({ ...prev, commission_fixed: numericValue }));
  };

  // Handle commission type change
  const handleCommissionTypeChange = (e) => {
    const commissionType = e.target.value;
    
    const updatedForm = { ...editForm, commission_type: commissionType };
    
    if (commissionType === 'percentage') {
      updatedForm.commission_fixed = '';
      setFormattedCommissionFixed('');
    } else if (commissionType === 'fixed') {
      updatedForm.commission_percentage = '';
    } else if (commissionType === 'negotiable') {
      updatedForm.commission_percentage = '';
      updatedForm.commission_fixed = '';
      setFormattedCommissionFixed('');
    }
    
    setEditForm(updatedForm);
  };

  const handleImageUpload = async (e) => {
    if (isWanted) return; // No images for wanted ads
    
    const files = Array.from(e.target.files);
    if (files.length > IMAGE_LIMITS.maxTotal - editForm.existingImages.length) {
      setMessage({ 
        type: 'error', 
        text: t('maxImagesReached', `Maximum ${IMAGE_LIMITS.maxTotal} images allowed`) 
      });
      return;
    }

    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        setMessage({ type: 'error', text: t('invalidImageType', 'Please upload only image files') });
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: t('imageTooLarge', 'Image size should be less than 5MB') });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setCompressing(true);
    
    const newImagePreviews = validFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      isNew: true,
      id: `new-${Date.now()}-${Math.random()}`,
      filename: file.name
    }));

    setEditForm(prev => ({
      ...prev,
      newImages: [...prev.newImages, ...validFiles],
      existingImages: [...prev.existingImages, ...newImagePreviews]
    }));
    setCompressing(false);
    setMessage({ type: '', text: '' });
  };

  const handleRemoveImage = (index, isNewImage) => {
    if (isWanted) return;
    
    setEditForm(prev => {
      const newExistingImages = [...prev.existingImages];
      const removedImage = newExistingImages[index];
      
      if (isNewImage && removedImage.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(removedImage.preview);
      }
      
      if (isNewImage) {
        const newNewImages = prev.newImages.filter(newImage => {
          if (!removedImage.file || !newImage) return true;
          return newImage.name !== removedImage.file.name;
        });
        
        return {
          ...prev,
          existingImages: newExistingImages.filter((_, i) => i !== index),
          newImages: newNewImages
        };
      } else {
        return {
          ...prev,
          existingImages: newExistingImages.filter((_, i) => i !== index),
          removedImages: [...prev.removedImages, {
            filename: removedImage.filename,
            id: removedImage.id
          }]
        };
      }
    });
  };

  const handleClearAllImages = () => {
    if (isWanted) return;
    
    if (window.confirm(t('confirmClearAll', 'Are you sure you want to remove all images?'))) {
      editForm.existingImages.forEach(image => {
        if (image.isNew && image.preview?.startsWith('blob:')) {
          URL.revokeObjectURL(image.preview);
        }
      });
      
      setEditForm(prev => ({
        ...prev,
        existingImages: [],
        newImages: [],
        removedImages: [...prev.removedImages, ...prev.existingImages.filter(img => !img.isNew).map(img => ({
          filename: img.filename,
          id: img.id
        }))]
      }));
    }
  };

  // Validate form with popup alerts
  const validateForm = (e) => {
    e.preventDefault();
    
    const missingFields = [];
    const invalidFields = [];
    
    // Check required fields
    if (!editForm.make || editForm.make.trim() === '') {
      missingFields.push(t('make', 'Make'));
    }
    
    if (!editForm.model || editForm.model.trim() === '') {
      missingFields.push(t('model', 'Model'));
    }
    
    if (!editForm.year || editForm.year.toString().trim() === '') {
      missingFields.push(t('year', 'Year'));
    }
    
    if (!editForm.price || editForm.price.trim() === '') {
      missingFields.push(isWanted ? t('budget', 'Budget') : t('price', 'Price'));
    }
    
    if (!editForm.address || editForm.address.trim() === '') {
      missingFields.push(t('address', 'Address'));
    }
    
    if (!editForm.fuel_type) {
      missingFields.push(t('fuelType', 'Fuel Type'));
    }
    
    if (!editForm.transmission) {
      missingFields.push(t('transmission', 'Transmission'));
    }
    
    // Check images only for non-wanted ads
    if (!isWanted && editForm.existingImages.length < IMAGE_LIMITS.minRequired) {
      missingFields.push(`${t('carImages', 'Images')} (${t('minimum')} ${IMAGE_LIMITS.minRequired})`);
    }
    
    // For agent sales, check commission fields
    if (isAgentSale) {
      if (!editForm.commission_type) {
        missingFields.push(t('commissionType', 'Commission Type'));
      }
      
      if (editForm.commission_type === 'percentage') {
        if (!editForm.commission_percentage || editForm.commission_percentage.trim() === '') {
          missingFields.push(t('commissionPercentage', 'Commission Percentage'));
        } else {
          const percentageNum = parseFloat(editForm.commission_percentage);
          if (isNaN(percentageNum) || percentageNum < 0 || percentageNum > 100) {
            invalidFields.push(t('commissionPercentage', 'Commission Percentage (0-100%)'));
          }
        }
      } else if (editForm.commission_type === 'fixed') {
        if (!editForm.commission_fixed || editForm.commission_fixed.trim() === '') {
          missingFields.push(t('commissionAmount', 'Commission Amount'));
        } else {
          const fixedNum = parseFloat(editForm.commission_fixed);
          if (isNaN(fixedNum) || fixedNum <= 0) {
            invalidFields.push(t('commissionAmount', 'Commission Amount'));
          }
        }
      }
    }
    
    // If missing fields, show popup alert
    if (missingFields.length > 0) {
      const message = t('pleaseFillRequiredFields', 'Please fill in the following required fields:');
      alert(`${message}\n\n• ${missingFields.join('\n• ')}`);
      return;
    }
    
    // If invalid fields, show popup alert
    if (invalidFields.length > 0) {
      const message = t('pleaseEnterValidValues', 'Please enter valid values for the following fields:');
      alert(`${message}\n\n• ${invalidFields.join('\n• ')}`);
      return;
    }
    
    // If validation passes, submit
    handleSubmit();
  };

  const handleSubmit = async () => {
    setUploadingImages(true);
    try {
      await handlePageUpdateListing(
        listing.id,
        { id: userId },
        editForm,
        navigate,
        setMessage,
        setUploadingImages,
        shouldFilterImage
      );
    } catch (error) {
      console.error('Update failed:', error);
      setMessage({ type: 'error', text: t('updateFailed', 'Failed to update listing') });
    } finally {
      setUploadingImages(false);
    }
  };

  if (!listing) {
    return (
      <div className="am-page-container">
        <div className="am-error">{t('listingNotFound', 'Listing not found')}</div>
        <button onClick={() => navigate('/account')} className="am-back-btn">
          ← {t('backToAccount', 'Back to Account')}
        </button>
      </div>
    );
  }

  const isLoading = uploadingImages || compressing;
  const imagesNeeded = Math.max(0, IMAGE_LIMITS.minRequired - editForm.existingImages.length);

  return (
    <div className="am-page-container">
      <div className="am-page-header">
        <button onClick={() => navigate('/account')} className="am-back-btn" disabled={isLoading}>
          ← {t('backToAccount', 'Back to Account')}
        </button>
        <h1>
          {t('editCar', 'Edit Car')}: {editForm.make} {editForm.model}
          {isAgentSale && (
            <span className="agent-sale-badge" style={{
              backgroundColor: '#4a6fa5',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.9rem',
              marginLeft: '15px',
              display: 'inline-block'
            }}>
              🏢 {t('agentSale', 'AGENT SALE')}
            </span>
          )}
          {isWanted && (
            <span className="wanted-badge" style={{
              backgroundColor: '#ff9800',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.9rem',
              marginLeft: '15px',
              display: 'inline-block'
            }}>
              📋 {t('wanted', 'WANTED')}
            </span>
          )}
        </h1>
      </div>

      {compressing && !isWanted && (
        <div className="global-loading-overlay">
          <div className="loading-content">
            <div className="spinner-medium"></div>
            <p>{t('processingImages', 'Processing images...')}</p>
            <small>{editForm.existingImages.length} {t('completed', 'completed')}</small>
          </div>
        </div>
      )}

      {message.text && (
        <div className={`am-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={validateForm} className="am-page-form" noValidate>
        {/* Image Upload Section - only for non-wanted ads */}
        {!isWanted && (
          <div className="am-page-section">
            <h3>
              {t('carImages', 'Car Images')} *
              <span className="am-image-count"> ({editForm.existingImages.length}/{IMAGE_LIMITS.maxTotal})</span>
            </h3>
            
            <p className="section-help">
              {t('uploadClearPhotos', 'Upload clear photos of your car')}
            </p>
            
            {compressing && (
              <div className="upload-compression-indicator">
                <div className="spinner-small"></div>
                <span>{t('compressingImages', 'Compressing images...')}</span>
              </div>
            )}
            
            <div className="images-upload-section">
              <button
                type="button"
                className={`upload-btn ${isLoading ? 'upload-btn-disabled' : ''}`}
                onClick={() => !isLoading && fileInputRef.current?.click()}
                disabled={isLoading}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                  disabled={isLoading}
                />
                <span className="upload-btn-icon">{compressing ? '⏳' : '📷'}</span>
                <span className="upload-btn-text">
                  {compressing 
                    ? t('processing', 'Processing...')
                    : t('uploadPhotos', 'Upload Photos')}
                </span>
              </button>
              
              {editForm.existingImages.length > 0 && (
                <div className="image-previews">
                  <div className="previews-header">
                    <span>
                      {editForm.existingImages.length} {t('imagesSelected', 'images selected')}
                      {!compressing && editForm.existingImages.length < IMAGE_LIMITS.minRequired && 
                        ` (${t('moreNeeded', '{count} more needed').replace('{count}', imagesNeeded)})`}
                    </span>
                    <button 
                      type="button" 
                      className="clear-all-btn"
                      onClick={handleClearAllImages}
                      disabled={isLoading}
                    >
                      {t('clearAll', 'Clear All')}
                    </button>
                  </div>
                  <div className="previews-grid">
                    {editForm.existingImages.map((image, index) => (
                      <div key={image.id || index} className="preview-item">
                        <img src={image.preview || image.url} alt={`${t('preview')} ${index + 1}`} />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(index, image.isNew)}
                          className="remove-image-btn"
                          disabled={isLoading}
                          title={t('remove')}
                        >
                          ×
                        </button>
                        {compressing && index === editForm.existingImages.length - 1 && (
                          <div className="preview-loading-overlay">
                            <div className="spinner-tiny"></div>
                          </div>
                        )}
                      </div>
                    ))}
                    {!compressing && editForm.existingImages.length < IMAGE_LIMITS.minRequired && 
                      Array.from({ length: IMAGE_LIMITS.minRequired - editForm.existingImages.length })
                        .map((_, index) => (
                          <div key={`empty-${index}`} className="preview-item empty-slot">
                            <div className="empty-slot-content">
                              <span className="empty-slot-icon">+</span>
                              <span className="empty-slot-text">
                                {t('addPhoto', 'Add Photo')} {editForm.existingImages.length + index + 1}
                              </span>
                            </div>
                          </div>
                        ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Basic Information Section */}
        <div className="am-page-section">
          <h3>{t('basicInformation', 'Basic Information')}</h3>
          <div className="am-form-grid">
            <div className="am-field">
              <label>{t('make', 'Make')} *</label>
              <input
                type="text"
                value={editForm.make}
                onChange={(e) => setEditForm({...editForm, make: e.target.value})}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
                required
              />
            </div>
            
            <div className="am-field">
              <label>{t('model', 'Model')} *</label>
              <input
                type="text"
                value={editForm.model}
                onChange={(e) => setEditForm({...editForm, model: e.target.value})}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
                required
              />
            </div>
            
            <div className="am-field">
              <label>{t('year', 'Year')} *</label>
              <input
                type="number"
                min="1900"
                max={new Date().getFullYear() + 1}
                value={editForm.year}
                onChange={(e) => setEditForm({...editForm, year: e.target.value})}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
                required
              />
            </div>
            
            <div className="am-field">
              <label>{isWanted ? t('budget', 'Budget') : t('price', 'Price')} *</label>
              <div className="price-input-wrapper" style={{ position: 'relative' }}>
                <span className="currency-symbol" style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: '#666',
                  fontWeight: 'bold',
                  zIndex: 1
                }}>
                  {t('Br', 'Br')}
                </span>
                <input
                  type="text"
                  name="price_display"
                  value={formattedPrice}
                  onChange={handlePriceChange}
                  disabled={isLoading}
                  className={`${isLoading ? 'disabled-field' : ''}`}
                  style={{ 
                    paddingLeft: '40px',
                    width: '100%'
                  }}
                  inputMode="numeric"
                  required
                />
              </div>
            </div>
          </div>
        </div>

        {/* COMMISSION SECTION - Only for agent-sale */}
        {isAgentSale && (
          <div className="am-page-section commission-section">
            <h3>
              <span className="commission-icon">💰</span>
              {t('commissionInformation', 'Commission Information')} *
            </h3>
            
            <div className="commission-form">
              <div className="am-field full-width">
                <label>{t('commissionType', 'Commission Type')} *</label>
                <div className="radio-group commission-type-group">
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="percentage"
                      checked={editForm.commission_type === 'percentage'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                      required
                    />
                    <span className="radio-label">
                      <span className="option-icon">📊</span>
                      {t('percentage', 'Percentage (%)')}
                    </span>
                  </label>
                  
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="fixed"
                      checked={editForm.commission_type === 'fixed'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">
                      <span className="option-icon">💵</span>
                      {t('fixedAmount', 'Fixed Amount')}
                    </span>
                  </label>
                  
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="negotiable"
                      checked={editForm.commission_type === 'negotiable'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">
                      <span className="option-icon">🤝</span>
                      {t('negotiable', 'Negotiable')}
                    </span>
                  </label>
                </div>
              </div>

              {editForm.commission_type === 'percentage' && (
                <div className="am-field commission-value-field">
                  <label>
                    {t('commissionPercentage', 'Commission Percentage')} *
                    <span className="field-hint">(0-100%)</span>
                  </label>
                  <div className="commission-input-wrapper">
                    <input
                      type="number"
                      name="commission_percentage"
                      value={editForm.commission_percentage || ''}
                      onChange={(e) => setEditForm({...editForm, commission_percentage: e.target.value})}
                      min="0"
                      max="100"
                      step="0.1"
                      disabled={isLoading}
                      className={isLoading ? 'disabled-field' : ''}
                    />
                    <span className="input-suffix">%</span>
                  </div>
                </div>
              )}

              {editForm.commission_type === 'fixed' && (
                <div className="am-field commission-value-field">
                  <label>
                    {t('commissionAmount', 'Commission Amount')} *
                  </label>
                  <div className="commission-input-wrapper">
                    <span className="input-prefix">{t('Br', 'Br')}</span>
                    <input
                      type="text"
                      name="commission_fixed_display"
                      value={formattedCommissionFixed}
                      onChange={handleCommissionFixedChange}
                      disabled={isLoading}
                      className={isLoading ? 'disabled-field' : ''}
                      inputMode="numeric"
                    />
                  </div>
                </div>
              )}

              {editForm.commission_type === 'negotiable' && (
                <div className="commission-negotiable-note">
                  <div className="note-icon">🤝</div>
                  <div className="note-content">
                    <strong>{t('commissionNegotiable', 'Commission is Negotiable')}</strong>
                  </div>
                </div>
              )}

              <div className="am-field full-width">
                <label>{t('agencyName', 'Agency/Agent Name')} <span className="optional-label">({t('optional')})</span></label>
                <input
                  type="text"
                  name="agency_name"
                  value={editForm.agency_name || ''}
                  onChange={(e) => setEditForm({...editForm, agency_name: e.target.value})}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
              </div>

              <div className="am-field full-width">
                <label>{t('licenseNumber', 'License Number')} <span className="optional-label">({t('optional')})</span></label>
                <input
                  type="text"
                  name="license_number"
                  value={editForm.license_number || ''}
                  onChange={(e) => setEditForm({...editForm, license_number: e.target.value})}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
              </div>
            </div>
          </div>
        )}

        {/* Address Section */}
        <div className="am-page-section">
          <h3>{t('address', 'Address')} *</h3>
          <div className="am-field full-width">
            <input
              type="text"
              value={editForm.address}
              onChange={(e) => setEditForm({...editForm, address: e.target.value})}
              placeholder={t('enterFullAddress', 'Enter your full address')}
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
              required
            />
          </div>
        </div>

        {/* Car Details Section */}
        <div className="am-page-section">
          <h3>{t('carDetails', 'Car Details')}</h3>
          <div className="am-form-grid">
            <div className="am-field">
              <label>{t('mileage', 'Mileage')}</label>
              <div className="mileage-input-wrapper" style={{ position: 'relative' }}>
                <input
                  type="text"
                  name="mileage_display"
                  value={formattedMileage}
                  onChange={handleMileageChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  style={{ width: '100%' }}
                  inputMode="numeric"
                />
                <span className="input-suffix" style={{ 
                  position: 'absolute', 
                  right: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: '#666'
                }}>
                  km
                </span>
              </div>
            </div>
            
            <div className="am-field full-width">
              <label>{t('fuelType', 'Fuel Type')} *</label>
              <div className="radio-group">
                {fuelTypesWithLabels.map((type, index) => (
                  <label key={index} className="radio-option">
                    <input
                      type="radio"
                      name="fuel_type"
                      value={type.value}
                      checked={String(editForm.fuel_type).toLowerCase() === String(type.value).toLowerCase()}
                      onChange={(e) => setEditForm({...editForm, fuel_type: e.target.value})}
                      disabled={isLoading}
                      required
                    />
                    <span className="radio-label">{type.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="am-field full-width">
              <label>{t('transmission', 'Transmission')} *</label>
              <div className="radio-group">
                {transmissionTypesWithLabels.map((type, index) => (
                  <label key={index} className="radio-option">
                    <input
                      type="radio"
                      name="transmission"
                      value={type.value}
                      checked={String(editForm.transmission).toLowerCase() === String(type.value).toLowerCase()}
                      onChange={(e) => setEditForm({...editForm, transmission: e.target.value})}
                      disabled={isLoading}
                      required
                    />
                    <span className="radio-label">{type.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="am-field full-width">
              <label>{t('location', 'Location')} *</label>
              <input
                type="text"
                value={editForm.location}
                onChange={(e) => setEditForm({...editForm, location: e.target.value})}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
                required
              />
            </div>
          </div>
        </div>

        {/* Description Section */}
        <div className="am-page-section">
          <h3>{t('description', 'Description')}</h3>
          <div className="am-field full-width">
            <textarea
              value={editForm.description}
              onChange={(e) => setEditForm({...editForm, description: e.target.value})}
              rows="6"
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
            />
          </div>
        </div>

        {/* Hidden fields for ad type */}
        {isWanted && (
          <input type="hidden" name="is_wanted_ad" value="1" />
        )}
        {isAgentSale && (
          <input type="hidden" name="is_agent_sale" value="1" />
        )}

        {/* Form Actions */}
        <div className="am-form-actions">
          <button 
            type="button" 
            onClick={() => navigate('/account')} 
            className="am-cancel-btn"
            disabled={isLoading}
          >
            {t('cancel', 'Cancel')}
          </button>
          <button 
            type="submit" 
            className={`am-save-btn ${isLoading ? 'loading' : ''} ${isAgentSale ? 'agent-submit-btn' : ''}`}
            disabled={isLoading || (!isWanted && editForm.existingImages.length < IMAGE_LIMITS.minRequired)}
          >
            {uploadingImages && <span className="spinner-small"></span>}
            {uploadingImages ? t('saving', 'Saving...') : t('saveChanges', 'Save Changes')}
          </button>
        </div>
      </form>
    </div>
  );
};

// ============================================
// EDIT HOUSE PAGE - With wanted ad support (no images for wanted)
// ============================================
export const EditHousePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { listing, userId, language } = location.state || {};
  
  const [translations, setTranslations] = useState({});
  
  const t = useCallback((key, defaultValue = '') => {
    if (translations[key]) return translations[key];
    return defaultValue || key;
  }, [translations]);

  useEffect(() => {
    const loadTranslations = async () => {
      if (!language) return;
      try {
        const response = await fetch(`https://berariw.negattech.com/language/lang-${language}.php`);
        const data = await response.json();
        setTranslations(data);
      } catch (error) {
        console.warn('Failed to load translations');
        setTranslations({});
      }
    };
    loadTranslations();
  }, [language]);
  
  // State for formatted display values
  const [formattedPrice, setFormattedPrice] = useState('');
  const [formattedArea, setFormattedArea] = useState('');
  const [formattedCommissionFixed, setFormattedCommissionFixed] = useState('');
  
  const [editForm, setEditForm] = useState({
    property_type: listing?.property_type || listing?.house_type || 'apartment',
    house_type: listing?.house_type || listing?.property_type || 'apartment',
    price: listing?.price?.toString() || '',
    location: listing?.location || '',
    address: listing?.address || '',
    description: listing?.description || '',
    bedrooms: listing?.bedrooms?.toString() || '',
    bathrooms: listing?.bathrooms?.toString() || '',
    area: listing?.area?.toString() || '',
    // Commission fields for agent-sale
    commission_type: listing?.commission_type || '',
    commission_percentage: listing?.commission_percentage?.toString() || '',
    commission_fixed: listing?.commission_fixed?.toString() || '',
    agency_name: listing?.agency_name || '',
    license_number: listing?.license_number || '',
    existingImages: [],
    newImages: [],
    removedImages: []
  });

  // Initialize formatted values from editForm
  useEffect(() => {
    if (editForm.price) {
      setFormattedPrice(formatNumberWithCommas(editForm.price));
    }
    if (editForm.area) {
      setFormattedArea(formatNumberWithCommas(editForm.area));
    }
    if (editForm.commission_fixed) {
      setFormattedCommissionFixed(formatNumberWithCommas(editForm.commission_fixed));
    }
  }, [editForm.price, editForm.area, editForm.commission_fixed]);

  const [uploadingImages, setUploadingImages] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  // Determine listing types
  const isAgentSale = listing?.ad_type === 'agent-sale' || listing?.is_agent_sale === 1;
  const isWanted = listing?.ad_type === 'wanted' || listing?.is_wanted === 1;

  // Property types where bedrooms and bathrooms should be hidden
  const HIDE_BED_BATH_TYPES = ['land', 'shop', 'warehouse'];
  
  // Check if bedroom/bathroom fields should be shown
  const shouldShowBedBath = editForm.property_type && 
    !HIDE_BED_BATH_TYPES.includes(editForm.property_type);

  // Process existing images on mount - ONLY for non-wanted ads
  useEffect(() => {
    if (!isWanted && listing?.photos) {
      const processed = processExistingImages(
        listing.photos,
        getImageUrl,
        extractFilename,
        shouldFilterImage
      );
      setEditForm(prev => ({ ...prev, existingImages: processed }));
    }
    // For wanted ads, ensure no images
  }, [listing, isWanted]);

  const houseTypesWithLabels = HOUSE_TYPES.map(type => ({
    ...type,
    label: t(type.label, type.label)
  }));

  // Handle price change with formatting
  const handlePriceChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedPrice(formatted);
    setEditForm(prev => ({ ...prev, price: numericValue }));
  };

  // Handle area change with formatting
  const handleAreaChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedArea(formatted);
    setEditForm(prev => ({ ...prev, area: numericValue }));
  };

  // Handle commission fixed change with formatting
  const handleCommissionFixedChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedCommissionFixed(formatted);
    setEditForm(prev => ({ ...prev, commission_fixed: numericValue }));
  };

  // Handle commission type change
  const handleCommissionTypeChange = (e) => {
    const commissionType = e.target.value;
    
    const updatedForm = { ...editForm, commission_type: commissionType };
    
    if (commissionType === 'percentage') {
      updatedForm.commission_fixed = '';
      setFormattedCommissionFixed('');
    } else if (commissionType === 'fixed') {
      updatedForm.commission_percentage = '';
    } else if (commissionType === 'negotiable') {
      updatedForm.commission_percentage = '';
      updatedForm.commission_fixed = '';
      setFormattedCommissionFixed('');
    }
    
    setEditForm(updatedForm);
  };

  const handleImageUpload = async (e) => {
    if (isWanted) return; // No images for wanted ads
    
    const files = Array.from(e.target.files);
    if (files.length > IMAGE_LIMITS.maxTotal - editForm.existingImages.length) {
      setMessage({ 
        type: 'error', 
        text: t('maxImagesReached', `Maximum ${IMAGE_LIMITS.maxTotal} images allowed`) 
      });
      return;
    }

    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        setMessage({ type: 'error', text: t('invalidImageType', 'Please upload only image files') });
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: t('imageTooLarge', 'Image size should be less than 5MB') });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setCompressing(true);
    
    const newImagePreviews = validFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      isNew: true,
      id: `new-${Date.now()}-${Math.random()}`,
      filename: file.name
    }));

    setEditForm(prev => ({
      ...prev,
      newImages: [...prev.newImages, ...validFiles],
      existingImages: [...prev.existingImages, ...newImagePreviews]
    }));
    setCompressing(false);
    setMessage({ type: '', text: '' });
  };

  const handleRemoveImage = (index, isNewImage) => {
    if (isWanted) return;
    
    setEditForm(prev => {
      const newExistingImages = [...prev.existingImages];
      const removedImage = newExistingImages[index];
      
      if (isNewImage && removedImage.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(removedImage.preview);
      }
      
      if (isNewImage) {
        const newNewImages = prev.newImages.filter(newImage => {
          if (!removedImage.file || !newImage) return true;
          return newImage.name !== removedImage.file.name;
        });
        
        return {
          ...prev,
          existingImages: newExistingImages.filter((_, i) => i !== index),
          newImages: newNewImages
        };
      } else {
        return {
          ...prev,
          existingImages: newExistingImages.filter((_, i) => i !== index),
          removedImages: [...prev.removedImages, {
            filename: removedImage.filename,
            id: removedImage.id
          }]
        };
      }
    });
  };

  const handleClearAllImages = () => {
    if (isWanted) return;
    
    if (window.confirm(t('confirmClearAll', 'Are you sure you want to remove all images?'))) {
      editForm.existingImages.forEach(image => {
        if (image.isNew && image.preview?.startsWith('blob:')) {
          URL.revokeObjectURL(image.preview);
        }
      });
      
      setEditForm(prev => ({
        ...prev,
        existingImages: [],
        newImages: [],
        removedImages: [...prev.removedImages, ...prev.existingImages.filter(img => !img.isNew).map(img => ({
          filename: img.filename,
          id: img.id
        }))]
      }));
    }
  };

  // Validate form with popup alerts
  const validateForm = (e) => {
    e.preventDefault();
    
    const missingFields = [];
    const invalidFields = [];
    
    // Check required fields
    if (!editForm.property_type) {
      missingFields.push(t('propertyType', 'Property Type'));
    }
    
    if (!editForm.price || editForm.price.trim() === '') {
      missingFields.push(isWanted ? t('budget', 'Budget') : t('price', 'Price'));
    }
    
    if (!editForm.address || editForm.address.trim() === '') {
      missingFields.push(t('address', 'Address'));
    }
    
    if (shouldShowBedBath && (!editForm.bedrooms || editForm.bedrooms.trim() === '')) {
      missingFields.push(t('bedrooms', 'Bedrooms'));
    }
    
    // Check images only for non-wanted ads
    if (!isWanted && editForm.existingImages.length < IMAGE_LIMITS.minRequired) {
      missingFields.push(`${t('propertyImages', 'Images')} (${t('minimum')} ${IMAGE_LIMITS.minRequired})`);
    }
    
    // For agent sales, check commission fields
    if (isAgentSale) {
      if (!editForm.commission_type) {
        missingFields.push(t('commissionType', 'Commission Type'));
      }
      
      if (editForm.commission_type === 'percentage') {
        if (!editForm.commission_percentage || editForm.commission_percentage.trim() === '') {
          missingFields.push(t('commissionPercentage', 'Commission Percentage'));
        } else {
          const percentageNum = parseFloat(editForm.commission_percentage);
          if (isNaN(percentageNum) || percentageNum < 0 || percentageNum > 100) {
            invalidFields.push(t('commissionPercentage', 'Commission Percentage (0-100%)'));
          }
        }
      } else if (editForm.commission_type === 'fixed') {
        if (!editForm.commission_fixed || editForm.commission_fixed.trim() === '') {
          missingFields.push(t('commissionAmount', 'Commission Amount'));
        } else {
          const fixedNum = parseFloat(editForm.commission_fixed);
          if (isNaN(fixedNum) || fixedNum <= 0) {
            invalidFields.push(t('commissionAmount', 'Commission Amount'));
          }
        }
      }
    }
    
    // Validate numeric fields if provided
    if (editForm.area && editForm.area.trim() !== '') {
      const areaNum = parseFloat(editForm.area);
      if (isNaN(areaNum) || areaNum <= 0) {
        invalidFields.push(t('area', 'Area'));
      }
    }
    
    // If missing fields, show popup alert
    if (missingFields.length > 0) {
      const message = t('pleaseFillRequiredFields', 'Please fill in the following required fields:');
      alert(`${message}\n\n• ${missingFields.join('\n• ')}`);
      return;
    }
    
    // If invalid fields, show popup alert
    if (invalidFields.length > 0) {
      const message = t('pleaseEnterValidValues', 'Please enter valid values for the following fields:');
      alert(`${message}\n\n• ${invalidFields.join('\n• ')}`);
      return;
    }
    
    // If validation passes, submit
    handleSubmit();
  };

  const handleSubmit = async () => {
    setUploadingImages(true);
    try {
      await handlePageUpdateListing(
        listing.id,
        { id: userId },
        editForm,
        navigate,
        setMessage,
        setUploadingImages,
        shouldFilterImage
      );
    } catch (error) {
      console.error('Update failed:', error);
      setMessage({ type: 'error', text: t('updateFailed', 'Failed to update listing') });
    } finally {
      setUploadingImages(false);
    }
  };

  if (!listing) {
    return (
      <div className="am-page-container">
        <div className="am-error">{t('listingNotFound', 'Listing not found')}</div>
        <button onClick={() => navigate('/account')} className="am-back-btn">
          ← {t('backToAccount', 'Back to Account')}
        </button>
      </div>
    );
  }

  const isLoading = uploadingImages || compressing;
  const imagesNeeded = Math.max(0, IMAGE_LIMITS.minRequired - editForm.existingImages.length);

  return (
    <div className="am-page-container">
      <div className="am-page-header">
        <button onClick={() => navigate('/account')} className="am-back-btn" disabled={isLoading}>
          ← {t('backToAccount', 'Back to Account')}
        </button>
        <h1>
          {t('editProperty', 'Edit Property')}
          {isAgentSale && (
            <span className="agent-sale-badge" style={{
              backgroundColor: '#4a6fa5',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.9rem',
              marginLeft: '15px',
              display: 'inline-block'
            }}>
              🏢 {t('agentSale', 'AGENT SALE')}
            </span>
          )}
          {isWanted && (
            <span className="wanted-badge" style={{
              backgroundColor: '#ff9800',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.9rem',
              marginLeft: '15px',
              display: 'inline-block'
            }}>
              📋 {t('wanted', 'WANTED')}
            </span>
          )}
        </h1>
      </div>

      {compressing && !isWanted && (
        <div className="global-loading-overlay">
          <div className="loading-content">
            <div className="spinner-medium"></div>
            <p>{t('processingImages', 'Processing images...')}</p>
            <small>{editForm.existingImages.length} {t('completed', 'completed')}</small>
          </div>
        </div>
      )}

      {message.text && (
        <div className={`am-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={validateForm} className="am-page-form" noValidate>
        {/* Image Upload Section - only for non-wanted ads */}
        {!isWanted && (
          <div className="am-page-section">
            <h3>
              {t('propertyImages', 'Property Images')} *
              <span className="am-image-count"> ({editForm.existingImages.length}/{IMAGE_LIMITS.maxTotal})</span>
            </h3>
            
            <p className="section-help">
              {t('uploadClearPhotos', 'Upload clear photos of your property')}
            </p>
            
            {compressing && (
              <div className="upload-compression-indicator">
                <div className="spinner-small"></div>
                <span>{t('compressingImages', 'Compressing images...')}</span>
              </div>
            )}
            
            <div className="images-upload-section">
              <button
                type="button"
                className={`upload-btn ${isLoading ? 'upload-btn-disabled' : ''}`}
                onClick={() => !isLoading && fileInputRef.current?.click()}
                disabled={isLoading}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                  disabled={isLoading}
                />
                <span className="upload-btn-icon">{compressing ? '⏳' : '📷'}</span>
                <span className="upload-btn-text">
                  {compressing 
                    ? t('processing', 'Processing...')
                    : t('uploadPhotos', 'Upload Photos')}
                </span>
              </button>
              
              {editForm.existingImages.length > 0 && (
                <div className="image-previews">
                  <div className="previews-header">
                    <span>
                      {editForm.existingImages.length} {t('imagesSelected', 'images selected')}
                      {!compressing && editForm.existingImages.length < IMAGE_LIMITS.minRequired && 
                        ` (${t('moreNeeded', '{count} more needed').replace('{count}', imagesNeeded)})`}
                    </span>
                    <button 
                      type="button" 
                      className="clear-all-btn"
                      onClick={handleClearAllImages}
                      disabled={isLoading}
                    >
                      {t('clearAll', 'Clear All')}
                    </button>
                  </div>
                  <div className="previews-grid">
                    {editForm.existingImages.map((image, index) => (
                      <div key={image.id || index} className="preview-item">
                        <img src={image.preview || image.url} alt={`${t('preview')} ${index + 1}`} />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(index, image.isNew)}
                          className="remove-image-btn"
                          disabled={isLoading}
                          title={t('remove')}
                        >
                          ×
                        </button>
                        {compressing && index === editForm.existingImages.length - 1 && (
                          <div className="preview-loading-overlay">
                            <div className="spinner-tiny"></div>
                          </div>
                        )}
                      </div>
                    ))}
                    {!compressing && editForm.existingImages.length < IMAGE_LIMITS.minRequired && 
                      Array.from({ length: IMAGE_LIMITS.minRequired - editForm.existingImages.length })
                        .map((_, index) => (
                          <div key={`empty-${index}`} className="preview-item empty-slot">
                            <div className="empty-slot-content">
                              <span className="empty-slot-icon">+</span>
                              <span className="empty-slot-text">
                                {t('addPhoto', 'Add Photo')} {editForm.existingImages.length + index + 1}
                              </span>
                            </div>
                          </div>
                        ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Property Type Section */}
        <div className="am-page-section">
          <h3>{t('basicInformation', 'Basic Information')}</h3>
          <div className="am-form-grid">
            <div className="am-field full-width">
              <label>{t('propertyType', 'Property Type')} *</label>
              <div className="property-type-options">
                {houseTypesWithLabels.map((type, index) => {
                  const isChecked = String(editForm.property_type).toLowerCase() === String(type.value).toLowerCase() ||
                                   String(editForm.house_type).toLowerCase() === String(type.value).toLowerCase();
                  return (
                    <label key={index} className="property-type-radio">
                      <input
                        type="radio"
                        name="property_type"
                        value={type.value}
                        checked={isChecked}
                        onChange={(e) => setEditForm({
                          ...editForm, 
                          property_type: e.target.value,
                          house_type: e.target.value
                        })}
                        disabled={isLoading}
                      />
                      <span className="radio-label">{type.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            
            {shouldShowBedBath && (
              <div className="am-field">
                <label>{t('bedrooms', 'Bedrooms')} *</label>
                <input
                  type="text"
                  value={editForm.bedrooms}
                  onChange={(e) => setEditForm({...editForm, bedrooms: e.target.value})}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                />
              </div>
            )}
            
            {shouldShowBedBath && (
              <div className="am-field">
                <label>{t('bathrooms', 'Bathrooms')}</label>
                <input
                  type="text"
                  value={editForm.bathrooms}
                  onChange={(e) => setEditForm({...editForm, bathrooms: e.target.value})}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  inputMode="numeric"
                  pattern="[0-9]*"
                />
              </div>
            )}
            
            <div className="am-field">
              <label>{isWanted ? t('budget', 'Budget') : t('price', 'Price')} *</label>
              <div className="price-input-wrapper" style={{ position: 'relative' }}>
                <span className="currency-symbol" style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: '#666',
                  fontWeight: 'bold',
                  zIndex: 1
                }}>
                  {t('Br', 'Br')}
                </span>
                <input
                  type="text"
                  name="price_display"
                  value={formattedPrice}
                  onChange={handlePriceChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  style={{ 
                    paddingLeft: '40px',
                    width: '100%'
                  }}
                  inputMode="numeric"
                  required
                />
              </div>
            </div>
          </div>
        </div>

        {/* COMMISSION SECTION - Only for agent-sale */}
        {isAgentSale && (
          <div className="am-page-section commission-section">
            <h3>
              <span className="commission-icon">💰</span>
              {t('commissionInformation', 'Commission Information')} *
            </h3>
            
            <div className="commission-form">
              <div className="am-field full-width">
                <label>{t('commissionType', 'Commission Type')} *</label>
                <div className="radio-group commission-type-group">
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="percentage"
                      checked={editForm.commission_type === 'percentage'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                      required
                    />
                    <span className="radio-label">
                      <span className="option-icon">📊</span>
                      {t('percentage', 'Percentage (%)')}
                    </span>
                  </label>
                  
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="fixed"
                      checked={editForm.commission_type === 'fixed'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">
                      <span className="option-icon">💵</span>
                      {t('fixedAmount', 'Fixed Amount')}
                    </span>
                  </label>
                  
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="negotiable"
                      checked={editForm.commission_type === 'negotiable'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">
                      <span className="option-icon">🤝</span>
                      {t('negotiable', 'Negotiable')}
                    </span>
                  </label>
                </div>
              </div>

              {editForm.commission_type === 'percentage' && (
                <div className="am-field commission-value-field">
                  <label>
                    {t('commissionPercentage', 'Commission Percentage')} *
                    <span className="field-hint">(0-100%)</span>
                  </label>
                  <div className="commission-input-wrapper">
                    <input
                      type="number"
                      name="commission_percentage"
                      value={editForm.commission_percentage || ''}
                      onChange={(e) => setEditForm({...editForm, commission_percentage: e.target.value})}
                      min="0"
                      max="100"
                      step="0.1"
                      disabled={isLoading}
                      className={isLoading ? 'disabled-field' : ''}
                    />
                    <span className="input-suffix">%</span>
                  </div>
                </div>
              )}

              {editForm.commission_type === 'fixed' && (
                <div className="am-field commission-value-field">
                  <label>
                    {t('commissionAmount', 'Commission Amount')} *
                  </label>
                  <div className="commission-input-wrapper">
                    <span className="input-prefix">{t('Br', 'Br')}</span>
                    <input
                      type="text"
                      name="commission_fixed_display"
                      value={formattedCommissionFixed}
                      onChange={handleCommissionFixedChange}
                      disabled={isLoading}
                      className={isLoading ? 'disabled-field' : ''}
                      inputMode="numeric"
                    />
                  </div>
                </div>
              )}

              {editForm.commission_type === 'negotiable' && (
                <div className="commission-negotiable-note">
                  <div className="note-icon">🤝</div>
                  <div className="note-content">
                    <strong>{t('commissionNegotiable', 'Commission is Negotiable')}</strong>
                  </div>
                </div>
              )}

              <div className="am-field full-width">
                <label>{t('agencyName', 'Agency/Agent Name')} <span className="optional-label">({t('optional')})</span></label>
                <input
                  type="text"
                  name="agency_name"
                  value={editForm.agency_name || ''}
                  onChange={(e) => setEditForm({...editForm, agency_name: e.target.value})}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
              </div>

              <div className="am-field full-width">
                <label>{t('licenseNumber', 'License Number')} <span className="optional-label">({t('optional')})</span></label>
                <input
                  type="text"
                  name="license_number"
                  value={editForm.license_number || ''}
                  onChange={(e) => setEditForm({...editForm, license_number: e.target.value})}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
              </div>
            </div>
          </div>
        )}

        {/* Address Section */}
        <div className="am-page-section">
          <h3>{t('address', 'Address')} *</h3>
          <div className="am-field full-width">
            <input
              type="text"
              value={editForm.address}
              onChange={(e) => setEditForm({...editForm, address: e.target.value})}
              placeholder={t('enterFullAddress', 'Enter your full address')}
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
              required
            />
          </div>
        </div>

        {/* Property Details - REMOVED FURNISHED SECTION */}
        <div className="am-page-section">
          <h3>{t('propertyDetails', 'Property Details')}</h3>
          <div className="am-form-grid">
            <div className="am-field">
              <label>{t('area', 'Area (sqm)')}</label>
              <div className="area-input-wrapper" style={{ position: 'relative' }}>
                <input
                  type="text"
                  name="area_display"
                  value={formattedArea}
                  onChange={handleAreaChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  style={{ width: '100%' }}
                  inputMode="numeric"
                />
                <span className="input-suffix" style={{ 
                  position: 'absolute', 
                  right: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: '#666'
                }}>
                  m²
                </span>
              </div>
            </div>
            
            <div className="am-field full-width">
              <label>{t('location', 'Location')} *</label>
              <input
                type="text"
                value={editForm.location}
                onChange={(e) => setEditForm({...editForm, location: e.target.value})}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
                required
              />
            </div>
          </div>
        </div>

        {/* Description Section */}
        <div className="am-page-section">
          <h3>{t('description', 'Description')}</h3>
          <div className="am-field full-width">
            <textarea
              value={editForm.description}
              onChange={(e) => setEditForm({...editForm, description: e.target.value})}
              rows="6"
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
            />
          </div>
        </div>

        {/* Hidden fields for ad type */}
        {isWanted && (
          <input type="hidden" name="is_wanted_ad" value="1" />
        )}
        {isAgentSale && (
          <input type="hidden" name="is_agent_sale" value="1" />
        )}

        {/* Form Actions */}
        <div className="am-form-actions">
          <button 
            type="button" 
            onClick={() => navigate('/account')} 
            className="am-cancel-btn"
            disabled={isLoading}
          >
            {t('cancel', 'Cancel')}
          </button>
          <button 
            type="submit" 
            className={`am-save-btn ${isLoading ? 'loading' : ''} ${isAgentSale ? 'agent-submit-btn' : ''}`}
            disabled={isLoading || (!isWanted && editForm.existingImages.length < IMAGE_LIMITS.minRequired)}
          >
            {uploadingImages && <span className="spinner-small"></span>}
            {uploadingImages ? t('saving', 'Saving...') : t('saveChanges', 'Save Changes')}
          </button>
        </div>
      </form>
    </div>
  );
};

// ============================================
// EDIT OTHERS PAGE - With wanted ad support (no images for wanted)
// ============================================
export const EditOthersPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { listing, userId, language } = location.state || {};
  
  const [translations, setTranslations] = useState({});
  
  const t = useCallback((key, defaultValue = '') => {
    if (translations[key]) return translations[key];
    return defaultValue || key;
  }, [translations]);

  useEffect(() => {
    const loadTranslations = async () => {
      if (!language) return;
      try {
        const response = await fetch(`https://berariw.negattech.com/language/lang-${language}.php`);
        const data = await response.json();
        setTranslations(data);
      } catch (error) {
        console.warn('Failed to load translations');
        setTranslations({});
      }
    };
    loadTranslations();
  }, [language]);
  
  // State for formatted display values
  const [formattedPrice, setFormattedPrice] = useState('');
  const [formattedCommissionFixed, setFormattedCommissionFixed] = useState('');
  
  const [editForm, setEditForm] = useState({
    title: listing?.title || '',
    main_category: listing?.main_category || '',
    sub_category: listing?.sub_category || '',
    price: listing?.price?.toString() || '',
    location: listing?.location || '',
    address: listing?.address || '',
    description: listing?.description || '',
    // Commission fields for agent-sale
    commission_type: listing?.commission_type || '',
    commission_percentage: listing?.commission_percentage?.toString() || '',
    commission_fixed: listing?.commission_fixed?.toString() || '',
    agency_name: listing?.agency_name || '',
    license_number: listing?.license_number || '',
    existingImages: [],
    newImages: [],
    removedImages: []
  });

  // Initialize formatted values from editForm
  useEffect(() => {
    if (editForm.price) {
      setFormattedPrice(formatNumberWithCommas(editForm.price));
    }
    if (editForm.commission_fixed) {
      setFormattedCommissionFixed(formatNumberWithCommas(editForm.commission_fixed));
    }
  }, [editForm.price, editForm.commission_fixed]);

  const [uploadingImages, setUploadingImages] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  // Determine listing types
  const isAgentSale = listing?.ad_type === 'agent-sale' || listing?.is_agent_sale === 1;
  const isWanted = listing?.ad_type === 'wanted' || listing?.is_wanted === 1;

  // Process existing images on mount - ONLY for non-wanted ads
  useEffect(() => {
    if (!isWanted && listing?.photos) {
      const processed = processExistingImages(
        listing.photos,
        getImageUrl,
        extractFilename,
        shouldFilterImage
      );
      setEditForm(prev => ({ ...prev, existingImages: processed }));
    }
    // For wanted ads, ensure no images
  }, [listing, isWanted]);

  const mainCategories = [
    { value: 'electronics', label: t('electronics', 'Electronics') },
    { value: 'fashion', label: t('fashion', 'Fashion & Clothing') },
    { value: 'furniture', label: t('furniture', 'Furniture & Home') },
    { value: 'vehicles', label: t('vehicles', 'Vehicles (Other)') },
    { value: 'pets', label: t('pets', 'Pets & Animals') },
    { value: 'books', label: t('books', 'Books & Media') },
    { value: 'sports', label: t('sports', 'Sports & Hobbies') },
    { value: 'baby', label: t('baby', 'Baby & Kids') }
  ];

  // Handle price change with formatting
  const handlePriceChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedPrice(formatted);
    setEditForm(prev => ({ ...prev, price: numericValue }));
  };

  // Handle commission fixed change with formatting
  const handleCommissionFixedChange = (e) => {
    const rawValue = e.target.value;
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedCommissionFixed(formatted);
    setEditForm(prev => ({ ...prev, commission_fixed: numericValue }));
  };

  // Handle commission type change
  const handleCommissionTypeChange = (e) => {
    const commissionType = e.target.value;
    
    const updatedForm = { ...editForm, commission_type: commissionType };
    
    if (commissionType === 'percentage') {
      updatedForm.commission_fixed = '';
      setFormattedCommissionFixed('');
    } else if (commissionType === 'fixed') {
      updatedForm.commission_percentage = '';
    } else if (commissionType === 'negotiable') {
      updatedForm.commission_percentage = '';
      updatedForm.commission_fixed = '';
      setFormattedCommissionFixed('');
    }
    
    setEditForm(updatedForm);
  };

  const handleImageUpload = async (e) => {
    if (isWanted) return; // No images for wanted ads
    
    const files = Array.from(e.target.files);
    if (files.length > IMAGE_LIMITS.maxTotal - editForm.existingImages.length) {
      setMessage({ 
        type: 'error', 
        text: t('maxImagesReached', `Maximum ${IMAGE_LIMITS.maxTotal} images allowed`) 
      });
      return;
    }

    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        setMessage({ type: 'error', text: t('invalidImageType', 'Please upload only image files') });
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: t('imageTooLarge', 'Image size should be less than 5MB') });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setCompressing(true);
    
    const newImagePreviews = validFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      isNew: true,
      id: `new-${Date.now()}-${Math.random()}`,
      filename: file.name
    }));

    setEditForm(prev => ({
      ...prev,
      newImages: [...prev.newImages, ...validFiles],
      existingImages: [...prev.existingImages, ...newImagePreviews]
    }));
    setCompressing(false);
    setMessage({ type: '', text: '' });
  };

  const handleRemoveImage = (index, isNewImage) => {
    if (isWanted) return;
    
    setEditForm(prev => {
      const newExistingImages = [...prev.existingImages];
      const removedImage = newExistingImages[index];
      
      if (isNewImage && removedImage.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(removedImage.preview);
      }
      
      if (isNewImage) {
        const newNewImages = prev.newImages.filter(newImage => {
          if (!removedImage.file || !newImage) return true;
          return newImage.name !== removedImage.file.name;
        });
        
        return {
          ...prev,
          existingImages: newExistingImages.filter((_, i) => i !== index),
          newImages: newNewImages
        };
      } else {
        return {
          ...prev,
          existingImages: newExistingImages.filter((_, i) => i !== index),
          removedImages: [...prev.removedImages, {
            filename: removedImage.filename,
            id: removedImage.id
          }]
        };
      }
    });
  };

  const handleClearAllImages = () => {
    if (isWanted) return;
    
    if (window.confirm(t('confirmClearAll', 'Are you sure you want to remove all images?'))) {
      editForm.existingImages.forEach(image => {
        if (image.isNew && image.preview?.startsWith('blob:')) {
          URL.revokeObjectURL(image.preview);
        }
      });
      
      setEditForm(prev => ({
        ...prev,
        existingImages: [],
        newImages: [],
        removedImages: [...prev.removedImages, ...prev.existingImages.filter(img => !img.isNew).map(img => ({
          filename: img.filename,
          id: img.id
        }))]
      }));
    }
  };

  // Validate form with popup alerts
  const validateForm = (e) => {
    e.preventDefault();
    
    const missingFields = [];
    const invalidFields = [];
    
    // Check required fields
    if (!editForm.title || editForm.title.trim() === '') {
      missingFields.push(t('title', 'Title'));
    }
    
    if (!editForm.price || editForm.price.trim() === '') {
      missingFields.push(isWanted ? t('budget', 'Budget') : t('price', 'Price'));
    }
    
    if (!editForm.address || editForm.address.trim() === '') {
      missingFields.push(t('address', 'Address'));
    }
    
    if (!editForm.description || editForm.description.trim() === '') {
      missingFields.push(t('description', 'Description'));
    }
    
    // Check images only for non-wanted ads
    if (!isWanted && editForm.existingImages.length < IMAGE_LIMITS.minRequired) {
      missingFields.push(`${t('images', 'Images')} (${t('minimum')} ${IMAGE_LIMITS.minRequired})`);
    }
    
    // For agent sales, check commission fields
    if (isAgentSale) {
      if (!editForm.commission_type) {
        missingFields.push(t('commissionType', 'Commission Type'));
      }
      
      if (editForm.commission_type === 'percentage') {
        if (!editForm.commission_percentage || editForm.commission_percentage.trim() === '') {
          missingFields.push(t('commissionPercentage', 'Commission Percentage'));
        } else {
          const percentageNum = parseFloat(editForm.commission_percentage);
          if (isNaN(percentageNum) || percentageNum < 0 || percentageNum > 100) {
            invalidFields.push(t('commissionPercentage', 'Commission Percentage (0-100%)'));
          }
        }
      } else if (editForm.commission_type === 'fixed') {
        if (!editForm.commission_fixed || editForm.commission_fixed.trim() === '') {
          missingFields.push(t('commissionAmount', 'Commission Amount'));
        } else {
          const fixedNum = parseFloat(editForm.commission_fixed);
          if (isNaN(fixedNum) || fixedNum <= 0) {
            invalidFields.push(t('commissionAmount', 'Commission Amount'));
          }
        }
      }
    }
    
    // If missing fields, show popup alert
    if (missingFields.length > 0) {
      const message = t('pleaseFillRequiredFields', 'Please fill in the following required fields:');
      alert(`${message}\n\n• ${missingFields.join('\n• ')}`);
      return;
    }
    
    // If invalid fields, show popup alert
    if (invalidFields.length > 0) {
      const message = t('pleaseEnterValidValues', 'Please enter valid values for the following fields:');
      alert(`${message}\n\n• ${invalidFields.join('\n• ')}`);
      return;
    }
    
    // If validation passes, submit
    handleSubmit();
  };

  const handleSubmit = async () => {
    setUploadingImages(true);
    try {
      await handlePageUpdateListing(
        listing.id,
        { id: userId },
        editForm,
        navigate,
        setMessage,
        setUploadingImages,
        shouldFilterImage
      );
    } catch (error) {
      console.error('Update failed:', error);
      setMessage({ type: 'error', text: t('updateFailed', 'Failed to update listing') });
    } finally {
      setUploadingImages(false);
    }
  };

  if (!listing) {
    return (
      <div className="am-page-container">
        <div className="am-error">{t('listingNotFound', 'Listing not found')}</div>
        <button onClick={() => navigate('/account')} className="am-back-btn">
          ← {t('backToAccount', 'Back to Account')}
        </button>
      </div>
    );
  }

  const isLoading = uploadingImages || compressing;
  const imagesNeeded = Math.max(0, IMAGE_LIMITS.minRequired - editForm.existingImages.length);

  return (
    <div className="am-page-container">
      <div className="am-page-header">
        <button onClick={() => navigate('/account')} className="am-back-btn" disabled={isLoading}>
          ← {t('backToAccount', 'Back to Account')}
        </button>
        <h1>
          {t('editItem', 'Edit Item')}: {editForm.title || listing.sub_category || 'Item'}
          {isAgentSale && (
            <span className="agent-sale-badge" style={{
              backgroundColor: '#4a6fa5',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.9rem',
              marginLeft: '15px',
              display: 'inline-block'
            }}>
              🏢 {t('agentSale', 'AGENT SALE')}
            </span>
          )}
          {isWanted && (
            <span className="wanted-badge" style={{
              backgroundColor: '#ff9800',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.9rem',
              marginLeft: '15px',
              display: 'inline-block'
            }}>
              📋 {t('wanted', 'WANTED')}
            </span>
          )}
        </h1>
      </div>

      {compressing && !isWanted && (
        <div className="global-loading-overlay">
          <div className="loading-content">
            <div className="spinner-medium"></div>
            <p>{t('processingImages', 'Processing images...')}</p>
            <small>{editForm.existingImages.length} {t('completed', 'completed')}</small>
          </div>
        </div>
      )}

      {message.text && (
        <div className={`am-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={validateForm} className="am-page-form" noValidate>
        {/* Image Upload Section - only for non-wanted ads */}
        {!isWanted && (
          <div className="am-page-section">
            <h3>
              {t('itemImages', 'Item Images')} *
              <span className="am-image-count"> ({editForm.existingImages.length}/{IMAGE_LIMITS.maxTotal})</span>
            </h3>
            
            <p className="section-help">
              {t('uploadClearPhotos', 'Upload clear photos of your item')}
            </p>
            
            {compressing && (
              <div className="upload-compression-indicator">
                <div className="spinner-small"></div>
                <span>{t('compressingImages', 'Compressing images...')}</span>
              </div>
            )}
            
            <div className="images-upload-section">
              <button
                type="button"
                className={`upload-btn ${isLoading ? 'upload-btn-disabled' : ''}`}
                onClick={() => !isLoading && fileInputRef.current?.click()}
                disabled={isLoading}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                  disabled={isLoading}
                />
                <span className="upload-btn-icon">{compressing ? '⏳' : '📷'}</span>
                <span className="upload-btn-text">
                  {compressing 
                    ? t('processing', 'Processing...')
                    : t('uploadPhotos', 'Upload Photos')}
                </span>
              </button>
              
              {editForm.existingImages.length > 0 && (
                <div className="image-previews">
                  <div className="previews-header">
                    <span>
                      {editForm.existingImages.length} {t('imagesSelected', 'images selected')}
                      {!compressing && editForm.existingImages.length < IMAGE_LIMITS.minRequired && 
                        ` (${t('moreNeeded', '{count} more needed').replace('{count}', imagesNeeded)})`}
                    </span>
                    <button 
                      type="button" 
                      className="clear-all-btn"
                      onClick={handleClearAllImages}
                      disabled={isLoading}
                    >
                      {t('clearAll', 'Clear All')}
                    </button>
                  </div>
                  <div className="previews-grid">
                    {editForm.existingImages.map((image, index) => (
                      <div key={image.id || index} className="preview-item">
                        <img src={image.preview || image.url} alt={`${t('preview')} ${index + 1}`} />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(index, image.isNew)}
                          className="remove-image-btn"
                          disabled={isLoading}
                          title={t('remove')}
                        >
                          ×
                        </button>
                        {compressing && index === editForm.existingImages.length - 1 && (
                          <div className="preview-loading-overlay">
                            <div className="spinner-tiny"></div>
                          </div>
                        )}
                      </div>
                    ))}
                    {!compressing && editForm.existingImages.length < IMAGE_LIMITS.minRequired && 
                      Array.from({ length: IMAGE_LIMITS.minRequired - editForm.existingImages.length })
                        .map((_, index) => (
                          <div key={`empty-${index}`} className="preview-item empty-slot">
                            <div className="empty-slot-content">
                              <span className="empty-slot-icon">+</span>
                              <span className="empty-slot-text">
                                {t('addPhoto', 'Add Photo')} {editForm.existingImages.length + index + 1}
                              </span>
                            </div>
                          </div>
                        ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Basic Information Section */}
        <div className="am-page-section">
          <h3>{t('itemInformation', 'Item Information')}</h3>
          <div className="am-form-grid">
            <div className="am-field full-width">
              <label>{t('title', 'Title')} *</label>
              <input
                type="text"
                value={editForm.title}
                onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                placeholder={t('titlePlaceholder', 'e.g., iPhone 13 Pro Max, Nike Air Max, etc.')}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
                required
                maxLength="100"
              />
              <div className="char-count">{editForm.title.length}/100</div>
            </div>

            <div className="am-field">
              <label>{t('mainCategory', 'Category')}</label>
              <select
                value={editForm.main_category}
                onChange={(e) => setEditForm({...editForm, main_category: e.target.value})}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              >
                <option value="">{t('selectCategory', 'Select Category')}</option>
                {mainCategories.map((cat, index) => (
                  <option key={index} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
            
            <div className="am-field">
              <label>{t('subCategory', 'Sub Category')}</label>
              <input
                type="text"
                value={editForm.sub_category}
                onChange={(e) => setEditForm({...editForm, sub_category: e.target.value})}
                placeholder={t('subCategoryPlaceholder', 'e.g., Mobile Phones, Shoes')}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
            </div>
          </div>
        </div>

        {/* COMMISSION SECTION - Only for agent-sale */}
        {isAgentSale && (
          <div className="am-page-section commission-section">
            <h3>
              <span className="commission-icon">💰</span>
              {t('commissionInformation', 'Commission Information')} *
            </h3>
            
            <div className="commission-form">
              <div className="am-field full-width">
                <label>{t('commissionType', 'Commission Type')} *</label>
                <div className="radio-group commission-type-group">
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="percentage"
                      checked={editForm.commission_type === 'percentage'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                      required
                    />
                    <span className="radio-label">
                      <span className="option-icon">📊</span>
                      {t('percentage', 'Percentage (%)')}
                    </span>
                  </label>
                  
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="fixed"
                      checked={editForm.commission_type === 'fixed'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">
                      <span className="option-icon">💵</span>
                      {t('fixedAmount', 'Fixed Amount')}
                    </span>
                  </label>
                  
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="negotiable"
                      checked={editForm.commission_type === 'negotiable'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">
                      <span className="option-icon">🤝</span>
                      {t('negotiable', 'Negotiable')}
                    </span>
                  </label>
                </div>
              </div>

              {editForm.commission_type === 'percentage' && (
                <div className="am-field commission-value-field">
                  <label>
                    {t('commissionPercentage', 'Commission Percentage')} *
                    <span className="field-hint">(0-100%)</span>
                  </label>
                  <div className="commission-input-wrapper">
                    <input
                      type="number"
                      name="commission_percentage"
                      value={editForm.commission_percentage || ''}
                      onChange={(e) => setEditForm({...editForm, commission_percentage: e.target.value})}
                      min="0"
                      max="100"
                      step="0.1"
                      disabled={isLoading}
                      className={isLoading ? 'disabled-field' : ''}
                    />
                    <span className="input-suffix">%</span>
                  </div>
                </div>
              )}

              {editForm.commission_type === 'fixed' && (
                <div className="am-field commission-value-field">
                  <label>
                    {t('commissionAmount', 'Commission Amount')} *
                  </label>
                  <div className="commission-input-wrapper">
                    <span className="input-prefix">{t('Br', 'Br')}</span>
                    <input
                      type="text"
                      name="commission_fixed_display"
                      value={formattedCommissionFixed}
                      onChange={handleCommissionFixedChange}
                      disabled={isLoading}
                      className={isLoading ? 'disabled-field' : ''}
                      inputMode="numeric"
                    />
                  </div>
                </div>
              )}

              {editForm.commission_type === 'negotiable' && (
                <div className="commission-negotiable-note">
                  <div className="note-icon">🤝</div>
                  <div className="note-content">
                    <strong>{t('commissionNegotiable', 'Commission is Negotiable')}</strong>
                  </div>
                </div>
              )}

              <div className="am-field full-width">
                <label>{t('agencyName', 'Agency/Agent Name')} <span className="optional-label">({t('optional')})</span></label>
                <input
                  type="text"
                  name="agency_name"
                  value={editForm.agency_name || ''}
                  onChange={(e) => setEditForm({...editForm, agency_name: e.target.value})}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
              </div>

              <div className="am-field full-width">
                <label>{t('licenseNumber', 'License Number')} <span className="optional-label">({t('optional')})</span></label>
                <input
                  type="text"
                  name="license_number"
                  value={editForm.license_number || ''}
                  onChange={(e) => setEditForm({...editForm, license_number: e.target.value})}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
              </div>
            </div>
          </div>
        )}

        {/* Address Section */}
        <div className="am-page-section">
          <h3>{t('address', 'Address')} *</h3>
          <div className="am-field full-width">
            <input
              type="text"
              value={editForm.address}
              onChange={(e) => setEditForm({...editForm, address: e.target.value})}
              placeholder={t('enterFullAddress', 'Enter your full address')}
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
              required
              maxLength="200"
            />
          </div>
        </div>

        {/* Pricing and Location */}
        <div className="am-page-section">
          <h3>{t('pricingLocation', 'Pricing & Location')}</h3>
          <div className="am-form-grid">
            <div className="am-field">
              <label>{isWanted ? t('budget', 'Budget') : t('price', 'Price')} *</label>
              <div className="price-input-wrapper" style={{ position: 'relative' }}>
                <span className="currency-symbol" style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: '#666',
                  fontWeight: 'bold',
                  zIndex: 1
                }}>
                  {t('Br', 'Br')}
                </span>
                <input
                  type="text"
                  name="price_display"
                  value={formattedPrice}
                  onChange={handlePriceChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  style={{ 
                    paddingLeft: '40px',
                    width: '100%'
                  }}
                  inputMode="numeric"
                  required
                />
              </div>
            </div>
            
            <div className="am-field">
              <label>{t('location', 'Location')} *</label>
              <input
                type="text"
                value={editForm.location}
                onChange={(e) => setEditForm({...editForm, location: e.target.value})}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
                required
              />
            </div>
          </div>
        </div>

        {/* Description Section */}
        <div className="am-page-section">
          <h3>{t('description', 'Description')} *</h3>
          <div className="am-field full-width">
            <textarea
              value={editForm.description}
              onChange={(e) => setEditForm({...editForm, description: e.target.value})}
              placeholder={t('descriptionPlaceholder', 'Describe your item: condition, features, etc.')}
              rows="6"
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
              required
              maxLength="2000"
            />
            <div className="char-count">{editForm.description.length}/2000</div>
          </div>
        </div>

        {/* Hidden fields for ad type */}
        {isWanted && (
          <input type="hidden" name="is_wanted_ad" value="1" />
        )}
        {isAgentSale && (
          <input type="hidden" name="is_agent_sale" value="1" />
        )}

        {/* Form Actions */}
        <div className="am-form-actions">
          <button 
            type="button" 
            onClick={() => navigate('/account')} 
            className="am-cancel-btn"
            disabled={isLoading}
          >
            {t('cancel', 'Cancel')}
          </button>
          <button 
            type="submit" 
            className={`am-save-btn ${isLoading ? 'loading' : ''} ${isAgentSale ? 'agent-submit-btn' : ''}`}
            disabled={isLoading || (!isWanted && editForm.existingImages.length < IMAGE_LIMITS.minRequired)}
          >
            {uploadingImages && <span className="spinner-small"></span>}
            {uploadingImages ? t('saving', 'Saving...') : t('saveChanges', 'Save Changes')}
          </button>
        </div>
      </form>
    </div>
  );
};

// ============================================
// MODAL COMPONENTS (unchanged)
// ============================================

export const EditProfileModal = React.memo(function EditProfileModal({
  showEditProfileModal,
  setShowEditProfileModal,
  userProfile,
  profileImage,
  editProfileForm,
  setEditProfileForm,
  handleProfileImageUpload,
  setProfileImage,
  handleUpdateProfile,
  uploadingProfile,
  t,
  profileFileInputRef,
  message
}) {
  useEffect(() => {
    if (showEditProfileModal) {
      document.body.style.overflow = 'hidden';
      document.body.classList.add('am-modal-open');
    } else {
      document.body.style.overflow = '';
      document.body.classList.remove('am-modal-open');
    }
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('am-modal-open');
    };
  }, [showEditProfileModal]);

  if (!showEditProfileModal) return null;

  return (
    <div className="am-modal-overlay" onClick={() => setShowEditProfileModal(false)}>
      <div className="am-modal am-profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="am-modal-header">
          <h3>{t?.('editProfileTitle', 'Edit Profile')}</h3>
          <button className="am-modal-close-btn" onClick={() => setShowEditProfileModal(false)}>
            ×
          </button>
        </div>
        
        <div className="am-modal-content">
          {message?.text && (
            <div className={`am-modal-message ${message.type}`}>
              {message.text}
            </div>
          )}
          
          <div className="am-profile-image-section">
            <div className="am-current-profile-image">
              {profileImage?.preview ? (
                <img src={profileImage.preview} alt="Profile preview" />
              ) : (
                <ProfileAvatar profile={userProfile} size="large" />
              )}
            </div>
            <div className="am-profile-image-controls">
              <input
                type="file"
                ref={profileFileInputRef}
                onChange={handleProfileImageUpload}
                accept="image/*"
                hidden
              />
              <button type="button" onClick={() => profileFileInputRef.current?.click()}>
                {t?.('changePhoto', 'Change Photo')}
              </button>
              {profileImage && (
                <button type="button" onClick={() => setProfileImage(null)}>
                  {t?.('remove', 'Remove')}
                </button>
              )}
            </div>
          </div>
          
          <div className="am-edit-profile-form">
            <div className="am-field">
              <label>{t?.('username', 'Username')}</label>
              <input
                type="text"
                value={editProfileForm.username}
                onChange={(e) => setEditProfileForm({...editProfileForm, username: e.target.value})}
              />
            </div>
            
            <div className="am-field">
              <label>{t?.('email', 'Email')}</label>
              <input
                type="email"
                value={editProfileForm.email}
                onChange={(e) => setEditProfileForm({...editProfileForm, email: e.target.value})}
              />
            </div>
            
            <div className="am-field">
              <label>{t?.('phone', 'Phone')}</label>
              <input
                type="tel"
                value={editProfileForm.phone}
                onChange={(e) => setEditProfileForm({...editProfileForm, phone: e.target.value})}
              />
            </div>
            
            <div className="am-field">
              <label>{t?.('location', 'Location')}</label>
              <input
                type="text"
                value={editProfileForm.location}
                onChange={(e) => setEditProfileForm({...editProfileForm, location: e.target.value})}
              />
            </div>
            
            <div className="am-field">
              <label>{t?.('bio', 'Bio')}</label>
              <textarea
                value={editProfileForm.bio}
                onChange={(e) => setEditProfileForm({...editProfileForm, bio: e.target.value})}
                rows="3"
              />
            </div>
          </div>
        </div>
        
        <div className="am-modal-footer">
          <button onClick={handleUpdateProfile} disabled={uploadingProfile || !editProfileForm.username.trim()}>
            {uploadingProfile ? (t?.('saving', 'Saving...')) : (t?.('saveChanges', 'Save Changes'))}
          </button>
          <button onClick={() => setShowEditProfileModal(false)}>
            {t?.('cancel', 'Cancel')}
          </button>
        </div>
      </div>
    </div>
  );
});

export const DeleteModal = React.memo(function DeleteModal({
  showDeleteModal,
  handleCloseDeleteModal,
  selectedListing,
  handleDeleteListing,
  isCar,
  isHouse,
  isOthers,
  getPropertyTypeLabel,
  t,
  message
}) {
  useEffect(() => {
    if (showDeleteModal) {
      document.body.style.overflow = 'hidden';
      document.body.classList.add('am-modal-open');
    } else {
      document.body.style.overflow = '';
      document.body.classList.remove('am-modal-open');
    }
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('am-modal-open');
    };
  }, [showDeleteModal]);

  if (!showDeleteModal || !selectedListing) return null;

  const getListingDisplay = () => {
    if (isCar?.(selectedListing)) {
      return `${selectedListing.make || ''} ${selectedListing.model || ''} ${selectedListing.year ? `(${selectedListing.year})` : ''}`.trim() || 'Car';
    } else if (isHouse?.(selectedListing)) {
      const type = getPropertyTypeLabel?.(selectedListing) || 'Property';
      const details = [];
      if (selectedListing.bedrooms) details.push(`${selectedListing.bedrooms} BR`);
      if (selectedListing.area) details.push(`${selectedListing.area} sq ft`);
      const detailsStr = details.length > 0 ? ` • ${details.join(' • ')}` : '';
      return `${type}${detailsStr}`;
    } else if (isOthers?.(selectedListing)) {
      return selectedListing.title || selectedListing.sub_category || 'Item';
    }
    return 'Listing';
  };

  return (
    <div className="am-modal-overlay" onClick={handleCloseDeleteModal}>
      <div className="am-modal am-delete-modal" onClick={(e) => e.stopPropagation()}>
        <div className="am-delete-modal-content">
          {message?.text && (
            <div className={`am-modal-message ${message.type}`}>
              {message.text}
            </div>
          )}
          
          <div className="am-delete-warning-icon">⚠️</div>
          <h3>{t?.('deleteConfirmation', 'Delete Confirmation')}</h3>
          <p>{t?.('deleteWarning', 'Are you sure you want to delete this listing?')}</p>
          <p className="am-delete-warning-text">
            <strong>{getListingDisplay()}</strong>
          </p>
          <p className="am-delete-warning">{t?.('cannotUndo', 'This action cannot be undone.')}</p>
          <div className="am-delete-modal-actions">
            <button onClick={handleDeleteListing} className="am-confirm-delete-btn">
              {t?.('yesDelete', 'Yes, Delete')}
            </button>
            <button onClick={handleCloseDeleteModal} className="am-cancel-delete-btn">
              {t?.('cancel', 'Cancel')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});