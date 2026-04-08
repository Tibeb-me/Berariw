import React, { useState, useEffect, useContext, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext.jsx';
import './shop.css';

const EditShopProfile = () => {
  const { user, shopProfile, refreshShopProfile, token, deleteShopProfile } = useContext(AuthContext);
  const navigate = useNavigate();
  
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
  const [currentImage, setCurrentImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  const fileInputRef = useRef(null);
  
  const language = localStorage.getItem('preferredLanguage') || 'en';
  const isAgent = shopProfile?.profile_type === 'agent';
  
  // ==================== TRANSLATIONS ====================
  const t = useCallback((key, defaultValue = '') => {
    const translations = {
      en: {
        editProfile: 'Edit Shop Profile',
        businessName: 'Business Name',
        businessNamePlaceholder: 'Enter your business or agency name',
        location: 'Location',
        locationPlaceholder: 'City, area, or region',
        specialization: 'Specialization',
        specializationPlaceholder: 'e.g., Real Estate, Cars, Electronics',
        category: 'Category',
        categoryPlaceholder: 'e.g., Clothing, Electronics, Furniture',
        contactPhone: 'Contact Phone',
        contactEmail: 'Contact Email (Optional)',
        description: 'Description',
        descriptionPlaceholder: 'Tell about your business, experience, services...',
        profileImage: 'Profile/Business Image',
        uploadImage: 'Upload New Image',
        currentImage: 'Current Image',
        updateProfile: 'Update Profile',
        cancel: 'Cancel',
        saving: 'Saving...',
        success: 'Profile updated successfully!',
        error: 'Failed to update profile',
        required: 'Business name is required',
        loading: 'Loading...',
        deleteProfile: 'Delete Profile',
        deleteConfirm: 'Are you sure you want to delete your shop profile? This action cannot be undone.',
        deleteWarning: 'This will permanently remove your profile and all associated data.',
        yesDelete: 'Yes, Delete',
        noCancel: 'No, Cancel',
        deleting: 'Deleting...',
        deleteSuccess: 'Profile deleted successfully',
        deleteError: 'Failed to delete profile',
        imageSizeError: 'Image size should be less than 5MB',
        imageTypeError: 'Please select a valid image file (JPG, PNG, GIF)',
        phoneHint: 'Your contact phone number',
        emailHint: 'Your email address (optional)',
        specializationHint: 'What products or services do you specialize in?',
        categoryHint: 'What type of products do you sell?',
        descriptionHint: 'Tell potential clients about your business, experience, and services'
      },
      am: {
        editProfile: 'የሱቅ ፕሮፋይል አስተካክል',
        businessName: 'የንግድ ስም',
        businessNamePlaceholder: 'የንግድ ወይም የኤጀንሲ ስም ያስገቡ',
        location: 'አካባቢ',
        locationPlaceholder: 'ከተማ፣ አካባቢ ወይም ክልል',
        specialization: 'ልዩ ችሎታ',
        specializationPlaceholder: 'ለምሳሌ፡ ሪል እስቴት፣ መኪና፣ ኤሌክትሮኒክስ',
        category: 'ምድብ',
        categoryPlaceholder: 'ለምሳሌ፡ ልብስ፣ ኤሌክትሮኒክስ፣ ቤት እቃዎች',
        contactPhone: 'የስልክ ቁጥር',
        contactEmail: 'ኢሜይል (አማራጭ)',
        description: 'መግለጫ',
        descriptionPlaceholder: 'ስለ ንግድዎ፣ ልምድዎ፣ አገልግሎትዎ ይንገሩ...',
        profileImage: 'የፕሮፋይል ፎቶ',
        uploadImage: 'አዲስ ፎቶ ',
        currentImage: 'አሁን ያለው ምስል',
        updateProfile: 'ፕሮፋይል አዘምን',
        cancel: 'ሰርዝ',
        saving: 'በማስቀመጥ ላይ...',
        success: 'ፕሮፋይል በተሳካ ሁኔታ ተዘምኗል!',
        error: 'ፕሮፋይሉን ማዘመን አልተቻለም',
        required: 'የንግድ ስም አስፈላጊ ነው',
        loading: 'በመጫን ላይ...',
        deleteProfile: 'ፕሮፋይል ሰርዝ',
        deleteConfirm: 'ፕሮፋይል መሰረዝ ይፈልጋሉ? ይህ ተግባር ሊቀለበስ አይችልም።',
        deleteWarning: 'ይህ ፕሮፋይል እና ሁሉንም ተዛማጅ መረጃዎች በቋሚነት ያስወግዳል።',
        yesDelete: 'አዎ፣ ሰርዝ',
        noCancel: 'አይ፣ አትሰርዝ',
        deleting: 'በመሰረዝ ላይ...',
        deleteSuccess: 'መገለጫ በተሳካ ሁኔታ ተሰርዟል',
        deleteError: 'መገለጫውን መሰረዝ አልተቻለም',
        imageSizeError: 'የምስል መጠን ከ5MB በታች መሆን አለበት',
        imageTypeError: 'እባክዎ ትክክለኛ የምስል ፋይል ይምረጡ (JPG, PNG, GIF)',
        phoneHint: 'የእርስዎ የስልክ ቁጥር',
        emailHint: 'የኢሜይል አድራሻዎ (አማራጭ)',
        specializationHint: 'በምን አይነት ምርቶች ወይም አገልግሎቶች ላይ ልዩ ችሎታ አለዎት?',
        categoryHint: 'ምን አይነት ምርቶች ይሸጣሉ?',
        descriptionHint: 'ስለ ንግድዎ፣ ልምድዎ እና አገልግሎትዎ ለደንበኞች ይንገሩ'
      }
    };
    
    return translations[language]?.[key] || defaultValue || key;
  }, [language]);
  
  // ==================== GET IMAGE URL ====================
  const getImageUrl = useCallback((imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    const cleanUrl = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;
    if (cleanUrl.includes('uploads/')) {
      return `https://berariw.negattech.com/${cleanUrl}`;
    }
    return `https://berariw.negattech.com/uploads/${cleanUrl}`;
  }, []);
  
  // ==================== INITIALIZE FORM ====================
  useEffect(() => {
    if (shopProfile) {
      setFormData({
        business_name: shopProfile.business_name || '',
        location: shopProfile.location || '',
        specialization: shopProfile.specialization || '',
        category: shopProfile.category || '',
        contact_phone: shopProfile.contact_phone || user?.phone || '',
        contact_email: shopProfile.contact_email || user?.email || '',
        description: shopProfile.description || ''
      });
      setCurrentImage(shopProfile.logo_url || shopProfile.profile_image);
    }
  }, [shopProfile, user]);
  
  // ==================== HANDLE INPUT CHANGE ====================
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user types
    if (error) setError(null);
  }, [error]);
  
  // ==================== HANDLE IMAGE CHANGE ====================
  const handleImageChange = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError(t('imageTypeError', 'Please select a valid image file (JPG, PNG, GIF)'));
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError(t('imageSizeError', 'Image size should be less than 5MB'));
      return;
    }
    
    setProfileImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
    setError(null);
  }, [t]);
  
  // ==================== HANDLE REMOVE IMAGE ====================
  const handleRemoveImage = useCallback(() => {
    setProfileImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);
  
  // ==================== HANDLE SUBMIT ====================
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    if (!formData.business_name?.trim()) {
      setError(t('required', 'Business name is required'));
      return;
    }
    
    setLoading(true);
    setError(null);
    setSuccess(false);
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('profile_id', shopProfile.id);
      formDataToSend.append('user_id', user.id);
      formDataToSend.append('business_name', formData.business_name.trim());
      formDataToSend.append('location', formData.location?.trim() || '');
      formDataToSend.append('specialization', formData.specialization?.trim() || '');
      formDataToSend.append('category', formData.category?.trim() || '');
      formDataToSend.append('contact_phone', formData.contact_phone?.trim() || '');
      formDataToSend.append('contact_email', formData.contact_email?.trim() || '');
      formDataToSend.append('description', formData.description?.trim() || '');
      
      if (profileImage) {
        formDataToSend.append('profile_image', profileImage);
      }
      
      const response = await fetch('https://berariw.negattech.com/api/update-shop-profile.php', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formDataToSend
      });
      
      const data = await response.json();
      
      if (data.success) {
        setSuccess(true);
        await refreshShopProfile();
        // Auto hide success message after 2 seconds
        setTimeout(() => {
          navigate('/shop');
        }, 1500);
      } else {
        setError(data.message || t('error', 'Failed to update profile'));
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(t('error', 'An error occurred. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [formData, profileImage, shopProfile, user, token, refreshShopProfile, navigate, t]);
  
  // ==================== HANDLE DELETE PROFILE ====================
  const handleDeleteProfile = useCallback(async () => {
    setDeleting(true);
    setError(null);
    
    try {
      const result = await deleteShopProfile();
      
      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/shop');
        }, 1500);
      } else {
        setError(result.message || t('deleteError', 'Failed to delete profile'));
      }
    } catch (err) {
      console.error('Error deleting profile:', err);
      setError(t('deleteError', 'Failed to delete profile'));
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  }, [deleteShopProfile, navigate, t]);
  
  // ==================== HANDLE BACK ====================
  const handleBack = useCallback(() => {
    navigate('/shop');
  }, [navigate]);
  
  // ==================== RENDER ====================
  if (!shopProfile) {
    return (
      <div className="edit-shop-page">
        <div className="edit-profile-loading">
          <div className="spinner"></div>
          <p>{t('loading', 'Loading...')}</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="edit-shop-page">
      {/* Header */}
      <div className="edit-shop-header">
        <button className="edit-shop-back" onClick={handleBack}>
          ←
        </button>
        <h1>{t('editProfile', 'Edit Shop Profile')}</h1>
      </div>
      
      {/* Messages */}
      {error && (
        <div className="shop-error-message">
          ⚠️ {error}
        </div>
      )}
      {success && (
        <div className="shop-success-message">
          ✓ {t('success', 'Profile updated successfully!')}
        </div>
      )}
      
      {/* Form */}
      <form onSubmit={handleSubmit} className="shop-profile-form">
        {/* Business Name */}
        <div className="form-group">
          <label>{t('businessName', 'Business Name')} *</label>
          <input
            type="text"
            name="business_name"
            value={formData.business_name}
            onChange={handleInputChange}
            placeholder={t('businessNamePlaceholder', 'Enter your business or agency name')}
            autoFocus
          />
        </div>
        
        {/* Location */}
        <div className="form-group">
          <label>{t('location', 'Location')}</label>
          <input
            type="text"
            name="location"
            value={formData.location}
            onChange={handleInputChange}
            placeholder={t('locationPlaceholder', 'City, area, or region')}
          />
        </div>
        
        {/* Agent Specialization OR Wholesaler Category */}
        {isAgent ? (
          <div className="form-group">
            <label>{t('specialization', 'Specialization')}</label>
            <input
              type="text"
              name="specialization"
              value={formData.specialization}
              onChange={handleInputChange}
              placeholder={t('specializationPlaceholder', 'e.g., Real Estate, Cars, Electronics')}
            />
            <small className="form-hint">{t('specializationHint', 'What products or services do you specialize in?')}</small>
          </div>
        ) : (
          <div className="form-group">
            <label>{t('category', 'Category')}</label>
            <input
              type="text"
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              placeholder={t('categoryPlaceholder', 'e.g., Clothing, Electronics, Furniture')}
            />
            <small className="form-hint">{t('categoryHint', 'What type of products do you sell?')}</small>
          </div>
        )}
        
        {/* Contact Phone */}
        <div className="form-group">
          <label>{t('contactPhone', 'Contact Phone')}</label>
          <input
            type="tel"
            name="contact_phone"
            value={formData.contact_phone}
            onChange={handleInputChange}
            placeholder={user?.phone || 'Phone number'}
          />
          <small className="form-hint">{t('phoneHint', 'Your contact phone number')}</small>
        </div>
        
        {/* Contact Email */}
        <div className="form-group">
          <label>{t('contactEmail', 'Contact Email')}</label>
          <input
            type="email"
            name="contact_email"
            value={formData.contact_email}
            onChange={handleInputChange}
            placeholder={user?.email || 'Email address (optional)'}
          />
          <small className="form-hint">{t('emailHint', 'Your email address (optional)')}</small>
        </div>
        
        {/* Description */}
        <div className="form-group">
          <label>{t('description', 'Description')}</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder={t('descriptionPlaceholder', 'Tell about your business, experience, services...')}
            rows="4"
          />
          <small className="form-hint">{t('descriptionHint', 'Tell potential clients about your business, experience, and services')}</small>
        </div>
        
        {/* Profile Image */}
        <div className="form-group">
          <label>{t('profileImage', 'Profile/Business Image')}</label>
          
          {/* Current Image */}
          {currentImage && !imagePreview && (
            <div className="current-image-section">
              <p className="current-image-label">{t('currentImage', 'Current Image')}:</p>
              <div className="current-image-preview">
                <img 
                  src={getImageUrl(currentImage)} 
                  alt="Current profile"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentNode.innerHTML = `<div class="current-image-placeholder">${isAgent ? '🤝' : '🏪'}</div>`;
                  }}
                />
              </div>
            </div>
          )}
          
          {/* Image Upload */}
          <div className="image-upload-container">
            <div className="image-preview" onClick={() => fileInputRef.current?.click()}>
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" />
              ) : (
                <div className="placeholder">
                  {isAgent ? '🤝' : '🏪'}
                </div>
              )}
              <div className="image-overlay">
                {imagePreview ? t('uploadImage', 'Change Image') : t('uploadImage', 'Upload New Image')}
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              style={{ display: 'none' }}
            />
            {imagePreview && (
              <button 
                type="button" 
                className="remove-image-btn"
                onClick={handleRemoveImage}
              >
                ✕ {t('cancel', 'Cancel')}
              </button>
            )}
          </div>
        </div>
        
        {/* Form Actions */}
        <div className="form-actions">
          <button type="button" className="cancel-btn" onClick={handleBack}>
            {t('cancel', 'Cancel')}
          </button>
          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? t('saving', 'Saving...') : t('updateProfile', 'Update Profile')}
          </button>
        </div>
      </form>
      
      {/* Delete Profile Section */}
      <div className="delete-profile-section">
        <button 
          type="button" 
          className="delete-profile-btn"
          onClick={() => setShowDeleteConfirm(true)}
        >
          🗑️ {t('deleteProfile', 'Delete Profile')}
        </button>
      </div>
      
      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="delete-confirm-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="delete-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-confirm-icon">⚠️</div>
            <h3>{t('deleteProfile', 'Delete Profile')}</h3>
            <p>{t('deleteConfirm', 'Are you sure you want to delete your shop profile?')}</p>
            <p className="delete-warning">{t('deleteWarning', 'This will permanently remove your profile and all associated data.')}</p>
            <div className="delete-confirm-actions">
              <button 
                className="delete-cancel-btn"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
              >
                {t('noCancel', 'No, Cancel')}
              </button>
              <button 
                className="delete-confirm-btn"
                onClick={handleDeleteProfile}
                disabled={deleting}
              >
                {deleting ? t('deleting', 'Deleting...') : t('yesDelete', 'Yes, Delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditShopProfile;