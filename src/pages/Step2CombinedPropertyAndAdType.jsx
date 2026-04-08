import React, { useState } from 'react';
import { PROPERTY_TYPES, CAR_AD_TYPES } from './constants.jsx';

const Step2CombinedPropertyAndAdType = ({
  propertyType,
  adType,
  subCategory,
  posting,
  isCheckingSubscription,
  t,  // This now comes from our useTranslation hook
  handlePropertyTypeChange,
  handleAdTypeChange,
  handleSubCategoryChange,
  handlePrevStep,
  handleNextStep
}) => {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [otherCategoryValue, setOtherCategoryValue] = useState('');

  // Property types with translated labels
  const propertyTypesWithLabels = PROPERTY_TYPES.map(type => ({
    ...type,
    label: t(type.label)  // This will use our translation system
  }));

  // Ad types with translated labels
  const adTypesWithLabels = CAR_AD_TYPES.map(type => ({
    ...type,
    label: t(type.label)  // This will use our translation system
  }));

  // Others sub-categories with translations
  const othersSubCategories = [
    { 
      id: 'electronics', 
      icon: '📱', 
      name: t('electronics', 'Electronics'), 
      subOptions: [
        t('mobilePhones', 'Mobile Phones'),
        t('laptopsComputers', 'Laptops & Computers'),
        t('tvsHomeTheater', 'TVs & Home Theater'),
        t('cameras', 'Cameras'),
        t('audioEquipment', 'Audio Equipment'),
        t('gamingConsoles', 'Gaming Consoles')
      ] 
    },
    { 
      id: 'fashion', 
      icon: '👕', 
      name: t('fashionClothing', 'Fashion & Clothing'), 
      subOptions: [
        t('mensClothing', "Men's Clothing"),
        t('womensClothing', "Women's Clothing"),
        t('kidsClothing', "Kids' Clothing"),
        t('shoes', 'Shoes'),
        t('watches', 'Watches'),
        t('bagsAccessories', 'Bags & Accessories')
      ] 
    },
    { 
      id: 'furniture', 
      icon: '🪑', 
      name: t('furnitureHome', 'Furniture & Home'), 
      subOptions: [
        t('livingRoomFurniture', 'Living Room Furniture'),
        t('bedroomFurniture', 'Bedroom Furniture'),
        t('kitchenAppliances', 'Kitchen Appliances'),
        t('refrigerators', 'Refrigerators'),
        t('washingMachines', 'Washing Machines'),
        t('airConditioners', 'Air Conditioners')
      ] 
    },
    { 
      id: 'vehicles', 
      icon: '🚗', 
      name: t('vehiclesOther', 'Vehicles (Other)'), 
      subOptions: [
        t('motorcycles', 'Motorcycles'),
        t('bicycles', 'Bicycles'),
        t('trucks', 'Trucks'),
        t('heavyEquipment', 'Heavy Equipment')
      ] 
    },
    { 
      id: 'pets', 
      icon: '🐕', 
      name: t('petsAnimals', 'Pets & Animals'), 
      subOptions: [
        t('dogs', 'Dogs'),
        t('cats', 'Cats'),
        t('birds', 'Birds'),
        t('petSupplies', 'Pet Supplies')
      ] 
    },
    { 
      id: 'books', 
      icon: '📚', 
      name: t('booksMedia', 'Books & Media'), 
      subOptions: [
        t('books', 'Books'),
        t('dvdsBlurays', 'DVDs/Blu-rays'),
        t('music', 'Music')
      ] 
    },
    { 
      id: 'sports', 
      icon: '🏀', 
      name: t('sportsHobbies', 'Sports & Hobbies'), 
      subOptions: [
        t('sportsEquipment', 'Sports Equipment'),
        t('gymEquipment', 'Gym Equipment'),
        t('musicalInstruments', 'Musical Instruments')
      ] 
    },
    { 
      id: 'baby', 
      icon: '🍼', 
      name: t('babyKids', 'Baby & Kids'), 
      subOptions: [
        t('babyGear', 'Baby Gear'),
        t('toys', 'Toys'),
        t('kidsFurniture', 'Kids Furniture')
      ] 
    }
  ];

  // Add "Other" category option
  const otherCategory = {
    id: 'other',
    icon: '✏️',
    name: t('other', 'Other')
  };

  // Check if next button should be disabled
  const isNextDisabled = 
    !propertyType || 
    !adType || 
    (propertyType === 'others' && !subCategory) || 
    (propertyType === 'others' && showOtherInput && !otherCategoryValue) ||
    posting || 
    isCheckingSubscription;

  // Handle property type change
  const onPropertyTypeChange = (type) => {
    if (!posting && !isCheckingSubscription) {
      handlePropertyTypeChange(type);
      handleAdTypeChange('');
      handleSubCategoryChange('');
      setSelectedCategory(null);
      setShowOtherInput(false);
      setOtherCategoryValue('');
    }
  };

  // Handle category selection
  const onCategorySelect = (catId) => {
    if (!posting && !isCheckingSubscription) {
      if (catId === 'other') {
        setShowOtherInput(true);
        setSelectedCategory(null);
        handleSubCategoryChange('');
      } else {
        setSelectedCategory(catId);
        setShowOtherInput(false);
        handleSubCategoryChange('');
        setOtherCategoryValue('');
      }
    }
  };

  // Handle back to categories
  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setShowOtherInput(false);
    setOtherCategoryValue('');
    handleSubCategoryChange('');
  };

  // Handle other category input change
  const handleOtherCategoryChange = (e) => {
    const value = e.target.value;
    setOtherCategoryValue(value);
    // Pass the custom category value up to parent
    handleSubCategoryChange(`other:${value}`);
  };

  return (
    <div className="combined-step">
      <div className="step-header">
        <h2>{t('whatToPost', 'What would you like to post?')}</h2>
        
      </div>

      {/* PROPERTY TYPE SECTION */}
      <div className="combined-section">
        <h3 className="section-title">
          {t('selectPropertyType', 'Select Property Type')}
          <span className="required-star">*</span>
        </h3>
        <div className="radio-group">
          {propertyTypesWithLabels.map((type, index) => (
            <label key={index} className={`radio-label ${propertyType === type.value ? 'selected' : ''}`}>
              <input
                type="radio"
                name="propertyType"
                value={type.value}
                checked={propertyType === type.value}
                onChange={() => onPropertyTypeChange(type.value)}
                disabled={posting || isCheckingSubscription}
              />
              <span className="radio-text">{type.label}</span>
              {type.value === 'car' && <span className="radio-icon">🚗</span>}
              {type.value === 'house' && <span className="radio-icon">🏠</span>}
              {type.value === 'others' && <span className="radio-icon">📦</span>}
            </label>
          ))}
        </div>
      </div>

      {/* OTHERS CATEGORY SECTION - Only shown when 'others' is selected */}
      {propertyType === 'others' && (
        <div className="combined-section others-section">
          <h3 className="section-title">
            {selectedCategory || showOtherInput
              ? t('selectSpecific', 'Select specific category')
              : t('selectCategory', 'Select Category')
            }
            <span className="required-star">*</span>
          </h3>

          {/* Show categories grid only when no category is selected and other input is not shown */}
          {!selectedCategory && !showOtherInput && (
            <div className="others-grid">
              {othersSubCategories.map(cat => (
                <div
                  key={cat.id}
                  className="category-card"
                  onClick={() => onCategorySelect(cat.id)}
                  role="button"
                  tabIndex={0}
                  onKeyPress={(e) => e.key === 'Enter' && onCategorySelect(cat.id)}
                >
                  <div className="category-icon">{cat.icon}</div>
                  <div className="category-name">{cat.name}</div>
                </div>
              ))}
              
              {/* Other Category Card */}
              <div
                key={otherCategory.id}
                className="category-card other-card"
                onClick={() => onCategorySelect(otherCategory.id)}
                role="button"
                tabIndex={0}
                onKeyPress={(e) => e.key === 'Enter' && onCategorySelect(otherCategory.id)}
              >
                <div className="category-icon">{otherCategory.icon}</div>
                <div className="category-name">{otherCategory.name}</div>
              </div>
            </div>
          )}

          {/* Show selected category header with back button when category is selected */}
          {selectedCategory && !showOtherInput && (
            <>
              <div className="selected-category-header">
                <button 
                  className="back-to-categories-btn"
                  onClick={handleBackToCategories}
                  disabled={posting || isCheckingSubscription}
                >
                  ← {t('backToCategories', 'Back to Categories')}
                </button>
                <div className="selected-category-info">
                  <span className="selected-category-icon">
                    {othersSubCategories.find(cat => cat.id === selectedCategory)?.icon}
                  </span>
                  <span className="selected-category-name">
                    {othersSubCategories.find(cat => cat.id === selectedCategory)?.name}
                  </span>
                </div>
              </div>

              {/* Sub-options for selected category */}
              <div className="sub-options-container">
                <h4 className="sub-options-title">
                  {t('selectSpecific', 'Select specific category')}
                </h4>
                <div className="sub-options-list">
                  {othersSubCategories.find(cat => cat.id === selectedCategory)?.subOptions.map((option, idx) => {
                    // Create a value that includes both category and option
                    const optionValue = `${selectedCategory}:${option}`;
                    return (
                      <label key={idx} className={`sub-option-row ${subCategory === optionValue ? 'selected' : ''}`}>
                        <input
                          type="radio"
                          name="subCategory"
                          value={optionValue}
                          checked={subCategory === optionValue}
                          onChange={() => handleSubCategoryChange(optionValue)}
                          disabled={posting || isCheckingSubscription}
                        />
                        <span className="sub-option-text">{option}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Show Other Category Input */}
          {showOtherInput && (
            <>
              <div className="selected-category-header">
                <button 
                  className="back-to-categories-btn"
                  onClick={handleBackToCategories}
                  disabled={posting || isCheckingSubscription}
                >
                  ← {t('backToCategories', 'Back to Categories')}
                </button>
                <div className="selected-category-info">
                  <span className="selected-category-icon">{otherCategory.icon}</span>
                  <span className="selected-category-name">{otherCategory.name}</span>
                </div>
              </div>

              <div className="other-category-input-container">
                <h4 className="sub-options-title">
                  {t('enterCategory', 'Enter custom category')}
                </h4>
                <input
                  type="text"
                  className="other-category-input"
                  
                  value={otherCategoryValue}
                  onChange={handleOtherCategoryChange}
                  disabled={posting || isCheckingSubscription}
                  autoFocus
                />
                {otherCategoryValue && (
                  <p className="input-hint">
                    {t('customCategorySelected', 'Custom category:')} {otherCategoryValue}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* AD TYPE SECTION */}
      <div className="combined-section">
        <h3 className="section-title">
          {t('selectAdType', 'Select Ad Type')}
          <span className="required-star">*</span>
        </h3>
        <div className="radio-group">
          {adTypesWithLabels.map((type, index) => (
            <label key={index} className={`radio-label ${adType === type.value ? 'selected' : ''}`}>
              <input
                type="radio"
                name="adType"
                value={type.value}
                checked={adType === type.value}
                onChange={() => !posting && !isCheckingSubscription && handleAdTypeChange(type.value)}
                disabled={posting || isCheckingSubscription}
              />
              <span className="radio-text">{type.label}</span>
              {type.value === 'sale' && <span className="radio-icon">💰</span>}
              {type.value === 'agent-sale' && <span className="radio-icon">🏢</span>}
              {type.value === 'for-rent' && <span className="radio-icon">🔑</span>}
              {type.value === 'wanted' && <span className="radio-icon">🔍</span>}
            </label>
          ))}
        </div>
      </div>

      {/* ERROR MESSAGES */}
      <div className="validation-messages">
        {!propertyType && propertyType !== '' && (
          <p className="error-message">{t('pleaseSelectPropertyType', 'Please select property type')}</p>
        )}
        {propertyType === 'others' && !subCategory && !showOtherInput && (
          <p className="error-message">{t('pleaseSelectCategory', 'Please select a category')}</p>
        )}
        {propertyType === 'others' && showOtherInput && !otherCategoryValue && (
          <p className="error-message">{t('pleaseEnterCategory', 'Please enter a category')}</p>
        )}
        {!adType && adType !== '' && (
          <p className="error-message">{t('pleaseSelectAdType', 'Please select ad type')}</p>
        )}
      </div>

      {/* ACTION BUTTONS */}
      <div className="step-actions">
        <button 
          type="button" 
          className="back-btn" 
          onClick={handlePrevStep} 
          disabled={posting || isCheckingSubscription}
        >
          ← {t('back', 'Back')}
        </button>
        
        <button 
          type="button" 
          className="next-btn" 
          onClick={handleNextStep} 
          disabled={isNextDisabled}
        >
          {t('next', 'Next')} →
        </button>
      </div>

      {/* Loading overlay */}
      {(posting || isCheckingSubscription) && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <p>{posting ? t('posting', 'Posting...') : t('checking', 'Checking...')}</p>
        </div>
      )}
    </div>
  );
};

export default Step2CombinedPropertyAndAdType;