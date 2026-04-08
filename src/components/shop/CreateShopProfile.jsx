import React, { useState, useContext, useCallback, useRef } from 'react';
import { AuthContext } from '../../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import './shop.css';

// ==================== TRANSLATIONS ====================
const translations = {
  en: {
    createShopProfile: 'Create Profile',
    agent: 'Agent',
    wholesaler: 'Wholesaler',
    agentName: 'Full Name',
    businessName: 'Business Name',
    agentNamePlaceholder: 'John Doe',
    businessNamePlaceholder: 'Your Business Name',
    location: 'Location',
    locationPlaceholder: 'City, Area',
    specialization: 'Specialization',
    specializationPlaceholder: 'Real Estate, Cars',
    category: 'Category',
    categoryPlaceholder: 'Electronics, Fashion',
    contactPhone: 'Phone',
    contactEmail: 'Email',
    description: 'Bio',
    descriptionPlaceholder: 'Tell about yourself or business...',
    profileImage: 'Photo',
    uploadImage: 'Upload',
    changeImage: 'Change',
    removeImage: 'Remove',
    createProfile: 'Create',
    creating: 'Creating...',
    back: 'Cancel',
    required: 'Name is required',
    imageSizeError: 'Image must be less than 5MB',
    imageTypeError: 'Please select a valid image',
    profileCreationFailed: 'Failed to create profile'
  },
  am: {
    createShopProfile: 'ሴለር ወይም አከፋፋይ ለመሆን',
    agent: 'ሴለር',
    wholesaler: 'ጂምላ አከፋፋይ',
    agentName: 'ሙሉ ስም',
    businessName: 'የንግድ ስም',
    agentNamePlaceholder: 'ዳናይት',
    businessNamePlaceholder: 'የንግድ ስምዎ',
    location: 'አካባቢ',
    locationPlaceholder: 'ከተማ፣ አካባቢ',
    specialization: 'ልዩ ችሎታ',
    specializationPlaceholder: 'ሪል እስቴት፣ መኪና',
    category: 'ምድብ',
    categoryPlaceholder: 'ኤሌክትሮኒክስ፣ ፋሽን',
    contactPhone: 'ስልክ',
    contactEmail: 'ኢሜይል',
    description: 'ማስተዋወቂያ',
    descriptionPlaceholder: 'ስለ ንግድዎ ይንገሩ...',
    profileImage: 'ፎቶ',
    uploadImage: 'ፖስት',
    changeImage: 'ቀይር',
    removeImage: 'አስወግድ',
    createProfile: 'ፍጠር',
    creating: 'በመፍጠር...',
    back: 'ይቅር',
    required: 'ስም ያስፈልጋል',
    imageSizeError: 'የምስል መጠን ከ5MB በታች መሆን አለበት',
    imageTypeError: 'እባክዎ ትክክለኛ ምስል ይምረጡ',
    profileCreationFailed: 'ፕሮፋይል መፍጠር አልተቻለም'
  }
};

// ==================== CONSTANTS ====================
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

// ==================== MAIN COMPONENT ====================
const CreateShopProfile = () => {
  const { user, createShopProfile } = useContext(AuthContext);
  const navigate = useNavigate();
  
  // State
  const [activeTab, setActiveTab] = useState('agent');
  const [formData, setFormData] = useState({
    business_name: '',
    location: '',
    specialization: '',
    category: '',
    contact_phone: '',
    contact_email: '',
    description: ''
  });
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const fileInputRef = useRef(null);
  const language = localStorage.getItem('preferredLanguage') || 'en';
  const t = useCallback((key, defaultValue = '') => {
    return translations[language]?.[key] || defaultValue || key;
  }, [language]);
  
  // ==================== HANDLERS ====================
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (error) setError(null);
  }, [error]);
  
  const handleImageUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      setError(t('imageTypeError'));
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError(t('imageSizeError'));
      return;
    }
    
    setProfileImage(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
    setError(null);
  }, [t]);
  
  const handleRemoveImage = useCallback(() => {
    setProfileImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);
  
  const handleBack = useCallback(() => {
    navigate('/shop');
  }, [navigate]);
  
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    if (!formData.business_name?.trim()) {
      setError(t('required'));
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const profileData = {
        profile_type: activeTab,
        business_name: formData.business_name.trim(),
        location: formData.location?.trim() || '',
        specialization: formData.specialization?.trim() || '',
        category: formData.category?.trim() || '',
        contact_phone: formData.contact_phone?.trim() || user?.phone || '',
        contact_email: formData.contact_email?.trim() || user?.email || '',
        description: formData.description?.trim() || '',
        profile_image: profileImage
      };
      
      const result = await createShopProfile(profileData);
      
      if (result.success) {
        navigate('/shop');
      } else {
        setError(result.message || t('profileCreationFailed'));
      }
    } catch (err) {
      console.error('Error creating profile:', err);
      setError(t('profileCreationFailed'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, formData, profileImage, createShopProfile, navigate, t, user]);
  
  // ==================== COMPACT COMPONENTS ====================
  const CompactImageUpload = () => (
    <div className="compact-image-upload">
      <div 
        className="compact-image-preview" 
        onClick={() => fileInputRef.current?.click()}
      >
        {imagePreview ? (
          <img src={imagePreview} alt="Preview" />
        ) : (
          <div className="compact-placeholder">
            {activeTab === 'agent' ? '🤝' : '🏪'}
          </div>
        )}
      </div>
      <div className="compact-image-info">
        <div className="compact-image-label">{t('profileImage')}</div>
        <div className="compact-image-buttons">
          <button 
            type="button" 
            className="compact-upload-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            {imagePreview ? t('changeImage') : t('uploadImage')}
          </button>
          {imagePreview && (
            <button 
              type="button" 
              className="compact-remove-btn"
              onClick={handleRemoveImage}
            >
              {t('removeImage')}
            </button>
          )}
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        style={{ display: 'none' }}
      />
    </div>
  );
  
  // ==================== RENDER ====================
  return (
    <div className="create-shop-container">
      {/* Header */}
      <div className="compact-header">
        <button className="compact-back-btn" onClick={handleBack}>←</button>
        <h1>{t('createShopProfile')}</h1>
        <div style={{ width: 32 }}></div>
      </div>
      
      {/* Tabs */}
      <div className="compact-tabs">
        <button
          className={`compact-tab ${activeTab === 'agent' ? 'active' : ''}`}
          onClick={() => setActiveTab('agent')}
        >
          🤝 {t('agent')}
        </button>
        <button
          className={`compact-tab ${activeTab === 'wholesaler' ? 'active' : ''}`}
          onClick={() => setActiveTab('wholesaler')}
        >
          🏪 {t('wholesaler')}
        </button>
      </div>
      
      {/* Error Message */}
      {error && (
        <div className="compact-error">
          ⚠️ {error}
        </div>
      )}
      
      {/* Form */}
      <form onSubmit={handleSubmit} className="compact-form">
        <CompactImageUpload />
        
        <div className="compact-field">
          <label>
            {activeTab === 'agent' ? t('agentName') : t('businessName')}
            <span className="required-star">*</span>
          </label>
          <input
            type="text"
            name="business_name"
            value={formData.business_name}
            onChange={handleInputChange}
            placeholder={activeTab === 'agent' ? t('agentNamePlaceholder') : t('businessNamePlaceholder')}
            autoFocus
          />
        </div>
        
        <div className="compact-row">
          <div className="compact-field">
            <label>{t('location')}</label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              placeholder={t('locationPlaceholder')}
            />
          </div>
          
          <div className="compact-field">
            <label>{activeTab === 'agent' ? t('specialization') : t('category')}</label>
            <input
              type="text"
              name={activeTab === 'agent' ? 'specialization' : 'category'}
              value={activeTab === 'agent' ? formData.specialization : formData.category}
              onChange={handleInputChange}
              placeholder={activeTab === 'agent' ? t('specializationPlaceholder') : t('categoryPlaceholder')}
            />
          </div>
        </div>
        
        <div className="compact-row">
          <div className="compact-field">
            <label>{t('contactPhone')}</label>
            <input
              type="tel"
              name="contact_phone"
              value={formData.contact_phone}
              onChange={handleInputChange}
              placeholder={user?.phone || 'Phone'}
            />
          </div>
          
          <div className="compact-field">
            <label>{t('contactEmail')}</label>
            <input
              type="email"
              name="contact_email"
              value={formData.contact_email}
              onChange={handleInputChange}
              placeholder={user?.email || 'Email'}
            />
          </div>
        </div>
        
        <div className="compact-field">
          <label>{t('description')}</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder={t('descriptionPlaceholder')}
            rows="2"
          />
        </div>
        
        <div className="compact-actions">
          <button 
            type="button" 
            className="compact-cancel"
            onClick={handleBack}
            disabled={loading}
          >
            {t('back')}
          </button>
          <button 
            type="submit" 
            className="compact-submit" 
            disabled={loading}
          >
            {loading ? t('creating') : t('createProfile')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateShopProfile;