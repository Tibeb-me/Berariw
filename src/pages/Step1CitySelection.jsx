// Step1CitySelection.jsx
import React from 'react';
import { CITIES } from './constants.jsx';

const Step1CitySelection = ({
  formData,
  posting,
  isCheckingSubscription,
  hasActiveSubscription,
  t,
  getTranslatedCity,
  handleLocationChange,
  handleNextStep
}) => {
  return (
    <div className="adpost1-container">
      <div className="adpost1-header">
        
        {hasActiveSubscription && (
          <div className="subscription-badge">
            <span className="subscription-icon">⭐</span>
            <span className="subscription-text">{t('activeSubscription')}</span>
          </div>
        )}
        <h3 className="adpost1-subtitle">{t('selectYourCity')}</h3>
      </div>

      <div className="adpost1-radio-group">
        {CITIES.map((city, index) => (
          <label key={index} className="adpost1-radio-option">
            <input
              type="radio"
              name="location"
              value={city}
              checked={formData.location === city}
              onChange={() => handleLocationChange(city)}
              disabled={posting || isCheckingSubscription}
              className="adpost1-radio-input"
            />
            <span className="adpost1-radio-custom"></span>
            <span className="adpost1-radio-label">{getTranslatedCity(city)}</span>
          </label>
        ))}
      </div>

      <div className="adpost1-actions">
        <button
          type="button"
          onClick={handleNextStep}
          className="adpost1-next-btn"
          disabled={!formData.location || posting || isCheckingSubscription}
        >
          {t('next')}
        </button>
      </div>
    </div>
  );
};

export default Step1CitySelection;