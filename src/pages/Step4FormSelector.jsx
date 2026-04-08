// Step4FormSelector.jsx - UPDATED with agent-sale support
import React from 'react';
import CarWantedForm from './CarWantedForm.jsx';
import CarSaleRentForm from './CarSaleRentForm.jsx';
import HouseWantedForm from './HouseWantedForm.jsx';
import HouseSaleRentForm from './HouseSaleRentForm.jsx';
import OthersForm from './OthersForm.jsx';

const Step4FormSelector = ({
  propertyType,
  adType,
  subCategory,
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
  setStep,
  userBalance
}) => {
  
  // ===== EXTRACT MAIN CATEGORY AND SUB-OPTION FROM subCategory =====
  // subCategory format: "categoryId:subOption" e.g., "electronics:Mobile Phones"
  const getMainCategory = () => {
    if (!subCategory) return null;
    return subCategory.split(':')[0];
  };

  const getSubOption = () => {
    if (!subCategory) return null;
    return subCategory.split(':')[1] || null;
  };

  const mainCategory = getMainCategory();
  const subOption = getSubOption();

  // ===== PASS PROPS TO CHILD COMPONENTS =====
  // All components receive the same common props including adType
  const commonProps = {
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
    setStep,
    userBalance,
    adType // Include adType in common props for all components
  };

  // ===== RENDER APPROPRIATE FORM BASED ON PROPERTY TYPE AND AD TYPE =====
  
  // CAR forms
  if (propertyType === 'car') {
    // For wanted ads, use CarWantedForm
    if (adType === 'wanted') {
      return <CarWantedForm {...commonProps} />;
    }
    // For sale, rent, and agent-sale, use CarSaleRentForm
    else {
      return <CarSaleRentForm {...commonProps} />;
    }
  }
  
  // HOUSE forms
  if (propertyType === 'house') {
    // For wanted ads, use HouseWantedForm
    if (adType === 'wanted') {
      return <HouseWantedForm {...commonProps} />;
    }
    // For sale, rent, and agent-sale, use HouseSaleRentForm
    else {
      return <HouseSaleRentForm {...commonProps} />;
    }
  }
  
  // OTHERS forms
  if (propertyType === 'others') {
    return (
      <OthersForm 
        {...commonProps}
        // Pass additional props specific to OthersForm
        mainCategory={mainCategory}
        subOption={subOption}
      />
    );
  }
  
  // Fallback for any invalid property type
  return (
    <div className="error-message">
      {t('invalidPropertyType') || 'Invalid property type selected'}
    </div>
  );
};

export default Step4FormSelector;