// Post.jsx - Updated with dashboard footer
import React, { useState, useContext, useRef, useEffect, useCallback, useMemo } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import './Post.css';

// Import components
import DashboardFooter from './dashboardFooter.jsx'; // Changed import
import { PaymentModal, ImageReviewModal, ThankYouModal } from './payment.jsx';
import Step1CitySelection from './Step1CitySelection.jsx';
import Step2CombinedPropertyAndAdType from './Step2CombinedPropertyAndAdType.jsx';
import Step4FormSelector from './Step4FormSelector.jsx';

// Import image compression utility
import { compressImages, validateImages } from '../utils/imageCompression.js';

// Import constants
import {
  AD_PRICES,
  IMAGE_LIMITS,
  API_ENDPOINTS,
  ROUTES,
  CITY_TRANSLATIONS,
  PAYMENT_METHODS
} from './constants.jsx';

// Import translations
import { FALLBACK_TRANSLATIONS } from './translations.jsx';

// ==================== Fixed Header Component ====================
const PostHeader = ({ t }) => (
  <header className="post-fixed-header" style={{
    backgroundColor: '#1976D2',
    color: 'white',
    height: '60px',
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  }}>
    <h1 style={{ 
      margin: 0, 
      fontSize: '1.25rem', 
      fontWeight: 500,
      textAlign: 'center'
    }}>
      {t('post') || 'Post'}
    </h1>
  </header>
);

const Post = () => {
  const { user, refreshUserData } = useContext(AuthContext);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const paymentFileInputRef = useRef(null);
  const apiCache = useRef(new Map());
  
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================
  const [activeTab, setActiveTab] = useState('post');
  const [step, setStep] = useState(1);
  const [propertyType, setPropertyType] = useState('');
  const [adType, setAdType] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [formData, setFormData] = useState({
    // Common fields
    location: '',
    address: '',
    price: '',
    description: '',
    
    // Car fields
    make: '',
    model: '',
    year: '',
    mileage: '',
    fuel_type: 'petrol',
    transmission: 'manual',
    seller_type: 'owner',
    
    // House fields
    property_type: 'apartment',
    bedrooms: '',
    bathrooms: '',
    area: '',
    furnished: 'no',
    floor_number: '',
    total_floors: '',
    features: '',
    
    // Others fields
    title: '',
    
    // Commission fields for agent-sale
    commission_type: '',
    commission_percentage: '',
    commission_fixed: '',
    agency_name: '',
    license_number: ''
  });
  
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [posting, setPosting] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Payment & Subscription State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStep, setPaymentStep] = useState(1);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [paymentPreview, setPaymentPreview] = useState(null);
  const [paymentMessage, setPaymentMessage] = useState('');
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [paymentPending, setPaymentPending] = useState(false);
  const [userBalance, setUserBalance] = useState(0);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [userAdCount, setUserAdCount] = useState(0);
  const [tempFormData, setTempFormData] = useState(null);
  
  // Subscription State
  const [isSubscriptionSelected, setIsSubscriptionSelected] = useState(false);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [subscriptionExpiryDate, setSubscriptionExpiryDate] = useState(null);
  const [isCheckingSubscription, setIsCheckingSubscription] = useState(false);

  // Image Review Modal State
  const [showImageReviewModal, setShowImageReviewModal] = useState(false);

  // Language & UI State
  const [language, setLanguage] = useState('en');
  const [translations, setTranslations] = useState({});

  // Property types where bedrooms and bathrooms should be hidden
  const HIDE_BED_BATH_TYPES = ['land', 'shop', 'warehouse'];

  // ============================================================================
  // TRANSLATION HOOKS
  // ============================================================================
  const t = useCallback((key, defaultValue = '') => {
    if (!key) return defaultValue || '';
    
    if (typeof key === 'string') {
      if (translations && translations[key]) {
        return translations[key];
      }
      if (FALLBACK_TRANSLATIONS[language] && FALLBACK_TRANSLATIONS[language][key]) {
        return FALLBACK_TRANSLATIONS[language][key];
      }
      if (FALLBACK_TRANSLATIONS.en && FALLBACK_TRANSLATIONS.en[key]) {
        return FALLBACK_TRANSLATIONS.en[key];
      }
    }
    
    return defaultValue || key;
  }, [translations, language]);

  const getTranslatedCity = useCallback((cityName) => {
    if (CITY_TRANSLATIONS[language] && CITY_TRANSLATIONS[language][cityName]) {
      return CITY_TRANSLATIONS[language][cityName];
    }
    return cityName;
  }, [language]);

  // ============================================================================
  // NAVIGATION FOR FOOTER
  // ============================================================================
  const handleNavClick = useCallback((tabId) => {
    // Check if user is logged in for protected tabs
    if (!user && (tabId === 'post' || tabId === 'messages' || tabId === 'account' || tabId === 'shop')) {
      navigate('/signup');
      return;
    }

    if (tabId === 'post') {
      navigate('/post');
    } else if (tabId === 'messages') {
      navigate('/messages');
    } else if (tabId === 'account') {
      navigate('/account');
    } else if (tabId === 'shop') {
      navigate('/shop');
    } else {
      setActiveTab(tabId);
    }
  }, [navigate, user]);

  // Footer navigation items (same as dashboard)
  const navItems = useMemo(() => [
    { id: 'browse', label: t('browse', 'Browse'), icon: '🔍' },
    { id: 'post', label: t('post', 'Post'), icon: '➕' },
    { id: 'shop', label: t('shop', 'Shop'), icon: '🛒' },
    { 
      id: 'messages', 
      label: t('messages', 'Messages'), 
      icon: '💬', 
      showCount: true, 
      count: 0 // Optionally fetch unread count if needed
    },
    { id: 'account', label: t('account', 'Account'), icon: '👤' }
  ], [t]);

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================
  const apiRequest = useCallback(async (endpoint, options = {}) => {
    const cacheKey = `${endpoint}_${JSON.stringify(options)}`;
    
    if (!options.method || options.method === 'GET') {
      const cached = apiCache.current.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < 30000) return cached.data;
    }
    
    try {
      const response = await fetch(`${API_ENDPOINTS.BASE_URL}${endpoint}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options.headers }
      });
      const data = await response.json();
      if (!options.method || options.method === 'GET') {
        apiCache.current.set(cacheKey, { data, timestamp: Date.now() });
      }
      return data;
    } catch (error) {
      console.error(`API Error:`, error);
      throw error;
    }
  }, []);

  const fetchUserData = useCallback(async () => {
    if (!user) return;
    try {
      const response = await fetch(
        `${API_ENDPOINTS.BASE_URL}${API_ENDPOINTS.USER_STATS}?user_id=${user.id}`
      );
      const data = await response.json();
      if (data.success) {
        setUserBalance(data.balance || 0);
        setUserAdCount(data.ad_count || 0);
        if (data.has_active_subscription !== undefined) {
          setHasActiveSubscription(data.has_active_subscription);
        }
        if (data.subscription_end_date) {
          setSubscriptionExpiryDate(data.subscription_end_date);
        }
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  }, [user]);

  const checkUserSubscription = useCallback(async () => {
    if (!user) {
      setHasActiveSubscription(false);
      setSubscriptionExpiryDate(null);
      return false;
    }

    setIsCheckingSubscription(true);
    try {
      const formData = new FormData();
      formData.append('user_id', user.id);
      formData.append('action', 'check_active_subscription');

      const response = await fetch(
        `${API_ENDPOINTS.BASE_URL}${API_ENDPOINTS.SUBSCRIPTION}`,
        { method: 'POST', body: formData }
      );
      
      const responseText = await response.text();
      if (!responseText?.trim()) {
        setHasActiveSubscription(false);
        return false;
      }
      
      const data = JSON.parse(responseText);
      if (data.success && data.has_active_subscription) {
        setHasActiveSubscription(true);
        if (data.end_date) setSubscriptionExpiryDate(data.end_date);
        return true;
      } else {
        setHasActiveSubscription(false);
        setSubscriptionExpiryDate(null);
        return false;
      }
    } catch (error) {
      console.error('Error checking subscription:', error);
      setHasActiveSubscription(false);
      setSubscriptionExpiryDate(null);
      return false;
    } finally {
      setIsCheckingSubscription(false);
    }
  }, [user]);

  // ============================================================================
  // INITIALIZATION
  // ============================================================================
  useEffect(() => {
    if (user) {
      setUserBalance(user.balance || 0);
      setUserAdCount(user.ad_count || 0);
      setHasActiveSubscription(user.has_active_subscription || false);
      if (user.subscription_end_date) setSubscriptionExpiryDate(user.subscription_end_date);
      
      fetchUserData();
      checkUserSubscription();
    } else {
      setHasActiveSubscription(false);
      setSubscriptionExpiryDate(null);
    }
  }, [user, fetchUserData, checkUserSubscription]);

  useEffect(() => {
    const savedLanguage = localStorage.getItem('preferredLanguage') || 'en';
    setLanguage(savedLanguage);
    
    const loadTranslations = async () => {
      try {
        const response = await fetch(
          `${API_ENDPOINTS.BASE_URL}${API_ENDPOINTS.TRANSLATIONS}lang-${savedLanguage}.php`
        );
        const data = await response.json();
        setTranslations(data);
      } catch (error) {
        console.warn('Using fallback translations');
        setTranslations({});
      }
    };
    loadTranslations();
  }, []);

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================
  const calculateAdPrice = useCallback(() => {
    if (!propertyType || !adType) return 0;
    return AD_PRICES[propertyType]?.[adType] || 0;
  }, [propertyType, adType]);

  const checkPaymentRequirement = useCallback((adPrice) => {
    if (hasActiveSubscription) {
      return { 
        required: false, 
        price: 0, 
        free: true, 
        hasSufficientBalance: true, 
        hasSubscription: true 
      };
    }
    if (userAdCount === 0) {
      return { 
        required: false, 
        price: 0, 
        free: true, 
        hasSufficientBalance: true, 
        hasSubscription: false 
      };
    }
    const hasSufficientBalance = userBalance >= adPrice;
    return { 
      required: !hasSufficientBalance, 
      price: adPrice, 
      free: false, 
      hasSufficientBalance, 
      hasSubscription: false 
    };
  }, [hasActiveSubscription, userAdCount, userBalance]);

  const resetForm = useCallback(() => {
    setFormData({
      location: '',
      address: '',
      price: '',
      description: '',
      make: '',
      model: '',
      year: '',
      mileage: '',
      fuel_type: 'petrol',
      transmission: 'manual',
      seller_type: 'owner',
      property_type: 'apartment',
      bedrooms: '',
      bathrooms: '',
      area: '',
      furnished: 'no',
      floor_number: '',
      total_floors: '',
      features: '',
      title: '',
      commission_type: '',
      commission_percentage: '',
      commission_fixed: '',
      agency_name: '',
      license_number: ''
    });
    setPropertyType('');
    setAdType('');
    setSubCategory('');
    setImages([]);
    setImagePreviews([]);
    setPaymentScreenshot(null);
    setPaymentPreview(null);
    setPaymentStep(1);
    setSelectedPaymentMethod('');
    setPaymentRequired(false);
    setPaymentPending(false);
    setStep(1);
    setTempFormData(null);
    setIsSubscriptionSelected(false);
    setShowImageReviewModal(false);
    setError('');
    setSuccess('');
  }, []);

  // ============================================================================
  // FORM HANDLERS
  // ============================================================================
  const handleLocationChange = useCallback((city) => {
    setFormData(prev => ({ ...prev, location: city }));
  }, []);

  const handlePropertyTypeChange = useCallback((type) => {
    setPropertyType(type);
    setAdType('');
    setSubCategory('');
  }, []);

  const handleAdTypeChange = useCallback((type) => {
    setAdType(type);
    if (type !== 'agent-sale') {
      setFormData(prev => ({
        ...prev,
        commission_type: '',
        commission_percentage: '',
        commission_fixed: '',
        agency_name: '',
        license_number: ''
      }));
    }
  }, []);

  const handleSubCategoryChange = useCallback((value) => {
    setSubCategory(value);
  }, []);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    console.log(`Field ${name} updated to:`, value);
  }, []);

  const handleNextStep = useCallback(() => {
    if (step === 1 && !formData.location) {
      return setError(t('pleaseSelectLocation'));
    }
    if (step === 2) {
      if (!propertyType) {
        return setError(t('pleaseSelectPropertyType'));
      }
      if (!adType) {
        return setError(t('pleaseSelectAdType'));
      }
      if (propertyType === 'others' && !subCategory) {
        return setError(t('pleaseSelectCategory') || 'Please select a category');
      }
    }
    setStep(step + 1);
    setError('');
  }, [step, formData.location, propertyType, adType, subCategory, t]);

  const handlePrevStep = useCallback(() => {
    setStep(step - 1);
    setError('');
  }, [step]);

  // ============================================================================
  // IMAGE HANDLERS WITH COMPRESSION
  // ============================================================================
  const handleImageUpload = useCallback(async (e) => {
    const files = Array.from(e.target.files);
    
    if (images.length + files.length > IMAGE_LIMITS.maxTotal) {
      return setError(t('maxImagesAllowed').replace('{count}', IMAGE_LIMITS.maxTotal));
    }

    const validation = validateImages(files);
    if (!validation.isValid) {
      return setError(validation.errors[0]);
    }

    setError('');
    setCompressing(true);
    
    try {
      const compressedFiles = await compressImages(files, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1600,
        initialQuality: 0.8
      });

      const newPreviews = [];
      for (const file of compressedFiles) {
        const reader = new FileReader();
        const previewPromise = new Promise((resolve) => {
          reader.onload = (e) => resolve(e.target.result);
          reader.readAsDataURL(file);
        });
        newPreviews.push(await previewPromise);
      }

      setImages(prev => [...prev, ...compressedFiles]);
      setImagePreviews(prev => [...prev, ...newPreviews]);
      
    } catch (error) {
      console.error('Compression error:', error);
      setError('Image compression failed. Please try again.');
    } finally {
      setCompressing(false);
    }
    
    if (adType !== 'wanted') {
      const totalImages = images.length + files.length;
      if (totalImages < IMAGE_LIMITS.minRequired) {
        const message = t('uploadMinimumImages') || 'Upload at least {count} more images';
        setError(message.replace('{count}', IMAGE_LIMITS.minRequired - totalImages));
      } else {
        setError('');
      }
    }
  }, [images.length, adType, t]);

  const removeImage = useCallback((index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
    
    if (adType !== 'wanted') {
      const remainingImages = images.length - 1;
      if (remainingImages < IMAGE_LIMITS.minRequired) {
        const message = t('uploadMinimumImages') || 'Upload at least {count} more images';
        setError(message.replace('{count}', IMAGE_LIMITS.minRequired - remainingImages));
      } else {
        setError('');
      }
    }
  }, [adType, images.length, t]);

  const triggerFileInput = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // ============================================================================
  // PAYMENT HANDLERS
  // ============================================================================
  const handlePaymentScreenshotUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.match('image.*')) {
      return setPaymentMessage(t('uploadOnlyImages'));
    }
    if (file.size > IMAGE_LIMITS.maxSizeMB * 1024 * 1024) {
      return setPaymentMessage(t('imageSizeLimit'));
    }
    
    setPaymentScreenshot(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setPaymentPreview(e.target.result);
      setTimeout(() => setShowImageReviewModal(true), 100);
    };
    reader.readAsDataURL(file);
    setPaymentMessage('');
  }, [t]);

  const removePaymentScreenshot = useCallback(() => {
    setPaymentScreenshot(null);
    setPaymentPreview(null);
    setShowImageReviewModal(false);
  }, []);

  const triggerPaymentFileInput = useCallback(() => {
    paymentFileInputRef.current?.click();
  }, []);
  
  const copyToClipboard = useCallback((text) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        setPaymentMessage(t('accountNumberCopied'));
        setTimeout(() => setPaymentMessage(''), 3000);
      })
      .catch(() => setPaymentMessage(t('copyFailed')));
  }, [t]);

  // ============================================================================
  // Image Review Modal Handlers
  // ============================================================================
  const openImageReviewModal = useCallback(() => {
    if (paymentPreview) {
      setShowImageReviewModal(true);
    }
  }, [paymentPreview]);

  const closeImageReviewModal = useCallback(() => {
    setShowImageReviewModal(false);
  }, []);

  // ============================================================================
  // MODAL HANDLERS
  // ============================================================================
  const closePaymentModal = useCallback(() => {
    setShowPaymentModal(false);
    setPaymentStep(1);
    setSelectedPaymentMethod('');
    setPaymentScreenshot(null);
    setPaymentPreview(null);
    setPaymentMessage('');
    setPaymentRequired(false);
    setTempFormData(null);
    setIsSubscriptionSelected(false);
    setShowImageReviewModal(false);
  }, []);

  const closeThankYouModal = useCallback(() => {
    setShowThankYouModal(false);
    setPaymentPending(false);
    setTimeout(() => {
      resetForm();
      navigate(ROUTES.DASHBOARD);
    }, 300);
  }, [resetForm, navigate]);

  const handlePaymentNext = useCallback(() => {
    if (paymentStep === 1) {
      setPaymentStep(2);
    } else if (paymentStep === 2) {
      if (selectedPaymentMethod) {
        setPaymentStep(3);
      } else {
        setPaymentMessage(t('selectPaymentMethod'));
      }
    }
  }, [paymentStep, selectedPaymentMethod, t]);

  const handlePaymentBack = useCallback(() => {
    if (paymentStep > 1) {
      setPaymentStep(paymentStep - 1);
      setPaymentMessage('');
    }
  }, [paymentStep]);

  // ============================================================================
  // FORM VALIDATION
  // ============================================================================
  const validateForm = useCallback(() => {
    console.log('=== POST.JS VALIDATION ===');
    console.log('Property Type:', propertyType);
    console.log('Ad Type:', adType);
    console.log('Form Data:', formData);
    
    if (!formData.location?.trim()) {
      setError(t('pleaseSelectLocation'));
      return false;
    }
    
    if (adType !== 'wanted') {
      if (!formData.address?.trim()) {
        setError(t('pleaseEnterAddress') || 'Please enter your full address');
        return false;
      }
    }
    
    if (!formData.description?.trim()) {
      setError(t('pleaseAddDescription'));
      return false;
    }

    if (adType === 'agent-sale') {
      if (!formData.commission_type) {
        setError(t('pleaseSelectCommissionType') || 'Please select a commission type');
        return false;
      }
      
      if (formData.commission_type === 'percentage' && !formData.commission_percentage?.trim()) {
        setError(t('pleaseEnterCommissionPercentage') || 'Please enter commission percentage');
        return false;
      }
      
      if (formData.commission_type === 'fixed' && !formData.commission_fixed?.trim()) {
        setError(t('pleaseEnterCommissionAmount') || 'Please enter commission amount');
        return false;
      }
      
      if (formData.commission_type === 'percentage' && formData.commission_percentage?.trim()) {
        const percentage = parseFloat(formData.commission_percentage);
        if (!isNaN(percentage) && (percentage < 0 || percentage > 100)) {
          setError(t('commissionPercentageRange') || 'Commission percentage must be between 0 and 100');
          return false;
        }
      }
      
      if (formData.commission_type === 'fixed' && formData.commission_fixed?.trim()) {
        const amount = parseFloat(formData.commission_fixed.replace(/,/g, ''));
        if (!isNaN(amount) && amount <= 0) {
          setError(t('commissionAmountPositive') || 'Commission amount must be greater than 0');
          return false;
        }
      }
    }

    if (propertyType === 'car') {
      if (['sale', 'for-rent', 'agent-sale'].includes(adType)) {
        const requiredFields = ['make', 'model', 'year', 'price'];
        for (const field of requiredFields) {
          if (!formData[field]?.toString().trim()) {
            const message = t('pleaseFillField') || 'Please fill {field}';
            setError(message.replace('{field}', field.replace('_', ' ')));
            return false;
          }
        }
        
        if (images.length < IMAGE_LIMITS.minRequired) {
          const message = t('uploadCarImages') || 'Please upload at least {count} images';
          setError(message.replace('{count}', IMAGE_LIMITS.minRequired));
          return false;
        }
      }
      if (adType === 'wanted') {
        if (!formData.price?.trim()) {
          setError(t('enterYourBudget'));
          return false;
        }
      }
    } else if (propertyType === 'house') {
      if (['sale', 'for-rent', 'agent-sale'].includes(adType)) {
        const shouldShowBedBath = formData.property_type && 
          !HIDE_BED_BATH_TYPES.includes(formData.property_type);
        
        const requiredFields = ['property_type', 'price'];
        for (const field of requiredFields) {
          if (!formData[field]?.toString().trim()) {
            const message = t('pleaseFillField') || 'Please fill {field}';
            setError(message.replace('{field}', field.replace('_', ' ')));
            return false;
          }
        }
        
        if (images.length < IMAGE_LIMITS.minRequired) {
          const message = t('uploadPropertyImages') || 'Please upload at least {count} images';
          setError(message.replace('{count}', IMAGE_LIMITS.minRequired));
          return false;
        }
      }
      if (adType === 'wanted') {
        if (!formData.price?.trim()) {
          setError(t('enterYourBudget'));
          return false;
        }
      }
    } else if (propertyType === 'others') {
      if (!formData.title?.trim()) {
        setError(t('pleaseEnterTitle') || 'Please enter a title');
        return false;
      }
      if (!formData.price?.trim()) {
        setError(t('enterPrice') || 'Please enter price');
        return false;
      }
      
      if (adType !== 'wanted' && images.length < IMAGE_LIMITS.minRequired) {
        const message = t('uploadMinimumImages') || 'Please upload at least {count} images';
        setError(message.replace('{count}', IMAGE_LIMITS.minRequired));
        return false;
      }
    }
    
    console.log('Validation passed');
    return true;
  }, [formData, propertyType, adType, images.length, t, HIDE_BED_BATH_TYPES]);

  // ============================================================================
  // CORE SUBMISSION LOGIC
  // ============================================================================
  const prepareFormDataToSend = useCallback(() => {
    const formDataToSend = new FormData();
    formDataToSend.append('user_id', user.id);
    formDataToSend.append('property_type', propertyType);
    formDataToSend.append('ad_type', adType);
    formDataToSend.append('location', formData.location);
    
    if (formData.address) {
      formDataToSend.append('address', formData.address);
    } else {
      formDataToSend.append('address', '');
    }
    
    formDataToSend.append('price', formData.price);
    formDataToSend.append('description', formData.description);
    
    if (adType === 'agent-sale') {
      formDataToSend.append('commission_type', formData.commission_type || '');
      formDataToSend.append('commission_percentage', formData.commission_percentage || '');
      formDataToSend.append('commission_fixed', formData.commission_fixed || '');
      formDataToSend.append('agency_name', formData.agency_name || '');
      formDataToSend.append('license_number', formData.license_number || '');
    }
    
    if (propertyType === 'car') {
      formDataToSend.append('make', formData.make);
      formDataToSend.append('model', formData.model);
      formDataToSend.append('year', formData.year);
      formDataToSend.append('mileage', formData.mileage);
      formDataToSend.append('fuel_type', formData.fuel_type);
      formDataToSend.append('transmission', formData.transmission);
      formDataToSend.append('seller_type', formData.seller_type);
    } else if (propertyType === 'house') {
      formDataToSend.append('house_type', formData.property_type);
      formDataToSend.append('bedrooms', formData.bedrooms);
      formDataToSend.append('bathrooms', formData.bathrooms);
      formDataToSend.append('area', formData.area);
      formDataToSend.append('furnished', formData.furnished);
      formDataToSend.append('floor_number', formData.floor_number);
      formDataToSend.append('total_floors', formData.total_floors);
      formDataToSend.append('features', formData.features);
    } else if (propertyType === 'others') {
      formDataToSend.append('title', formData.title || '');
      formDataToSend.append('sub_category', subCategory);
    }
    
    images.forEach((image) => formDataToSend.append('photos[]', image));
    
    console.log('FormData prepared with values:');
    for (let pair of formDataToSend.entries()) {
      console.log(pair[0] + ':', pair[1]);
    }
    
    return formDataToSend;
  }, [user, propertyType, adType, formData, images, subCategory]);

  const postAdDirectly = useCallback(async () => {
    const formDataToSend = prepareFormDataToSend();

    try {
      const response = await fetch(`${API_ENDPOINTS.BASE_URL}${API_ENDPOINTS.POST}`, {
        method: 'POST',
        body: formDataToSend,
      });

      const responseText = await response.text();
      const result = JSON.parse(responseText);

      if (result.payment_required) {
        setError('');
        setTimeout(() => {
          setPaymentRequired(true);
          setShowPaymentModal(true);
          setPaymentStep(1);
          setPaymentMessage('');
          setTempFormData(formDataToSend);
          setPosting(false);
        }, 10);
        return;
      }

      if (result.success && result.property_posted) {
        let successMessage = result.message;
        if (result.has_active_subscription) {
          successMessage = '✅ Ad posted successfully with your active subscription!';
          setHasActiveSubscription(true);
          if (result.subscription_end_date) {
            setSubscriptionExpiryDate(result.subscription_end_date);
          }
        } else if (userAdCount === 0) {
          successMessage = '✅ Your first ad is FREE! Ad posted successfully.';
        }
        
        setSuccess(successMessage);
        if (refreshUserData) await refreshUserData();
        await fetchUserData();
        await checkUserSubscription();
        resetForm();
        setTimeout(() => navigate(ROUTES.DASHBOARD), 3000);
      } else {
        setError(result.message || t('failedToPost'));
        setPosting(false);
      }
    } catch (error) {
      console.error('Error posting ad:', error);
      setError(t('serverError'));
      setPosting(false);
    }
  }, [prepareFormDataToSend, userAdCount, t, navigate, fetchUserData, 
      checkUserSubscription, refreshUserData, resetForm]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setPaymentMessage('');

    if (!user) {
      setError(t('loginRequired'));
      navigate(ROUTES.LOGIN);
      return;
    }

    if (!validateForm()) return;

    setPosting(true);

    try {
      const hasSubscription = await checkUserSubscription();
      const adPrice = calculateAdPrice();
      const isFirstAd = userAdCount === 0;
      const hasEnoughBalance = userBalance >= adPrice;

      if (hasSubscription || isFirstAd || hasEnoughBalance) {
        await postAdDirectly();
        return;
      }

      const formDataToSend = prepareFormDataToSend();

      setPaymentRequired(true);
      setShowPaymentModal(true);
      setPaymentStep(1);
      setPaymentMessage('');
      setTempFormData(formDataToSend);
      
    } catch (error) {
      console.error('Error in submit:', error);
      setError(t('serverError'));
    } finally {
      setPosting(false);
    }
  }, [user, validateForm, checkUserSubscription, calculateAdPrice, 
      userAdCount, userBalance, t, navigate, postAdDirectly, prepareFormDataToSend]);

  // ============================================================================
  // PAYMENT SUBMISSION
  // ============================================================================
  const handlePaymentSubmit = useCallback(async () => {
    if (!paymentScreenshot) {
      return setPaymentMessage(t('uploadPaymentScreenshot'));
    }
    if (!selectedPaymentMethod) {
      return setPaymentMessage(t('selectPaymentMethod'));
    }
    
    setPosting(true);
    setPaymentMessage('');
    setShowImageReviewModal(false);

    try {
      if (isSubscriptionSelected) {
        const subscriptionFormData = new FormData();
        subscriptionFormData.append('user_id', user.id);
        subscriptionFormData.append('action', 'submit_payment');
        subscriptionFormData.append('payment_method', selectedPaymentMethod);
        subscriptionFormData.append('payment_screenshot', paymentScreenshot);

        const response = await fetch(
          `${API_ENDPOINTS.BASE_URL}${API_ENDPOINTS.SUBSCRIPTION}`,
          { method: 'POST', body: subscriptionFormData }
        );

        const result = await response.json();

        if (result.success) {
          setShowPaymentModal(false);
          setShowThankYouModal(true);
          setPaymentPending(true);
          await checkUserSubscription();
          
          if (tempFormData) {
            try {
              const postResponse = await fetch(
                `${API_ENDPOINTS.BASE_URL}${API_ENDPOINTS.POST}`,
                { method: 'POST', body: tempFormData }
              );
              const postResult = await postResponse.json();
              if (postResult.success && postResult.property_posted) {
                fetchUserData();
              }
            } catch (postError) {
              console.error('Error posting ad after subscription:', postError);
            }
          }
        } else {
          setPaymentMessage(result.message || t('paymentFailed'));
        }
      } else {
        if (!tempFormData) {
          return setPaymentMessage(t('formDataNotFound'));
        }

        const paymentFormData = new FormData();
        for (const [key, value] of tempFormData.entries()) {
          paymentFormData.append(key, value);
        }
        paymentFormData.append('payment_screenshot', paymentScreenshot);
        paymentFormData.append('payment_method', selectedPaymentMethod);
        paymentFormData.append('payment_submission', 'true');

        const response = await fetch(
          `${API_ENDPOINTS.BASE_URL}${API_ENDPOINTS.POST}`,
          { method: 'POST', body: paymentFormData }
        );

        const result = await response.json();

        if (result.success) {
          if (result.payment_pending) {
            setShowPaymentModal(false);
            setShowThankYouModal(true);
            setPaymentPending(true);
          } else if (result.property_posted) {
            setShowPaymentModal(false);
            setSuccess(result.message);
            fetchUserData();
            resetForm();
            setTimeout(() => navigate(ROUTES.DASHBOARD), 3000);
          }
        } else {
          setPaymentMessage(result.message || t('paymentFailed'));
        }
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      setPaymentMessage(t('paymentProcessingFailed'));
    } finally {
      setPosting(false);
    }
  }, [paymentScreenshot, selectedPaymentMethod, tempFormData, isSubscriptionSelected, 
      user, t, fetchUserData, navigate, checkUserSubscription, resetForm]);

  // ============================================================================
  // RENDER
  // ============================================================================
  if (!user) {
    return (
      <div className="post-container" style={{ 
        height: '100vh',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <PostHeader t={t} />
        <div style={{ 
          flex: 1,
          overflowY: 'auto',
          paddingTop: '70px',
        }}>
          <div className="login-prompt">
            <h2>{t('loginRequired')}</h2>
            <p>{t('loginToPost')}</p>
            <div className="auth-buttons">
              <button onClick={() => navigate(ROUTES.LOGIN)} className="login-btn">
                {t('login')}
              </button>
              <button onClick={() => navigate(ROUTES.SIGNUP)} className="signup-btn">
                {t('signUp')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="post-container" style={{ 
      height: '100vh',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <PostHeader t={t} />
      <div style={{ 
        flex: 1,
        overflowY: 'auto',
        paddingTop: '70px',
      }}>
        <main className="post-main">
          {step === 1 && (
            <Step1CitySelection
              formData={formData}
              posting={posting}
              isCheckingSubscription={isCheckingSubscription}
              hasActiveSubscription={hasActiveSubscription}
              t={t}
              getTranslatedCity={getTranslatedCity}
              handleLocationChange={handleLocationChange}
              handleNextStep={handleNextStep}
            />
          )}
          
          {step === 2 && (
            <Step2CombinedPropertyAndAdType
              propertyType={propertyType}
              adType={adType}
              subCategory={subCategory}
              posting={posting}
              isCheckingSubscription={isCheckingSubscription}
              hasActiveSubscription={hasActiveSubscription}
              subscriptionExpiryDate={subscriptionExpiryDate}
              t={t}
              handlePropertyTypeChange={handlePropertyTypeChange}
              handleAdTypeChange={handleAdTypeChange}
              handleSubCategoryChange={handleSubCategoryChange}
              handlePrevStep={handlePrevStep}
              handleNextStep={handleNextStep}
            />
          )}
          
          {step === 3 && (
            <Step4FormSelector
              propertyType={propertyType}
              adType={adType}
              subCategory={subCategory}
              formData={formData}
              images={images}
              imagePreviews={imagePreviews}
              posting={posting}
              compressing={compressing}
              isCheckingSubscription={isCheckingSubscription}
              error={error}
              success={success}
              userAdCount={userAdCount}
              hasActiveSubscription={hasActiveSubscription}
              fileInputRef={fileInputRef}
              t={t}
              getTranslatedCity={getTranslatedCity}
              calculateAdPrice={calculateAdPrice}
              checkPaymentRequirement={checkPaymentRequirement}
              handleSubmit={handleSubmit}
              handleChange={handleChange}
              triggerFileInput={triggerFileInput}
              handleImageUpload={handleImageUpload}
              removeImage={removeImage}
              handlePrevStep={handlePrevStep}
              setStep={setStep}
              userBalance={userBalance}
            />
          )}
        </main>

        {/* Updated footer - now uses DashboardFooter with correct props */}
        <DashboardFooter
          navItems={navItems}
          activeTab={activeTab}
          onNavClick={handleNavClick}
        />

        <PaymentModal 
          showPaymentModal={showPaymentModal}
          posting={posting}
          selectedPaymentMethod={selectedPaymentMethod}
          paymentStep={paymentStep}
          paymentMessage={paymentMessage}
          paymentPreview={paymentPreview}
          paymentScreenshot={paymentScreenshot}
          userAdCount={userAdCount}
          t={t}
          paymentMethods={PAYMENT_METHODS}
          closePaymentModal={closePaymentModal}
          handlePaymentNext={handlePaymentNext}
          handlePaymentBack={handlePaymentBack}
          handlePaymentSubmit={handlePaymentSubmit}
          setSelectedPaymentMethod={setSelectedPaymentMethod}
          setPaymentStep={setPaymentStep}
          copyToClipboard={copyToClipboard}
          removePaymentScreenshot={removePaymentScreenshot}
          triggerPaymentFileInput={triggerPaymentFileInput}
          handlePaymentScreenshotUpload={handlePaymentScreenshotUpload}
          paymentFileInputRef={paymentFileInputRef}
          handleSubscriptionSelect={setIsSubscriptionSelected}
          isSubscriptionSelected={isSubscriptionSelected}
          showImageReviewModal={showImageReviewModal}
          openImageReviewModal={openImageReviewModal}
          closeImageReviewModal={closeImageReviewModal}
        />
        
        <ImageReviewModal 
          showImageReviewModal={showImageReviewModal}
          paymentPreview={paymentPreview}
          posting={posting}
          t={t}
          removePaymentScreenshot={removePaymentScreenshot}
          handlePaymentSubmit={handlePaymentSubmit}
          closeImageReviewModal={closeImageReviewModal}
          isSubscriptionSelected={isSubscriptionSelected}
          paymentScreenshot={paymentScreenshot}
        />
        
        <ThankYouModal 
          showThankYouModal={showThankYouModal}
          t={t}
          closeThankYouModal={closeThankYouModal}
          isSubscriptionSelected={isSubscriptionSelected}
        />
      </div>
    </div>
  );
};

export default Post;