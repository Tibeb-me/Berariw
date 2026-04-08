// HouseSaleRentForm.jsx - UPDATED with "Other" hiding bed/bath and shop building removed
import React, { useState, useEffect } from 'react';
import { 
  IMAGE_LIMITS, 
  HOUSE_TYPES, 
  FURNISHED_OPTIONS 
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

const HouseSaleRentForm = ({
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
  const [formattedArea, setFormattedArea] = useState('');
  const [formattedCommissionFixed, setFormattedCommissionFixed] = useState('');
  
  // State for "Other" property type
  const [isOtherPropertyType, setIsOtherPropertyType] = useState(false);
  const [otherPropertyTypeValue, setOtherPropertyTypeValue] = useState('');
  
  // Initialize formatted values from formData on mount or when formData changes
  useEffect(() => {
    if (formData.price) {
      setFormattedPrice(formatNumberWithCommas(formData.price));
    }
    if (formData.area) {
      setFormattedArea(formatNumberWithCommas(formData.area));
    }
    if (formData.commission_fixed) {
      setFormattedCommissionFixed(formatNumberWithCommas(formData.commission_fixed));
    }
  }, [formData.price, formData.area, formData.commission_fixed]);

  // Check if current property type is "other" on mount or when formData.property_type changes
  useEffect(() => {
    // Check if property_type exists and is not in the standard HOUSE_TYPES
    const isOther = formData.property_type && 
                   !HOUSE_TYPES.some(type => type.value === formData.property_type) &&
                   formData.property_type !== '';
    
    setIsOtherPropertyType(isOther);
    
    // If it's other, set the other value
    if (isOther) {
      setOtherPropertyTypeValue(formData.property_type);
    } else {
      setOtherPropertyTypeValue('');
    }
  }, [formData.property_type]);

  const adPrice = calculateAdPrice();
  const imagesNeeded = Math.max(0, IMAGE_LIMITS.minRequired - images.length);
  const paymentRequirement = checkPaymentRequirement(adPrice);
  const houseTypesWithLabels = HOUSE_TYPES.map(type => ({
    ...type,
    label: t(type.label)
  }));
  const furnishedOptionsWithLabels = FURNISHED_OPTIONS.map(option => ({
    ...option,
    label: t(option.label)
  }));
  
  // Property types where bedrooms and bathrooms should be hidden
  // Removed 'shop building' - now only land, shop, warehouse, and office hide bed/bath
  const HIDE_BED_BATH_TYPES = ['land', 'shop', 'warehouse', 'office'];
  
  // Check if bedroom/bathroom fields should be shown
  // For "other" property type, we HIDE bedrooms/bathrooms (treat it like commercial/land)
  const shouldShowBedBath = formData.property_type && 
    !isOtherPropertyType && !HIDE_BED_BATH_TYPES.includes(formData.property_type);

  // Check if this is an agent sale
  const isAgentSale = adType === 'agent-sale';

  // Determine if any loading is in progress
  const isLoading = posting || compressing || isCheckingSubscription;

  // Handle property type change including "other"
  const handlePropertyTypeChange = (e) => {
    const value = e.target.value;
    
    if (value === 'other') {
      setIsOtherPropertyType(true);
      // Don't set formData.property_type yet, wait for custom input
      // Clear the property_type for now
      handleChange({
        target: {
          name: 'property_type',
          value: ''
        }
      });
    } else {
      setIsOtherPropertyType(false);
      setOtherPropertyTypeValue('');
      handleChange({
        target: {
          name: 'property_type',
          value: value
        }
      });
    }
  };

  // Handle custom property type input
  const handleOtherPropertyTypeChange = (e) => {
    const value = e.target.value;
    setOtherPropertyTypeValue(value);
    
    // Update formData with the custom value
    handleChange({
      target: {
        name: 'property_type',
        value: value
      }
    });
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

  // Handle area change with formatting
  const handleAreaChange = (e) => {
    const rawValue = e.target.value;
    // Allow only numbers and decimal point (for sqm with decimals)
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    
    // Format with commas for display
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedArea(formatted);
    
    // Store raw value without commas in formData
    handleChange({
      target: {
        name: 'area',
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

  // Validate required fields before submission with popup alerts
  const validateForm = (e) => {
    e.preventDefault();
    
    const missingFields = [];
    const invalidFields = [];
    
    // Check property type is selected
    if (!formData.property_type || formData.property_type.trim() === '') {
      missingFields.push(t('propertyType') || 'Property Type');
    }
    
    // Check price (required)
    if (!formData.price || formData.price.trim() === '') {
      missingFields.push(t('price') || 'Price');
    } else {
      // Validate price is a valid positive number
      const priceNum = parseFloat(formData.price.replace(/,/g, ''));
      if (isNaN(priceNum) || priceNum <= 0) {
        invalidFields.push(t('price') || 'Price');
      }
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
          const fixedNum = parseFloat(formData.commission_fixed.replace(/,/g, ''));
          if (isNaN(fixedNum) || fixedNum <= 0) {
            invalidFields.push(t('commissionAmount') || 'Commission Amount');
          }
        }
      }
      // No validation needed for negotiable type
    }
    
    // Check description (required)
    if (!formData.description || formData.description.trim() === '') {
      missingFields.push(t('detailedDescription') || 'Description');
    }
    
    // Check images (required)
    if (images.length < IMAGE_LIMITS.minRequired) {
      missingFields.push(t('propertyImages') || 'Property Images');
    }
    
    // Validate bedrooms ONLY if shown and a value is provided (optional)
    if (shouldShowBedBath && formData.bedrooms && formData.bedrooms.trim() !== '') {
      const bedroomsNum = parseInt(formData.bedrooms);
      if (isNaN(bedroomsNum) || bedroomsNum < 0) {
        invalidFields.push(t('bedrooms') || 'Bedrooms');
      }
    }
    
    // Validate bathrooms ONLY if shown and a value is provided (optional)
    if (shouldShowBedBath && formData.bathrooms && formData.bathrooms.trim() !== '') {
      const bathroomsNum = parseInt(formData.bathrooms);
      if (isNaN(bathroomsNum) || bathroomsNum < 0) {
        invalidFields.push(t('bathrooms') || 'Bathrooms');
      }
    }
    
    // Validate area if provided (optional)
    if (formData.area && formData.area.trim() !== '') {
      const areaNum = parseFloat(formData.area.replace(/,/g, ''));
      if (isNaN(areaNum) || areaNum <= 0) {
        invalidFields.push(t('area') || 'Area');
      }
    }
    
    // If there are missing fields, show popup alert
    if (missingFields.length > 0) {
      const message = t('pleaseFillRequiredFields') || 'Please fill in the following required fields:';
      let alertMessage = message + '\n\n';
      missingFields.forEach(field => {
        alertMessage += '• ' + field + '\n';
      });
      window.alert(alertMessage);
      return;
    }
    
    // If there are invalid fields, show popup alert
    if (invalidFields.length > 0) {
      const message = t('pleaseEnterValidValues') || 'Please enter valid values for the following fields:';
      let alertMessage = message + '\n\n';
      invalidFields.forEach(field => {
        if (field.includes(t('bedrooms')) || field.includes(t('bathrooms'))) {
          alertMessage += '• ' + field + ' (must be a positive number)\n';
        } else if (field.includes(t('commissionPercentage'))) {
          alertMessage += '• ' + field + ' (must be between 0 and 100)\n';
        } else {
          alertMessage += '• ' + field + ' (must be a valid positive number)\n';
        }
      });
      window.alert(alertMessage);
      return;
    }
    
    // If all validations pass, call the original handleSubmit
    handleSubmit(e);
  };

  return (
    <div className="post-form-container">
      <div className="form-header">
        <h2>
          {adType === 'sale' ? t('postHouseForSale') : 
           adType === 'agent-sale' ? t('postHouseForAgentSale') :
           t('postHouseForRent')}
        </h2>
        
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

      {/* Add noValidate to disable browser validation */}
      <form onSubmit={validateForm} className="post-form" noValidate>
        <div className="form-section">
          <div className="form-grid">
            {/* Property Type as Radio Buttons with "Other" option */}
            <div className="form-group full-width">
              <label>{t('propertyType')} *</label>
              <div className="property-type-options">
                {houseTypesWithLabels.map((type, index) => (
                  <label key={index} className="property-type-radio">
                    <input
                      type="radio"
                      name="property_type_radio"
                      value={type.value}
                      checked={formData.property_type === type.value && !isOtherPropertyType}
                      onChange={handlePropertyTypeChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">{type.label}</span>
                  </label>
                ))}
                
                {/* "Other" radio option */}
                <label className="property-type-radio other-option">
                  <input
                    type="radio"
                    name="property_type_radio"
                    value="other"
                    checked={isOtherPropertyType}
                    onChange={handlePropertyTypeChange}
                    disabled={isLoading}
                  />
                  <span className="radio-label">{t('other') || 'Other'}</span>
                </label>
              </div>
              
              {/* Custom input field for "Other" property type */}
              {isOtherPropertyType && (
                <div className="other-property-type-input" style={{ marginTop: '10px' }}>
                  <input
                    type="text"
                    value={otherPropertyTypeValue}
                    onChange={handleOtherPropertyTypeChange}
                    disabled={isLoading}
                    className={isLoading ? 'disabled-field' : ''}
                    required
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '4px'
                    }}
                  />
                </div>
              )}
            </div>
            
            {/* Show Bedrooms only for property types that should show them */}
            {shouldShowBedBath && (
              <div className="form-group">
                <label>
                  {t('bedrooms')}
                </label>
                <input
                  type="text"
                  name="bedrooms"
                  value={formData.bedrooms || ''}
                  onChange={handleChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  inputMode="numeric"
                  pattern="[0-9]*"
                />
              </div>
            )}
            
            {/* Show Bathrooms only for property types that should show them */}
            {shouldShowBedBath && (
              <div className="form-group">
                <label>
                  {t('bathrooms')}
                </label>
                <input
                  type="text"
                  name="bathrooms"
                  value={formData.bathrooms || ''}
                  onChange={handleChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                  inputMode="numeric"
                  pattern="[0-9]*"
                />
              </div>
            )}
            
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
              {t('commission Information') || 'Commission Information'} *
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
                    {t('commission Percentage') || 'Commission Percentage'} *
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
                    {t('commission Amount') || 'Commission Amount'} *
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
                    <p>{t('negotiableDescription') || 'Buyers can contact you to discuss the commission'}</p>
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

        <div className="form-section">
          <div className="form-grid">
            <div className="form-group">
              <label>
                {t('area')}
                <span className="field-note-optional"> ({t('sqm') || 'sqm'})</span>
              </label>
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
            <div className="form-group">
              <label>
                {t('address')}
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>{t('propertyImages')} *</h3>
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
            <button
              type="button"
              className={`upload-btn ${isLoading ? 'upload-btn-disabled' : ''}`}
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
              <span className="upload-btn-icon">{compressing ? '⏳' : '📷'}</span>
              <span className="upload-btn-text">
                {compressing 
                  ? (t('processing') || 'Processing...')
                  : (t('uploadClearPhotos') || 'Upload Clear Photos')}
              </span>
            </button>
            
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
                        // Remove all images one by one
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
                      {/* Show loading indicator on the latest image being processed */}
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

        <div className="form-section">
          <h3>{t('description')} *</h3>
          <div className="form-group">
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="6"
              required
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
           
            />
          </div>
        </div>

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
            disabled={isLoading || images.length < IMAGE_LIMITS.minRequired}
          >
            {posting && <span className="spinner-small"></span>}
            {getButtonText()}
          </button>
        </div>
      </form>
    </div>
  );
};

export default HouseSaleRentForm;