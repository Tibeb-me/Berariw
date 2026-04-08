// HouseWantedForm.jsx - UPDATED with number formatting for budget only
import React, { useState, useEffect } from 'react';
import { HOUSE_TYPES } from './constants.jsx';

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

const HouseWantedForm = ({
  formData,
  images,
  imagePreviews,
  posting,
  compressing,
  isCheckingSubscription,
  error,
  success,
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
  // State for formatted budget only
  const [formattedBudget, setFormattedBudget] = useState('');
  
  // Initialize formatted budget from formData on mount or when formData changes
  useEffect(() => {
    if (formData.price) {
      setFormattedBudget(formatNumberWithCommas(formData.price));
    }
  }, [formData.price]);

  const adPrice = calculateAdPrice();
  const paymentRequirement = checkPaymentRequirement(adPrice);
  const houseTypesWithLabels = HOUSE_TYPES.map(type => ({
    ...type,
    label: t(type.label)
  }));

  // Property types where bedrooms and bathrooms should be hidden
  const HIDE_BED_BATH_TYPES = ['land', 'shop', 'warehouse'];
  
  // Check if bedroom/bathroom fields should be shown
  const shouldShowBedBath = formData.property_type && 
    !HIDE_BED_BATH_TYPES.includes(formData.property_type);

  // Determine if any loading is in progress
  const isLoading = posting || compressing || isCheckingSubscription;

  // Handle budget change with formatting
  const handleBudgetChange = (e) => {
    const rawValue = e.target.value;
    // Allow only numbers and decimal point
    const numericValue = rawValue.replace(/[^\d.]/g, '');
    
    // Format with commas for display
    const formatted = formatNumberWithCommas(numericValue);
    setFormattedBudget(formatted);
    
    // Store raw value without commas in formData
    handleChange({
      target: {
        name: 'price',
        value: numericValue
      }
    });
  };

  // Get button text based on state
  const getButtonText = () => {
    if (posting) return '📤 ' + (t('posting') || 'Posting...');
    if (compressing) return '⏳ ' + (t('processing') || 'Processing...');
    if (hasActiveSubscription) return t('postWithSubscription') || 'Post with Subscription';
    if (paymentRequirement.free) return t('postWantedAdFree') || 'Post Free Wanted Ad';
    return t('post') || 'Post Ad';
  };

  // Validate required fields before submission with popup alerts
  const validateForm = (e) => {
    e.preventDefault();
    
    // Debug logs
    console.log('=== HOUSE WANTED FORM VALIDATION ===');
    console.log('Property Type:', formData.property_type);
    console.log('Bedrooms value:', formData.bedrooms);
    console.log('Bathrooms value:', formData.bathrooms);
    console.log('Area value:', formData.area);
    console.log('Budget value (raw):', formData.price);
    console.log('Budget value (formatted):', formattedBudget);
    
    const missingFields = [];
    
    // Check bedrooms ONLY for property types that are NOT in HIDE_BED_BATH_TYPES
    // MODIFIED: Check if empty, allow any string value
    if (shouldShowBedBath) {
      if (!formData.bedrooms || formData.bedrooms.trim() === '') {
        missingFields.push(t('bedrooms') || 'Bedrooms');
      } else {
        console.log('Bedrooms value accepted (any string):', formData.bedrooms);
      }
    }
    
    // Check budget/price - MODIFIED: Allow any string, just check not empty
    if (!formData.price || formData.price.trim() === '') {
      missingFields.push(t('yourBudget') || 'Budget');
    } else {
      console.log('Budget value accepted (any string):', formData.price);
    }
    
    // Check description (required)
    if (!formData.description || formData.description.trim() === '') {
      missingFields.push(t('detailedDescription') || 'Description');
    }
    
    // Bathrooms and area are optional - no validation needed
    if (formData.bathrooms) {
      console.log('Bathrooms value (optional, any string):', formData.bathrooms);
    }
    if (formData.area) {
      console.log('Area value (optional, any string):', formData.area);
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
    
    // If all validations pass, call the original handleSubmit
    console.log('Validation passed, calling handleSubmit');
    handleSubmit(e);
  };
  
  return (
    <div className="post-form-container">
     
     

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <form onSubmit={validateForm} className="post-form wanted-form">
        <div className="form-section">
          
          <div className="form-grid">
            {/* Property Type as Radio Buttons */}
            <div className="form-group full-width">
              <label>{t('propertyType')}</label>
              <div className="property-type-options">
                {houseTypesWithLabels.map((type, index) => (
                  <label key={index} className="property-type-radio">
                    <input
                      type="radio"
                      name="property_type"
                      value={type.value}
                      checked={formData.property_type === type.value}
                      onChange={handleChange}
                      disabled={isLoading}
                    />
                    <span className="radio-label">{type.label}</span>
                  </label>
                ))}
              </div>
            </div>
            
            {/* Show Bedrooms only for property types that require them */}
            {shouldShowBedBath && (
              <div className="form-group">
                <label>{t('bedrooms')} *</label>
                <input
                  type="text"
                  name="bedrooms"
                  value={formData.bedrooms || ''}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
          
              </div>
            )}
            
            {/* Show Bathrooms only for property types that require them */}
            {shouldShowBedBath && (
              <div className="form-group">
                <label>{t('bathrooms')}</label>
                <input
                  type="text"
                  name="bathrooms"
                  value={formData.bathrooms || ''}
                  onChange={handleChange}
                  disabled={isLoading}
                  className={isLoading ? 'disabled-field' : ''}
                />
               
              </div>
            )}
            
            <div className="form-group">
              <label>{t('area')}</label>
              <input
                type="text"
                name="area"
                value={formData.area || ''}
                onChange={handleChange}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
              
            </div>
            
            <div className="form-group">
              <label>{t('yourBudget')} *</label>
              <div className="budget-input-wrapper" style={{ position: 'relative' }}>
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
                  name="budget_display"
                  value={formattedBudget}
                  onChange={handleBudgetChange}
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

      

        <div className="form-section">
          <h3>{t('detailedDescription')} *</h3>
          <div className="form-group">
            <textarea
              name="description"
              value={formData.description || ''}
              onChange={handleChange}
              rows="8"
              required
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
            />
            <div className="char-count">
              {(formData.description || '').length}/1000 {t('characters')}
            </div>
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
            className={`submit-btn ${isLoading ? 'loading' : ''}`}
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

export default HouseWantedForm;