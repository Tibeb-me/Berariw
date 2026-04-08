// CarWantedForm.jsx - UPDATED with number formatting for budget
import React, { useState, useEffect } from 'react';
import { IMAGE_LIMITS, FUEL_TYPES, TRANSMISSION_TYPES } from './constants.jsx';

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

const CarWantedForm = ({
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
  // State for formatted display values
  const [formattedBudget, setFormattedBudget] = useState('');
  
  // Initialize formatted budget from formData on mount or when formData changes
  useEffect(() => {
    if (formData.price) {
      setFormattedBudget(formatNumberWithCommas(formData.price));
    }
  }, [formData.price]);

  const adPrice = calculateAdPrice();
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

  // Validate required fields before submission
  const validateForm = (e) => {
    e.preventDefault();
    
    // Debug logs
    console.log('=== CAR WANTED FORM VALIDATION ===');
    console.log('Make value:', formData.make);
    console.log('Model value:', formData.model);
    console.log('Year value:', formData.year);
    console.log('Budget value (raw):', formData.price);
    console.log('Budget value (formatted):', formattedBudget);
    
    const missingFields = [];
    
    // Check budget/price - MODIFIED: Allow any string, just check not empty
    if (!formData.price || formData.price.trim() === '') {
      missingFields.push(t('yourBudget') || 'Budget');
    } else {
      console.log('Budget accepted (any string):', formData.price);
    }
    
    // Check description
    if (!formData.description || formData.description.trim() === '') {
      missingFields.push(t('detailedDescription') || 'Description');
    }
    
    // Optional fields - log them if present
    if (formData.make) {
      console.log('Make (optional, any string):', formData.make);
    }
    if (formData.model) {
      console.log('Model (optional, any string):', formData.model);
    }
    if (formData.year) {
      console.log('Year (optional, any string):', formData.year);
    }
    if (formData.fuel_type) {
      console.log('Fuel type selected:', formData.fuel_type);
    }
    if (formData.transmission) {
      console.log('Transmission selected:', formData.transmission);
    }
    
    // If there are missing fields, show alert and don't submit
    if (missingFields.length > 0) {
      const message = t('pleaseFillRequiredFields') || 'Please fill in the following required fields:';
      alert(`${message}\n\n• ${missingFields.join('\n• ')}`);
      return;
    }
    
    // If all validations pass, call the original handleSubmit
    console.log('Validation passed, calling handleSubmit');
    handleSubmit(e);
  };
  
  return (
    <div className="post-form-container">
      <div className="form-header">
        {hasActiveSubscription && (
          <div className="subscription-badge">
            <span className="subscription-icon">⭐</span>
            {t('activeSubscription') || 'Active Subscription'}
          </div>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <form onSubmit={validateForm} className="post-form wanted-form">
        {/* Car Specifications Section */}
        <div className="form-section">
          <div className="form-grid">
            <div className="form-group">
              <label>{t('carMake')}</label>
              <input
                type="text"
                name="make"
                value={formData.make || ''}
                onChange={handleChange}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
            </div>
            <div className="form-group">
              <label>{t('carModel')}</label>
              <input
                type="text"
                name="model"
                value={formData.model || ''}
                onChange={handleChange}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
            </div>
            <div className="form-group">
              <label>{t('yearRange')}</label>
              <input
                type="text"
                name="year"
                value={formData.year || ''}
                onChange={handleChange}
                disabled={isLoading}
                className={isLoading ? 'disabled-field' : ''}
              />
            </div>
            <div className="form-group">
              <label>{t('yourBudget')} *</label>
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

        {/* Preferred Car Details Section */}
        <div className="form-section">
          <div className="form-grid">
            {/* Fuel Type as Radio Buttons */}
            <div className="form-group full-width">
              <label>{t('fuelType')}</label>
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
                    />
                    <span className="radio-label">{type.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Transmission as Radio Buttons */}
            <div className="form-group full-width">
              <label>{t('transmission')}</label>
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
                    />
                    <span className="radio-label">{type.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Description Section */}
        <div className="form-section">
          <h3>{t('detailedDescription')} *</h3>
          <div className="form-group">
            <textarea
              name="description"
              value={formData.description || ''}
              onChange={handleChange}
              rows="8"
              required
              maxLength="1000"
              disabled={isLoading}
              className={isLoading ? 'disabled-field' : ''}
            />
            <div className="char-count">
              {(formData.description || '').length}/1000 {t('characters')}
            </div>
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

export default CarWantedForm;