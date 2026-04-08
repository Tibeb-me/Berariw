// OthersForm.jsx - UPDATED with number formatting

import React, { useState, useEffect } from 'react';
import { IMAGE_LIMITS } from './constants.jsx';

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

const OthersForm = ({
  formData,
  images,
  imagePreviews,
  posting,
  compressing,
  isCheckingSubscription,
  error,
  success,
  adType,
  hasActiveSubscription,
  fileInputRef,
  t,
  calculateAdPrice,
  checkPaymentRequirement,
  handleSubmit,
  handleChange,
  triggerFileInput,
  handleImageUpload,
  removeImage,
  handlePrevStep,
  userBalance,
  mainCategory,
  subOption,
  getTranslatedCity
}) => {
  
  // State for formatted display values
  const [formattedPrice, setFormattedPrice] = useState('');
  const [formattedCommissionFixed, setFormattedCommissionFixed] = useState('');
  // Add formatted mileage if you have a mileage field
  // const [formattedMileage, setFormattedMileage] = useState('');
  
  // Initialize formatted values from formData on mount or when formData changes
  useEffect(() => {
    if (formData.price) {
      setFormattedPrice(formatNumberWithCommas(formData.price));
    }
    if (formData.commission_fixed) {
      setFormattedCommissionFixed(formatNumberWithCommas(formData.commission_fixed));
    }
  }, [formData.price, formData.commission_fixed]);

  const imagesNeeded = Math.max(0, IMAGE_LIMITS.minRequired - images.length);
  const isLoading = posting || compressing || isCheckingSubscription;
  
  // For wanted ads, we don't need images - they'll use default
  const isWanted = adType === 'wanted';
  
  // Check if this is an agent sale
  const isAgentSale = adType === 'agent-sale';

  // Get display title based on category and ad type
  const getFormTitle = () => {
    const categoryDisplay = subOption || mainCategory || t('item');
    
    if (adType === 'sale') return `${t('postForSale')}: ${categoryDisplay}`;
    if (adType === 'agent-sale') return `${t('postForAgentSale')}: ${categoryDisplay}`;
    if (adType === 'for-rent') return `${t('postForRent')}: ${categoryDisplay}`;
    if (adType === 'wanted') return `${t('postWanted')}: ${categoryDisplay}`;
    return t('postItem');
  };

  // Get category icon
  const getCategoryIcon = () => {
    switch(mainCategory) {
      case 'electronics': return '📱';
      case 'fashion': return '👕';
      case 'furniture': return '🪑';
      case 'vehicles': return '🚗';
      case 'pets': return '🐕';
      case 'books': return '📚';
      case 'sports': return '🏀';
      case 'baby': return '🍼';
      default: return '📦';
    }
  };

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

  // Handle commission fixed amount change with formatting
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

  // Handle commission type change - FIXED
  const handleCommissionTypeChange = (e) => {
    const commissionType = e.target.value;
    
    // Create updated form data without deleting fields
    const updatedData = {
      ...formData,
      commission_type: commissionType
    };
    
    // Clear the opposite field based on selection
    if (commissionType === 'percentage') {
      updatedData.commission_fixed = '';
      setFormattedCommissionFixed(''); // Clear formatted value too
    } else if (commissionType === 'fixed') {
      updatedData.commission_percentage = '';
    } else if (commissionType === 'negotiable') {
      updatedData.commission_percentage = '';
      updatedData.commission_fixed = '';
      setFormattedCommissionFixed(''); // Clear formatted value too
    }
    
    // Update commission_type via handleChange
    handleChange({
      target: {
        name: 'commission_type',
        value: commissionType
      }
    });
    
    // Clear the other fields
    if (commissionType === 'percentage') {
      handleChange({
        target: {
          name: 'commission_fixed',
          value: ''
        }
      });
    } else if (commissionType === 'fixed') {
      handleChange({
        target: {
          name: 'commission_percentage',
          value: ''
        }
      });
    } else if (commissionType === 'negotiable') {
      handleChange({
        target: {
          name: 'commission_percentage',
          value: ''
        }
      });
      handleChange({
        target: {
          name: 'commission_fixed',
          value: ''
        }
      });
    }
  };

  // Get button text based on state
  const getButtonText = () => {
    if (posting) return '📤 ' + (t('posting') || 'Posting...');
    if (compressing) return '⏳ ' + (t('processing') || 'Processing...');
    if (hasActiveSubscription) return t('postWithSubscription') || 'Post with Subscription';
    if (paymentRequirement?.free) {
      if (isAgentSale) return t('postAgentSaleFree') || 'Post Free Agent Sale Ad';
      if (isWanted) return t('postWantedFree') || 'Post Free Wanted Ad';
      if (adType === 'sale') return t('postForSaleFree') || 'Post Free Sale Ad';
      if (adType === 'for-rent') return t('postForRentFree') || 'Post Free Rent Ad';
    }
    return t('post') || 'Post Ad';
  };

  // Validate required fields before submission
  const validateForm = (e) => {
    e.preventDefault();
    
    // DEBUG: Log formData before validation
    console.log('=== OTHERS FORM VALIDATION ===');
    console.log('Location value:', formData.location);
    console.log('Address value:', formData.address);
    console.log('Title value:', formData.title);
    console.log('Price value (raw):', formData.price);
    console.log('Price value (formatted):', formattedPrice);
    console.log('Ad Type:', adType);
    console.log('Is Wanted:', isWanted);
    console.log('Is Agent Sale:', isAgentSale);
    console.log('Commission Type:', formData.commission_type);
    console.log('Commission Percentage:', formData.commission_percentage);
    console.log('Commission Fixed (raw):', formData.commission_fixed);
    console.log('Commission Fixed (formatted):', formattedCommissionFixed);
    
    const missingFields = [];
    const invalidFields = [];
    
    // Check location from step 1 - CRITICAL
    if (!formData.location || formData.location.trim() === '') {
      console.error('LOCATION IS MISSING!');
      missingFields.push(t('city') || 'City');
      alert(t('pleaseSelectCityFirst') || 'Please select a city in step 1 first');
      handlePrevStep(); // Go back to step 1
      return;
    } else {
      console.log('Location is present:', formData.location);
    }
    
    // Check title
    if (!formData.title || formData.title.trim() === '') {
      missingFields.push(t('title') || 'Title');
    }
    
    // Check address - only for non-wanted ads
    if (!isWanted && (!formData.address || formData.address.trim() === '')) {
      missingFields.push(t('address') || 'Address');
    }
    
    // Check price/budget
    if (!formData.price || formData.price.trim() === '') {
      missingFields.push(isWanted ? (t('budget') || 'Budget') : (t('price') || 'Price'));
    } else {
      console.log('Price/Budget value (raw):', formData.price);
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
        } else {
          // Validate percentage range
          const percentageNum = parseFloat(formData.commission_percentage);
          if (isNaN(percentageNum) || percentageNum < 0 || percentageNum > 100) {
            invalidFields.push(t('commissionPercentage') || 'Commission Percentage (0-100%)');
          }
        }
      } else if (formData.commission_type === 'fixed') {
        if (!formData.commission_fixed || formData.commission_fixed.trim() === '') {
          missingFields.push(t('commissionAmount') || 'Commission Amount');
        } else {
          // Validate fixed amount is positive
          const fixedNum = parseFloat(formData.commission_fixed);
          if (isNaN(fixedNum) || fixedNum <= 0) {
            invalidFields.push(t('commissionAmount') || 'Commission Amount');
          }
        }
      }
      // No validation needed for negotiable type
    }
    
    // Check description
    if (!formData.description || formData.description.trim() === '') {
      missingFields.push(t('description') || 'Description');
    }
    
    // Check images only for non-wanted ads
    if (!isWanted && !isAgentSale && images.length < IMAGE_LIMITS.minRequired) {
      missingFields.push(t('images') || 'Images');
    }
    
    // For agent sales, images are required as well (like regular sale)
    if (isAgentSale && images.length < IMAGE_LIMITS.minRequired) {
      missingFields.push(t('images') || 'Images');
    }
    
    // If there are missing fields, show alert and don't submit
    if (missingFields.length > 0) {
      const message = t('pleaseFillRequiredFields') || 'Please fill in the following required fields:';
      alert(`${message}\n\n• ${missingFields.join('\n• ')}`);
      return;
    }
    
    // If there are invalid fields, show popup alert
    if (invalidFields.length > 0) {
      const message = t('pleaseEnterValidValues') || 'Please enter valid values for the following fields:';
      let alertMessage = message + '\n\n';
      invalidFields.forEach(field => {
        if (field.includes(t('commissionPercentage'))) {
          alertMessage += '• ' + field + ' (must be between 0 and 100)\n';
        } else {
          alertMessage += '• ' + field + ' (must be a valid positive number)\n';
        }
      });
      window.alert(alertMessage);
      return;
    }
    
    // If all validations pass, call the original handleSubmit
    console.log('Validation passed, calling handleSubmit with location:', formData.location);
    handleSubmit(e);
  };

  const adPrice = calculateAdPrice();
  const paymentRequirement = checkPaymentRequirement(adPrice);
  
  return (
    <div className="othersform-container">
      <div className="othersform-header">
        {mainCategory && subOption && (
          <div className="othersform-category-info">
            <span className="othersform-category-icon">{getCategoryIcon()}</span>
            <span className="othersform-category-name">{subOption}</span>
          </div>
        )}
        
        {/* Agent Sale Badge */}
        {isAgentSale && (
          <div className="othersform-agent-badge" style={{
            backgroundColor: '#4a6fa5',
            color: 'white',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '0.8rem',
            fontWeight: 'bold',
            marginLeft: '10px',
            display: 'inline-block'
          }}>
            <span className="agent-icon">🏢</span> {t('agentSale') || 'AGENT SALE'}
          </div>
        )}
        
        {/* Show wanted badge */}
        {isWanted && (
          <div className="othersform-wanted-badge" style={{
            backgroundColor: '#ff9800',
            color: 'white',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '0.8rem',
            fontWeight: 'bold',
            marginLeft: '10px',
            display: 'inline-block'
          }}>
            {t('wanted') || 'WANTED'}
          </div>
        )}
        
        {hasActiveSubscription && (
          <div className="othersform-subscription-badge">
            <span className="othersform-subscription-icon">⭐</span>
            {t('activeSubscription') || 'Active Subscription'}
          </div>
        )}
      </div>

      {/* Loading overlay for compression - only show for non-wanted ads */}
      {compressing && !isWanted && (
        <div className="othersform-loading-overlay">
          <div className="othersform-loading-content">
            <div className="othersform-spinner-medium"></div>
            <p>{t('processingImages') || 'Processing images...'}</p>
            <small>{imagePreviews.length} {t('completed') || 'completed'}</small>
          </div>
        </div>
      )}

      {error && <div className="othersform-error-message">{error}</div>}
      {success && <div className="othersform-success-message">{success}</div>}

      <form onSubmit={validateForm} className="othersform-form">
        
        {/* Title Field */}
        <div className="othersform-section">
          <div className="othersform-field-group">
            <label className="othersform-field-label">{t('title')} *</label>
            <input
              type="text"
              name="title"
              value={formData.title || ''}
              onChange={handleChange}
              required
              maxLength="100"
              disabled={isLoading}
              className={`othersform-text-input ${isLoading ? 'othersform-disabled-field' : ''}`}
            />
            <div className="othersform-char-count">
              {(formData.title || '').length}/100
            </div>
          </div>
        </div>

        {/* Address Section - Only show for non-wanted ads */}
        {!isWanted && (
          <div className="othersform-section">
            <h3 className="othersform-section-title">{t('address') || 'Address'} *</h3>
            <div className="othersform-field-group othersform-full-width">
              <input
                type="text"
                name="address"
                value={formData.address || ''}
                onChange={handleChange}
                required
                maxLength="200"
                disabled={isLoading}
                className={`othersform-text-input ${isLoading ? 'othersform-disabled-field' : ''}`}
              />
            </div>
          </div>
        )}

        {/* Budget/Price Field - WITH FORMATTING */}
        <div className="othersform-section">
          <h3 className="othersform-section-title">
            {isWanted ? (t('budget') || 'Budget') : (t('price') || 'Price')} *
          </h3>
          <div className="othersform-field-group">
            <div className="price-input-wrapper" style={{ position: 'relative' }}>
              <span className="currency-symbol" style={{ 
                position: 'absolute', 
                left: '12px', 
                top: '50%', 
                transform: 'translateY(-50%)',
                color: '#666',
                fontWeight: 'bold'
              }}>
              </span>
              <input
                type="text"
                name="price_display"
                value={formattedPrice}
                onChange={handlePriceChange}
                required
                disabled={isLoading}
                className={`othersform-text-input price-input-with-currency ${isLoading ? 'othersform-disabled-field' : ''}`}
                style={{ paddingLeft: '40px' }}
                inputMode="numeric"
              />
            </div>
           
          </div>
        </div>

        {/* COMMISSION SECTION - Only shown for agent-sale */}
        {isAgentSale && (
          <div className="othersform-section commission-section">
            <h3 className="othersform-section-title">
              <span className="commission-icon">💰</span>
              {t('commissionInformation') || 'Commission Information'} *
            </h3>
            
            
            <div className="commission-form">
              {/* Commission Type Selection */}
              <div className="othersform-field-group full-width">
                <label className="othersform-field-label">{t('commissionType') || 'Commission Type'} *</label>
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
                <div className="othersform-field-group commission-value-field">
                  <label className="othersform-field-label">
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
                      placeholder={t('enterPercentage') || 'e.g., 5, 10, 15'}
                      required={formData.commission_type === 'percentage'}
                      disabled={isLoading}
                      className={`othersform-text-input ${isLoading ? 'othersform-disabled-field' : ''}`}
                    />
                    <span className="input-suffix">%</span>
                  </div>
                  
                </div>
              )}

              {formData.commission_type === 'fixed' && (
                <div className="othersform-field-group commission-value-field">
                  <label className="othersform-field-label">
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
                      className={`othersform-text-input ${isLoading ? 'othersform-disabled-field' : ''}`}
                      placeholder="0"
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
              <div className="othersform-field-group full-width agency-field">
                <label className="othersform-field-label">
                  {t('agencyName') || 'Agency/Agent Name'} 
                  <span className="optional-label">({t('optional')})</span>
                </label>
                <input
                  type="text"
                  name="agency_name"
                  value={formData.agency_name || ''}
                  onChange={handleChange}
                  
                  disabled={isLoading}
                  className={`othersform-text-input ${isLoading ? 'othersform-disabled-field' : ''}`}
                />
              
              </div>

              {/* License Number (Optional) */}
              <div className="othersform-field-group full-width license-field">
                <label className="othersform-field-label">
                  {t('licenseNumber') || 'License Number'} 
                  <span className="optional-label">({t('optional')})</span>
                </label>
                <input
                  type="text"
                  name="license_number"
                  value={formData.license_number || ''}
                  onChange={handleChange}
                  disabled={isLoading}
                  className={`othersform-text-input ${isLoading ? 'othersform-disabled-field' : ''}`}
                />
                
              </div>

            
            </div>
          </div>
        )}

        {/* ===== CONDITIONAL IMAGE SECTION ===== */}
        {!isWanted ? (
          /* For Sale/Rent/AgentSale - Show image upload with requirements */
          <div className="othersform-section">
            <h3 className="othersform-section-title">{t('images')} *</h3>
            <p className="othersform-section-help">
              {t('uploadClearPhotos')} ({t('minimum')} {IMAGE_LIMITS.minRequired} {t('images')})
            </p>
           
            {/* Compression indicator near upload area */}
            {compressing && (
              <div className="othersform-compression-indicator">
                <div className="othersform-spinner-small"></div>
                <span>{t('compressingImages') || 'Compressing images...'}</span>
              </div>
            )}
            
            <div className="othersform-images-upload-section">
              <button
                type="button"
                className={`othersform-upload-btn ${isLoading ? 'othersform-upload-btn-disabled' : ''}`}
                onClick={() => !isLoading && triggerFileInput()}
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
                <span className="othersform-upload-btn-icon">{compressing ? '⏳' : '📷'}</span>
                <span className="othersform-upload-btn-text">
                  {compressing 
                    ? (t('processing') || 'Processing...')
                    : (t('uploadClearPhotos') || 'Upload Clear Photos')}
                </span>
              </button>
              
              {imagePreviews.length > 0 && (
                <div className="othersform-image-previews">
                  <div className="othersform-previews-header">
                    <span>
                      {imagePreviews.length} {t('imageSelected')}
                      {!compressing && images.length < IMAGE_LIMITS.minRequired && 
                        ` (${t('moreNeeded').replace('{count}', imagesNeeded)})`}
                    </span>
                    <button 
                      type="button" 
                      className="othersform-clear-all-btn"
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
                  <div className="othersform-previews-grid">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="othersform-preview-item">
                        <img src={preview} alt={`${t('preview')} ${index + 1}`} />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="othersform-remove-image-btn"
                          disabled={isLoading}
                          title={t('remove')}
                        >
                          ×
                        </button>
                        {compressing && index === imagePreviews.length - 1 && (
                          <div className="othersform-preview-loading-overlay">
                            <div className="othersform-spinner-tiny"></div>
                          </div>
                        )}
                      </div>
                    ))}
                    {!compressing && imagePreviews.length < IMAGE_LIMITS.minRequired && 
                      Array.from({ length: IMAGE_LIMITS.minRequired - imagePreviews.length })
                        .map((_, index) => (
                          <div key={`empty-${index}`} className="othersform-preview-item empty-slot">
                            <div className="othersform-empty-slot-content">
                              <span className="othersform-empty-slot-icon">+</span>
                              <span className="othersform-empty-slot-text">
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
        ) : null /* For Wanted - Completely remove image section */}

        {/* Description Field */}
        <div className="othersform-section">
          <h3 className="othersform-section-title">{t('description')} *</h3>
          <div className="othersform-field-group">
            <textarea
              name="description"
              value={formData.description || ''}
              onChange={handleChange}
              rows="6"
              required
              maxLength="2000"
              disabled={isLoading}
              className={`othersform-textarea ${isLoading ? 'othersform-disabled-field' : ''}`}
            
            />
            <div className="othersform-char-count">
              {(formData.description || '').length}/2000
            </div>
          </div>
        </div>

        {/* Hidden input to indicate ad type for backend */}
        {isWanted && (
          <input type="hidden" name="is_wanted_ad" value="1" />
        )}
        {isAgentSale && (
          <input type="hidden" name="is_agent_sale" value="1" />
        )}

        {/* Action Buttons */}
        <div className="othersform-actions">
          <button
            type="button"
            onClick={handlePrevStep}
            className="othersform-back-btn"
            disabled={isLoading}
          >
            ← {t('back')}
          </button>
          <button
            type="submit"
            className={`othersform-submit-btn ${isLoading ? 'othersform-loading' : ''} ${isAgentSale ? 'agent-submit-btn' : ''}`}
            disabled={isLoading || (!isWanted && images.length < IMAGE_LIMITS.minRequired)}
          >
            {posting && <span className="othersform-spinner-small"></span>}
            {getButtonText()}
          </button>
        </div>
      </form>
    </div>
  );
};

export default OthersForm;