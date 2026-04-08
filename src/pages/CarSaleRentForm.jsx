// CarSaleRentForm.jsx - UPDATED with number formatting for price and mileage
import React, { useState, useEffect } from 'react';
import { 
  IMAGE_LIMITS, 
  FUEL_TYPES, 
  TRANSMISSION_TYPES 
} from './constants.jsx';

// Helper functions for number formatting
const formatNumberWithCommas = (value) => {
  if (!value) return '';
  // Remove existing commas and non-numeric characters except decimal point
  const number = value.toString().replace(/,/g, '').replace(/[^\d.]/g, '');
  if (!number) return '';
  
  // Split into integer and decimal parts
  const parts = number.split('.');
  // Add commas to integer part
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  // Join back with decimal part if exists
  return parts.join('.');
};

const parseFormattedNumber = (value) => {
  if (!value) return '';
  // Remove commas and return raw number string
  return value.toString().replace(/,/g, '');
};

const CarSaleRentForm = ({
  formData,
  images,
  imagePreviews,
  posting,
  compressing,
  isCheckingSubscription,
  error,
  success,
  adType,
  userAdCount,
  hasActiveSubscription,
  fileInputRef,
  t,
  getTranslatedCity,
  calculateAdPrice,
  checkPaymentRequirement,
  handleSubmit,
  handleChange,
  triggerFileInput,
  handleImageUpload,
  removeImage,
  handlePrevStep,
  setStep
}) => {
  // State for formatted display values
  const [formattedPrice, setFormattedPrice] = useState('');
  const [formattedMileage, setFormattedMileage] = useState('');
  const [formattedCommissionFixed, setFormattedCommissionFixed] = useState('');
  
  // Initialize formatted values from formData on mount or when formData changes
  useEffect(() => {
    if (formData.price) {
      setFormattedPrice(formatNumberWithCommas(formData.price));
    }
    if (formData.mileage) {
      setFormattedMileage(formatNumberWithCommas(formData.mileage));
    }
    if (formData.commission_fixed) {
      setFormattedCommissionFixed(formatNumberWithCommas(formData.commission_fixed));
    }
  }, [formData.price, formData.mileage, formData.commission_fixed]);

  const adPrice = calculateAdPrice();
  const imagesNeeded = Math.max(0, IMAGE_LIMITS.minRequired - images.length);
  const paymentRequirement = checkPaymentRequirement(adPrice);
  
  // Translate fuel types
  const fuelTypesWithLabels = FUEL_TYPES.map(type => ({
    ...type,
    label: t(type.label)
  }));
  
  // Translate transmission types
  const transmissionTypesWithLabels = TRANSMISSION_TYPES.map(type => ({
    ...type,
    label: t(type.label)
  }));

  // Determine if any loading is in progress
  const isLoading = posting || compressing || isCheckingSubscription;

  // Check if this is an agent sale
  const isAgentSale = adType === 'agent-sale';

  // Handle price change with formatting
  const handlePriceChange = (e) => {
    const rawValue = e.target.value;
    // Allow only numbers and decimal point
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    
    // Format with commas for display
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedPrice(formatted);
    
    // Store raw value without commas in formData
    handleChange({
      target: {
        name: 'price',
        value: numericValue
      }
    });
  };

  // Handle mileage change with formatting
  const handleMileageChange = (e) => {
    const rawValue = e.target.value;
    // Allow only numbers (no decimal for mileage)
    const numericValue = rawValue.replace(/[^\d]/g, '');
    
    // Format with commas for display
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedMileage(formatted);
    
    // Store raw value without commas in formData
    handleChange({
      target: {
        name: 'mileage',
        value: numericValue
      }
    });
  };

  // Handle commission fixed change with formatting
  const handleCommissionFixedChange = (e) => {
    const rawValue = e.target.value;
    // Allow only numbers and decimal point
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    
    // Format with commas for display
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedCommissionFixed(formatted);
    
    // Store raw value without commas in formData
    handleChange({
      target: {
        name: 'commission_fixed',
        value: numericValue
      }
    });
  };

  // Get button text based on state
  const getButtonText = () => {
    if (posting) return '📤 ' + (t('posting') || 'Posting...');
    if (compressing) return '⏳ ' + (t('processing') || 'Processing...');
    if (hasActiveSubscription) return t('postWithSubscription') || 'Post with Subscription';
    if (paymentRequirement.free) {
      if (isAgentSale) {
        return t('postAgentSaleFree') || 'Post Free Agent Sale Ad';
      }
      return adType === 'sale' 
        ? (t('postForSaleFree') || 'Post Free Sale Ad')
        : (t('postForRentFree') || 'Post Free Rent Ad');
    }
    return t('post') || 'Post Ad';
  };

  // Handle commission type change
  const handleCommissionTypeChange = (e) => {
    const commissionType = e.target.value;
    
    // Clear other commission fields when switching types
    const updatedFormData = {
      ...formData,
      commission_type: commissionType
    };
    
    // Clear the unused commission field
    if (commissionType === 'percentage') {
      delete updatedFormData.commission_fixed;
      setFormattedCommissionFixed(''); // Clear formatted value
    } else if (commissionType === 'fixed') {
      delete updatedFormData.commission_percentage;
    } else if (commissionType === 'negotiable') {
      delete updatedFormData.commission_percentage;
      delete updatedFormData.commission_fixed;
      setFormattedCommissionFixed(''); // Clear formatted value
    }
    
    // Create a synthetic event to pass to handleChange
    const syntheticEvent = {
      target: {
        name: 'commission_type',
        value: commissionType
      }
    };
    
    handleChange(syntheticEvent);
  };

  // Validate required fields before submission
  const validateForm = (e) => {
    e.preventDefault();
    
    const missingFields = [];
    
    // Check make
    if (!formData.make || formData.make.trim() === '') {
      missingFields.push(t('make') || 'Make');
    }
    
    // Check model
    if (!formData.model || formData.model.trim() === '') {
      missingFields.push(t('model') || 'Model');
    }
    
    // Check year
    if (!formData.year || formData.year.toString().trim() === '') {
      missingFields.push(t('year') || 'Year');
    }
    
    // Check price
    if (!formData.price || formData.price.trim() === '') {
      missingFields.push(t('price') || 'Price');
    }
    
    // For agent sales, check commission fields
    if (isAgentSale) {
      // Check commission type selection
      if (!formData.commission_type) {
        missingFields.push(t('commissionType') || 'Commission Type');
      }
      
      // Check commission value based on type
      if (formData.commission_type === 'percentage') {
        if (!formData.commission_percentage || formData.commission_percentage.trim() === '') {
          missingFields.push(t('commissionPercentage') || 'Commission Percentage');
        }
      } else if (formData.commission_type === 'fixed') {
        if (!formData.commission_fixed || formData.commission_fixed.trim() === '') {
          missingFields.push(t('commissionAmount') || 'Commission Amount');
        }
      } else if (formData.commission_type === 'negotiable') {
        // No value needed for negotiable
      }
      
      // Check agency name (optional but recommended)
      // Not required, so no validation
    }
    
    // Check address
    if (!formData.address || formData.address.trim() === '') {
      missingFields.push(t('address') || 'Address');
    }
    
    // Check fuel type
    if (!formData.fuel_type) {
      missingFields.push(t('fuelType') || 'Fuel Type');
    }
    
    // Check transmission
    if (!formData.transmission) {
      missingFields.push(t('transmission') || 'Transmission');
    }
    
    // Check images (minimum required)
    if (images.length < IMAGE_LIMITS.minRequired) {
      missingFields.push(`${t('carImages') || 'Images'} (${t('minimum') || 'minimum'} ${IMAGE_LIMITS.minRequired})`);
    }
    
    // If there are missing fields, show alert and don't submit
    if (missingFields.length > 0) {
      const message = t('pleaseFillRequiredFields') || 'Please fill in the following required fields:';
      alert(`${message}\n\n• ${missingFields.join('\n• ')}`);
      return;
    }
    
    // If all validations pass, call the original handleSubmit
    handleSubmit(e);
  };
  
  return (
    <div className="post-form-container">
      <div className="form-header">
        {/* Agent Sale Badge */}
        {isAgentSale && (
          <div className="agent-sale-badge">
            <span className="agent-icon">🏢</span>
            {t('agentSale') || 'Agent Sale'}
          </div>
        )}
        
        {hasActiveSubscription && (
          <div className="subscription-badge">
            <span className="subscription-icon">⭐</span>
            {t('activeSubscription') || 'Active Subscription'}
          </div>
        )}
      </div>

      {/* Loading overlay for compression */}
      {compressing && (
        <div className="global-loading-overlay">
          <div className="loading-content">
            <div className="spinner-medium"></div>
            <p>{t('processingImages') || 'Processing images...'}</p>
            <small>{imagePreviews.length} {t('completed') || 'completed'}</small>
          </div>
        </div>
      )}

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <form onSubmit={validateForm} className="post-form">
        {/* Basic Information Section */}
        <div className="form-section">
          
          <div className="form-grid">
            <div className="form-group">
              <label>{t('make')} *</label>
              <input
                type="text"
                name="make"
                value={formData.make || ''}
                onChange={handleChange}
                required
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
            </div>
            
            <div className="form-group">
              <label>{t('model')} *</label>
              <input
                type="text"
                name="model"
                value={formData.model || ''}
                onChange={handleChange}
                required
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
            </div>
            
            <div className="form-group">
              <label>{t('year')} *</label>
              <input
                type="number"
                name="year"
                value={formData.year || ''}
                onChange={handleChange}
                min="1900"
                max={new Date().getFullYear() + 1}
                required
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
            </div>
            
            <div className="form-group">
              <label>{t('price')} *</label>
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
                  
                </span>
                <input
                  type="text"
                  name="price_display"
                  value={formattedPrice}
                  onChange={handlePriceChange}
                  required
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  style={{ 
                    paddingLeft: '40px',
                    width: '100%'
                  }}
                  inputMode="numeric"
                />
              </div>
             
            </div>
          </div>
        </div>

        {/* COMMISSION SECTION - Only shown for agent-sale */}
        {isAgentSale && (
          <div className="form-section commission-section">
            <h3>
              <span className="commission-icon">💰</span>
              {t('commissionInformation') || 'Commission Information'} *
            </h3>
            
            <div className="commission-form">
              {/* Commission Type Selection */}
              <div className="form-group full-width">
                <label>{t('commissionType') || 'Commission Type'} *</label>
                <div className="radio-group commission-type-group">
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="percentage"
                      checked={formData.commission_type === 'percentage'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                      required
                    />
                    <span className="radio-label">
                      <span className="option-icon">📊</span>
                      {t('percentage') || 'Percentage (%)'}
                    </span>
                  </label>
                  
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="fixed"
                      checked={formData.commission_type === 'fixed'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">
                      <span className="option-icon">💵</span>
                      {t('fixedAmount') || 'Fixed Amount'}
                    </span>
                  </label>
                  
                  <label className="radio-option commission-option">
                    <input
                      type="radio"
                      name="commission_type"
                      value="negotiable"
                      checked={formData.commission_type === 'negotiable'}
                      onChange={handleCommissionTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">
                      <span className="option-icon">🤝</span>
                      {t('negotiable') || 'Negotiable'}
                    </span>
                  </label>
                </div>
              </div>

              {/* Commission Value Fields - Based on selected type */}
              {formData.commission_type === 'percentage' && (
                <div className="form-group commission-value-field">
                  <label>
                    {t('commissionPercentage') || 'Commission Percentage'} *
                    <span className="field-hint">(0-100%)</span>
                  </label>
                  <div className="commission-input-wrapper">
                    <input
                      type="number"
                      name="commission_percentage"
                      value={formData.commission_percentage || ''}
                      onChange={handleChange}
                      min="0"
                      max="100"
                      step="0.1"
                      required={formData.commission_type === 'percentage'}
                      disabled={isLoading}
                      className={isLoading ? 'disabled-field' : ''}
                    />
                    <span className="input-suffix">%</span>
                  </div>
                </div>
              )}

              {formData.commission_type === 'fixed' && (
                <div className="form-group commission-value-field">
                  <label>
                    {t('commissionAmount') || 'Commission Amount'} *
                  </label>
                  <div className="commission-input-wrapper">
                    <span className="input-prefix">{t('Br')}</span>
                    <input
                      type="text"
                      name="commission_fixed_display"
                      value={formattedCommissionFixed}
                      onChange={handleCommissionFixedChange}
                      required={formData.commission_type === 'fixed'}
                      disabled={isLoading}
                      className={isLoading ? 'disabled-field' : ''}
                      inputMode="numeric"
                    />
                  </div>
                 
                </div>
              )}

              {formData.commission_type === 'negotiable' && (
                <div className="commission-negotiable-note">
                  <div className="note-icon">🤝</div>
                  <div className="note-content">
                    <strong>{t('commissionNegotiable') || 'Commission is Negotiable'}</strong>
                  </div>
                </div>
              )}

              {/* Agency/Agent Information (Optional) */}
              <div className="form-group full-width agency-field">
                <label>{t('agencyName') || 'Agency/Agent Name'} <span className="optional-label">({t('optional')})</span></label>
                <input
                  type="text"
                  name="agency_name"
                  value={formData.agency_name || ''}
                  onChange={handleChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
              </div>

              {/* License Number (Optional) */}
              <div className="form-group full-width license-field">
                <label>{t('licenseNumber') || 'License Number'} <span className="optional-label">({t('optional')})</span></label>
                <input
                  type="text"
                  name="license_number"
                  value={formData.license_number || ''}
                  onChange={handleChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
              </div>             
              
            </div>
          </div>
        )}

        {/* Address Section - Only address field (city already selected in step 1) */}
        <div className="form-section">
          <h3>{t('address') || 'Address'} *</h3>
          <p className="section-help"></p>
          
          <div className="form-group full-width">
            <input
              type="text"
              name="address"
              value={formData.address || ''}
              onChange={handleChange}
              required
              maxLength="200"
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
            />
          </div>
        </div>

        {/* Car Details Section */}
        <div className="form-section">
        
          <div className="form-grid">
            <div className="form-group">
              <label>{t('mileage')}</label>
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
            
            {/* Fuel Type as Radio Buttons */}
            <div className="form-group full-width">
              <label>{t('fuelType')} *</label>
              <div className="radio-group">
                {fuelTypesWithLabels.map((type, index) => (
                  <label key={index} className="radio-option">
                    <input
                      type="radio"
                      name="fuel_type"
                      value={type.value}
                      checked={formData.fuel_type === type.value}
                      onChange={handleChange}
                      disabled={isLoading}
                      required
                    />
                    <span className="radio-label">{type.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Transmission as Radio Buttons */}
            <div className="form-group full-width">
              <label>{t('transmission')} *</label>
              <div className="radio-group">
                {transmissionTypesWithLabels.map((type, index) => (
                  <label key={index} className="radio-option">
                    <input
                      type="radio"
                      name="transmission"
                      value={type.value}
                      checked={formData.transmission === type.value}
                      onChange={handleChange}
                      disabled={isLoading}
                      required
                    />
                    <span className="radio-label">{type.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Images Section */}
        <div className="form-section">
          <h3>{t('carImages')} *</h3>
          <p className="section-help">
            {t('uploadClearPhotos')}
          </p>
          
          {/* Compression indicator near upload area */}
          {compressing && (
            <div className="upload-compression-indicator">
              <div className="spinner-small"></div>
              <span>{t('compressingImages') || 'Compressing images...'}</span>
            </div>
          )}
          
          <div className="images-upload-section">
            <div 
              className={`upload-area ${isLoading ? 'upload-area-disabled' : ''}`}
              onClick={() => !isLoading && triggerFileInput()}
              style={{ cursor: isLoading ? 'not-allowed' : 'pointer' }}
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
              <div className="upload-content">
                <span className="upload-icon">{compressing ? '⏳' : '📷'}</span>
                <p>
                  {compressing 
                    ? (t('processing') || 'Processing...')
                    : (t('clickToUploadImages') || 'Click to upload images')}
                </p>
                
                {images.length > 0 && images.length < IMAGE_LIMITS.minRequired && !compressing && (
                  <div className="image-count-warning">
                    ⚠️ {t('needMoreImages').replace('{count}', imagesNeeded)}
                  </div>
                )}
              </div>
            </div>
            
            {imagePreviews.length > 0 && (
              <div className="image-previews">
                <div className="previews-header">
                  <span>
                    {imagePreviews.length} {t('imageSelected')}
                    {!compressing && images.length < IMAGE_LIMITS.minRequired && 
                      ` (${t('moreNeeded').replace('{count}', imagesNeeded)})`}
                  </span>
                  <button 
                    type="button" 
                    className="clear-all-btn"
                    onClick={() => {
                      if (window.confirm(t('confirmClearAll'))) {
                        while (imagePreviews.length > 0) {
                          removeImage(0);
                        }
                      }
                    }}
                    disabled={isLoading}
                  >
                    {t('clearAll')}
                  </button>
                </div>
                <div className="previews-grid">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="preview-item">
                      <img src={preview} alt={`${t('preview')} ${index + 1}`} />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="remove-image-btn"
                        disabled={isLoading}
                        title={t('remove')}
                      >
                        ×
                      </button>
                      {compressing && index === imagePreviews.length - 1 && (
                        <div className="preview-loading-overlay">
                          <div className="spinner-tiny"></div>
                        </div>
                      )}
                    </div>
                  ))}
                  {!compressing && imagePreviews.length < IMAGE_LIMITS.minRequired && 
                    Array.from({ length: IMAGE_LIMITS.minRequired - imagePreviews.length })
                      .map((_, index) => (
                        <div key={`empty-${index}`} className="preview-item empty-slot">
                          <div className="empty-slot-content">
                            <span className="empty-slot-icon">+</span>
                            <span className="empty-slot-text">
                              {t('addPhoto')} {imagePreviews.length + index + 1}
                            </span>
                          </div>
                        </div>
                      ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Description Section */}
        <div className="form-section">
          <h3>{t('description')}</h3>
          <div className="form-group">
            <textarea
              name="description"
              value={formData.description || ''}
              onChange={handleChange}
              rows="6"
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
            />
          </div>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            onClick={handlePrevStep}
            className="back-btn"
            disabled={isLoading}
          >
            ← {t('back')}
          </button>
          <button
            type="submit"
            className={`submit-btn ${isLoading ? 'loading' : ''} ${isAgentSale ? 'agent-submit-btn' : ''}`}
            disabled={isLoading}
          >
            {posting && <span className="spinner-small"></span>}
            {getButtonText()}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CarSaleRentForm;