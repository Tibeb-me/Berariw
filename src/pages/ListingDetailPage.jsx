import React, { useState, useEffect, useContext, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import './ListingDetailPage.css';

const ListingDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, shopProfile: currentUserShopProfile } = useContext(AuthContext);
  
  // State management
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState({});
  
  // Claimed view state
  const [isClaimedView, setIsClaimedView] = useState(false);
  
  // Lightbox state
  const [showLightbox, setShowLightbox] = useState(false);
  const [lightboxImageIndex, setLightboxImageIndex] = useState(0);
  
  // Message modal state
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageSuccess, setMessageSuccess] = useState(false);
  const [messageError, setMessageError] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  
  // Share modal state
  const [showShareModal, setShowShareModal] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState(null);
  const [generatedReferralLink, setGeneratedReferralLink] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [referrerPhone, setReferrerPhone] = useState(null);
  
  // Language state
  const [language, setLanguage] = useState('en');
  const [translations, setTranslations] = useState({});
  const [loadingTranslations, setLoadingTranslations] = useState(false);
  
  // Touch interaction
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  // Refs
  const messageTextareaRef = useRef(null);
  const imageGalleryRef = useRef(null);
  const lightboxRef = useRef(null);
  const touchTimeoutRef = useRef(null);
  const phoneInputRef = useRef(null);
  const copyTimeoutRef = useRef(null);

  const MIN_SWIPE_DISTANCE = 50;

  // Extract referral phone from URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    
    const refPhone = params.get('ref');
    if (refPhone) {
      setReferrerPhone(refPhone);
      sessionStorage.setItem('referrer_phone', refPhone);
      sessionStorage.setItem(`referrer_${id}`, refPhone);
    }
  }, [location.search, id]);

  // Check if we have listing data from navigation state
  useEffect(() => {
    if (location.state?.listing) {
      setListing(location.state.listing);
      setIsClaimedView(location.state.listing.is_claimed_view === true);
      setLoading(false);
    } else {
      fetchListing();
    }
  }, [id, location.state]);

  // Prevent body scrolling when lightbox is open
  useEffect(() => {
    document.body.style.overflow = showLightbox ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showLightbox]);

  // Handle keyboard events for lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!showLightbox) return;
      
      switch(e.key) {
        case 'Escape':
          closeLightbox();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          navigateLightboxImage('prev');
          break;
        case 'ArrowRight':
          e.preventDefault();
          navigateLightboxImage('next');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showLightbox]);

  // Load translations
  const loadTranslations = async (lang) => {
    try {
      setLoadingTranslations(true);
      const response = await fetch(`https://berariw.negattech.com/language/lang-${lang}.php`);
      
      if (!response.ok) {
        throw new Error(`Failed to load ${lang} translations`);
      }
      
      const text = await response.text();
      
      try {
        const data = JSON.parse(text);
        setTranslations(data);
      } catch (parseError) {
        console.warn(`Failed to parse ${lang} translations as JSON`);
        setTranslations({});
      }
      
      localStorage.setItem('preferredLanguage', lang);
      
    } catch (error) {
      console.error('Error loading translations:', error);
      setTranslations({});
    } finally {
      setLoadingTranslations(false);
    }
  };

  const t = useCallback((key, defaultValue = '') => {
    if (loadingTranslations) {
      return defaultValue || key;
    }
    return translations[key] || defaultValue || key;
  }, [translations, loadingTranslations]);

  // Load saved language
  useEffect(() => {
    const savedLanguage = localStorage.getItem('preferredLanguage') || 'en';
    setLanguage(savedLanguage);
    loadTranslations(savedLanguage);
  }, []);

  // API request helper
  const apiRequest = useCallback(async (endpoint, options = {}) => {
    const baseUrl = 'https://berariw.negattech.com/api/';
    try {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`HTTP ${response.status} error for ${endpoint}:`, errorText);
        
        try {
          const errorData = JSON.parse(errorText);
          throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.message || errorText.substring(0, 100)}`);
        } catch {
          throw new Error(`HTTP error! status: ${response.status}, message: ${errorText.substring(0, 100)}`);
        }
      }
      
      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        console.error('Failed to parse JSON:', responseText.substring(0, 500));
        throw new Error(`Server returned non-JSON response. Status: ${response.status}`);
      }
      
      return data;
    } catch (error) {
      console.error(`API Error (${endpoint}):`, error);
      throw error;
    }
  }, []);

  // Fetch listing data
  const fetchListing = async () => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams(location.search);
      const agentId = params.get('agent_id');
      const url = agentId ? `listings.php?id=${id}&include_commission=true&agent_id=${agentId}` : `listings.php?id=${id}&include_commission=true`;
      
      const data = await apiRequest(url);
      
      if (data.success && data.listing) {
        setListing(data.listing);
        setIsClaimedView(data.listing.is_claimed_view === true);
        
        await apiRequest('listings.php', {
          method: 'POST',
          body: JSON.stringify({
            action: 'update_views',
            id: id,
            category: data.listing.category || 'cars'
          })
        });
      } else if (data.success && data.listings && data.listings.length > 0) {
        setListing(data.listings[0]);
        setIsClaimedView(data.listings[0].is_claimed_view === true);
        
        await apiRequest('listings.php', {
          method: 'POST',
          body: JSON.stringify({
            action: 'update_views',
            id: id,
            category: data.listings[0].category || 'cars'
          })
        });
      } else {
        setError(t('listingNotFound'));
      }
    } catch (error) {
      console.error('Error fetching listing:', error);
      setError(t('failedToLoad'));
    } finally {
      setLoading(false);
    }
  };

  // ==================== SINGLE SOURCE OF TRUTH ====================
  // The user who should be contacted for this listing
  const contactUserId = useMemo(() => {
    if (!listing) return null;
    // For claimed listings, contact the agent
    if (isClaimedView && listing.agent_id) {
      return listing.agent_id;
    }
    // For normal listings, contact the original owner
    return listing.user_id;
  }, [listing, isClaimedView]);

  // The phone number to call (based on contact user)
  const getCallPhoneNumber = useCallback(() => {
    const storedReferrer = sessionStorage.getItem(`referrer_${id}`);
    const activeReferrer = referrerPhone || storedReferrer;
    
    if (activeReferrer) {
      return activeReferrer;
    }
    
    // For claimed listings, use agent's phone
    if (isClaimedView && listing?.agent_phone) {
      return listing.agent_phone;
    }
    
    // For normal listings, use original owner's phone
    return listing?.phone;
  }, [referrerPhone, id, listing, isClaimedView]);

  // The name to display for the seller
  const getSellerName = useCallback(() => {
    if (isClaimedView && listing?.agent_name) {
      return listing.agent_name;
    }
    return listing?.user_name || listing?.username || 'Seller';
  }, [listing, isClaimedView]);

  // Get seller profile image
  const getSellerProfileImage = useCallback(() => {
    if (isClaimedView && listing?.agent_profile_image) {
      return listing.agent_profile_image;
    }
    return listing?.user_profile_pic;
  }, [isClaimedView, listing]);

  // Check if the current user is the contact person (should NOT see call/message buttons)
  const isCurrentUserTheContact = useCallback(() => {
    if (!user || !contactUserId) return false;
    return user.id === contactUserId;
  }, [user, contactUserId]);

  // Check if user can send message (not the contact person)
  const canSendMessage = useMemo(() => {
    return !isCurrentUserTheContact();
  }, [isCurrentUserTheContact]);

  // ==================== Ad type utilities ====================
  const normalizeAdType = useCallback((dbType) => {
    if (!dbType) return 'sale';
    
    const typeString = String(dbType).toLowerCase().trim();
    
    if (['wanted', 'want'].includes(typeString)) return 'wanted';
    if (['rent', 'for_rent', 'for rent'].includes(typeString)) return 'rent';
    if (['sale', 'for_sale', 'for sale'].includes(typeString)) return 'sale';
    if (['agent-sale', 'agent_sale', 'agent sale'].includes(typeString)) return 'agent-sale';
    if (typeString.includes('want') || typeString.includes('ፈለገ')) return 'wanted';
    if (typeString.includes('rent') || typeString.includes('ኪራይ')) return 'rent';
    if (typeString.includes('sale') || typeString.includes('ሽያጭ')) return 'sale';
    if (typeString.includes('agent') || typeString.includes('ወኪል')) return 'agent-sale';
    
    return 'sale';
  }, []);

  const formatAdType = useCallback((type) => {
    if (!type) return t('forSale');
    
    const normalized = normalizeAdType(type);
    
    switch(normalized) {
      case 'rent': return t('forRent');
      case 'sale': return t('forSale');
      case 'wanted': return t('wanted');
      case 'agent-sale': return t('agentSale');
      default: return t('forSale');
    }
  }, [t, normalizeAdType]);

  const getAdTypeClass = useCallback((type) => {
    if (!type) return 'dash-sale';
    const normalized = normalizeAdType(type);
    return `dash-${normalized}`;
  }, [normalizeAdType]);

  // Time formatting
  const formatTimeAgo = useCallback((dateString) => {
    if (!dateString) return t('recently');
    
    try {
      const utcDate = new Date(dateString + ' UTC');
      
      if (isNaN(utcDate.getTime())) {
        console.error('Invalid date:', dateString);
        return t('recently');
      }
      
      const now = new Date();
      const diffMs = now - utcDate;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);
      
      if (language === 'am') {
        if (diffMins < 1) return `አሁን`;
        if (diffMins < 60) return `ከ${diffMins} ደቂቃ`;
        if (diffHours < 24) return `ከ${diffHours} ሰዓት`;
        if (diffDays < 7) return `ከ${diffDays} ቀን`;
        return utcDate.toLocaleDateString('am-ET', { month: 'short', day: 'numeric' });
      } else {
        if (diffMins < 1) return `just now`;
        if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
        if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
        return utcDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
    } catch (error) {
      console.error('Error formatting date:', error);
      return t('recently');
    }
  }, [language, t]);

  // Format price
  const formatPrice = useCallback((price) => {
    if (!price || price === '') {
      return t('priceN_A', 'Price N/A');
    }
    
    const isNumericString = /^[\d,]+(\.\d+)?$/.test(String(price).replace(/,/g, ''));
    
    if (isNumericString) {
      const numericPrice = parseFloat(String(price).replace(/,/g, ''));
      const formattedNumber = numericPrice.toLocaleString(language === 'am' ? 'am-ET' : 'en-US');
      return `${formattedNumber} ${t('birr', 'Birr')}`;
    }
    
    return price;
  }, [language, t]);

  // Get listing title
  const getListingTitle = useCallback((listing) => {
    if (!listing) return '';
    
    if (listing.category === 'houses') {
      const houseType = listing.house_type || listing.property_type || t('house');
      const translatedHouseType = t(houseType, houseType);
      return `${translatedHouseType} ${listing.bedrooms ? `(${listing.bedrooms} ${t('bedrooms')})` : ''}`;
    } else if (listing.category === 'cars') {
      return `${listing.make || ''} ${listing.model || ''} ${listing.year ? `(${listing.year})` : ''}`.trim();
    } else if (listing.category === 'others') {
      return listing.title || listing.sub_category || t('item');
    }
    return 'Listing';
  }, [t]);

  // Agent Sale Helper Functions
  const isAgentSale = useCallback(() => {
    return listing?.commission?.is_agent_sale === true || 
           listing?.is_agent_sale === 1 || 
           listing?.ad_type === 'agent-sale';
  }, [listing]);

  const getCommissionDisplay = useCallback(() => {
    if (!isAgentSale()) return null;
    
    const commission = listing?.commission || {};
    
    if (commission.commission_display) {
      return commission.commission_display;
    }
    
    const type = commission.commission_type || listing?.commission_type;
    const percentage = commission.commission_percentage || listing?.commission_percentage;
    const fixed = commission.commission_fixed || listing?.commission_fixed;
    
    if (type === 'percentage' && percentage) {
      return `${percentage}%`;
    } else if (type === 'fixed' && fixed) {
      return formatPrice(fixed);
    } else if (type === 'negotiable') {
      return t('negotiable');
    }
    
    return t('commissionApplies');
  }, [listing, isAgentSale, t, formatPrice]);

  const getAgencyName = useCallback(() => {
    if (!isAgentSale()) return null;
    return listing?.commission?.agency_name || listing?.agency_name;
  }, [listing, isAgentSale]);

  const getLicenseNumber = useCallback(() => {
    if (!isAgentSale()) return null;
    return listing?.commission?.license_number || listing?.license_number;
  }, [listing, isAgentSale]);

  // Get listing icon
  const getListingIcon = useCallback((listing) => {
    if (!listing) return '📋';
    
    if (listing.category === 'cars') return '🚗';
    if (listing.category === 'houses') return '🏠';
    if (listing.category === 'others') return '📦';
    return '📋';
  }, []);

  // Get image URL
  const getImageUrl = useCallback((photoUrl) => {
    if (!photoUrl) return null;
    if (photoUrl.startsWith('http')) return photoUrl;
    const cleanUrl = photoUrl.startsWith('/') ? photoUrl.substring(1) : photoUrl;
    if (cleanUrl.includes('uploads/')) {
      return `https://berariw.negattech.com/${cleanUrl}`;
    }
    return `https://berariw.negattech.com/uploads/${cleanUrl}`;
  }, []);

  // Lightbox functions
  const openLightbox = useCallback((index) => {
    setLightboxImageIndex(index);
    setShowLightbox(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setShowLightbox(false);
  }, []);

  const navigateLightboxImage = useCallback((direction) => {
    if (!listing?.photos) return;
    
    setLightboxImageIndex(prev => {
      if (direction === 'next') {
        return prev === listing.photos.length - 1 ? 0 : prev + 1;
      } else {
        return prev === 0 ? listing.photos.length - 1 : prev - 1;
      }
    });
  }, [listing]);

  // Preload images
  const preloadImages = useCallback((currentIndex, photos) => {
    if (!photos || photos.length === 0) return;
    
    const preloadCount = 2;
    const imagesToPreload = [];
    
    for (let i = 1; i <= preloadCount; i++) {
      const nextIndex = (currentIndex + i) % photos.length;
      const prevIndex = (currentIndex - i + photos.length) % photos.length;
      
      if (!imageErrors[`${listing?.id}_${nextIndex}`]) {
        const nextUrl = getImageUrl(photos[nextIndex]);
        if (nextUrl) imagesToPreload.push(nextUrl);
      }
      if (!imageErrors[`${listing?.id}_${prevIndex}`]) {
        const prevUrl = getImageUrl(photos[prevIndex]);
        if (prevUrl) imagesToPreload.push(prevUrl);
      }
    }
    
    const preload = () => {
      imagesToPreload.forEach(src => {
        const img = new Image();
        img.src = src;
      });
    };

    if ('requestIdleCallback' in window) {
      requestIdleCallback(preload);
    } else {
      setTimeout(preload, 200);
    }
  }, [getImageUrl, imageErrors, listing?.id]);

  // Preload images when index changes
  useEffect(() => {
    if (listing?.photos) {
      preloadImages(currentImageIndex, listing.photos);
    }
  }, [currentImageIndex, listing?.photos, preloadImages]);

  // Handle image error
  const handleImageError = useCallback((listingId, photoIndex) => {
    setImageErrors(prev => ({
      ...prev,
      [`${listingId}_${photoIndex}`]: true
    }));
  }, []);

  // Get views count
  const getViews = useCallback((listing) => {
    return listing.views || listing.view_count || 0;
  }, []);

  // Image navigation
  const handleNextImage = useCallback(() => {
    if (listing?.photos) {
      requestAnimationFrame(() => {
        setCurrentImageIndex(prev => 
          prev === listing.photos.length - 1 ? 0 : prev + 1
        );
      });
    }
  }, [listing]);

  const handlePrevImage = useCallback(() => {
    if (listing?.photos) {
      requestAnimationFrame(() => {
        setCurrentImageIndex(prev => 
          prev === 0 ? listing.photos.length - 1 : prev - 1
        );
      });
    }
  }, [listing]);

  const handleDotClick = useCallback((index) => {
    requestAnimationFrame(() => {
      setCurrentImageIndex(index);
    });
  }, []);

  // Touch event handlers
  const handleTouchStart = useCallback((e) => {
    const touch = e.touches[0];
    setTouchStart(touch.clientX);
    setTouchEnd(touch.clientX);
    
    if (touchTimeoutRef.current) {
      clearTimeout(touchTimeoutRef.current);
    }
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (!touchStart) return;
    
    const touch = e.touches[0];
    setTouchEnd(touch.clientX);
    
    if (imageGalleryRef.current) {
      const diff = touch.clientX - touchStart;
      const opacity = 1 - Math.min(Math.abs(diff) / 500, 0.3);
      imageGalleryRef.current.style.opacity = opacity;
    }
  }, [touchStart]);

  const handleTouchEnd = useCallback(() => {
    if (!touchStart || !touchEnd || !listing?.photos) {
      setTouchStart(null);
      setTouchEnd(null);
      if (imageGalleryRef.current) {
        imageGalleryRef.current.style.opacity = '1';
      }
      return;
    }

    const distance = touchEnd - touchStart;
    const isLeftSwipe = distance < -MIN_SWIPE_DISTANCE;
    const isRightSwipe = distance > MIN_SWIPE_DISTANCE;

    requestAnimationFrame(() => {
      if (isLeftSwipe) {
        handleNextImage();
      } else if (isRightSwipe) {
        handlePrevImage();
      }
    });

    requestAnimationFrame(() => {
      if (imageGalleryRef.current) {
        imageGalleryRef.current.style.opacity = '1';
      }
    });

    touchTimeoutRef.current = setTimeout(() => {
      setTouchStart(null);
      setTouchEnd(null);
    }, 100);
  }, [touchStart, touchEnd, listing?.photos, handleNextImage, handlePrevImage]);

  // Clean up touch timeout
  useEffect(() => {
    return () => {
      if (touchTimeoutRef.current) {
        clearTimeout(touchTimeoutRef.current);
      }
    };
  }, []);

  // ==================== SHARE FUNCTIONS - FIXED FOR CLAIMED LISTINGS ====================
  
  // Generate PHP share URL (with proper meta tags for preview images)
  const generatePhpShareUrl = useCallback((includeReferral = true, customPhone = null) => {
    if (!listing) return window.location.href;
    
    // Base PHP URL
    const basePhpUrl = `${window.location.origin}/listing-detail.php`;
    
    // Build query parameters
    const params = new URLSearchParams();
    params.set('id', listing.id);
    
    // CRITICAL FIX: Always include agent_id for claimed listings
    if (isClaimedView && listing.agent_id) {
      params.set('agent_id', listing.agent_id);
    }
    
    // Add referral phone if provided
    if (includeReferral && customPhone) {
      params.set('ref', encodeURIComponent(customPhone));
    } else if (includeReferral && referrerPhone) {
      params.set('ref', encodeURIComponent(referrerPhone));
    } else if (includeReferral === false) {
      params.set('ref', 'share');
    }
    
    return `${basePhpUrl}?${params.toString()}`;
  }, [listing, isClaimedView, referrerPhone]);

  // Regular share click - uses PHP page for preview images
  const handleShareClick = useCallback(() => {
    if (!listing) {
      const url = window.location.href;
      if (navigator.share) {
        navigator.share({ title: 'Berariw Listing', url }).catch(() => {});
      } else {
        navigator.clipboard.writeText(url).catch(() => alert('Link: ' + url));
      }
      return;
    }

    const title = getListingTitle(listing);
    const price = formatPrice(listing.price);
    let category = 'listing';
    if (listing.category === 'cars') category = 'car';
    else if (listing.category === 'houses') category = 'property';
    else if (listing.category === 'others') category = 'item';
    
    // Generate PHP share URL (with ref=share for regular share)
    const shareUrl = generatePhpShareUrl(false);
    
    let shareText = `የዚህን ${category} ሙሉ መረጃ በራሪው ላይ ያገኙታል: ${title} - ${price}\n\n${shareUrl}`;
    
    if (isClaimedView && listing.agent_name) {
      shareText = `🤝 Handled by Agent: ${listing.agent_name}\n\n${shareText}`;
    }
    
    const shareData = { 
      title, 
      text: shareText, 
      url: shareUrl 
    };

    if (navigator.share) {
      navigator.share(shareData).catch((err) => {
        console.log('Share cancelled or failed:', err);
        navigator.clipboard.writeText(shareUrl).catch(() => prompt('Copy this link:', shareUrl));
      });
    } else {
      navigator.clipboard.writeText(shareUrl).catch(() => prompt('Copy this link:', shareUrl));
    }
  }, [listing, getListingTitle, formatPrice, generatePhpShareUrl, isClaimedView]);

  // Agent sale share click (earn commission)
  const handleAgentShareClick = useCallback(() => {
    // Pre-fill the phone number with agent's phone if available
    if (isClaimedView && listing.agent_phone) {
      setPhoneNumber(listing.agent_phone);
    } else {
      setPhoneNumber('');
    }
    setShareError(null);
    setGeneratedReferralLink('');
    setLinkCopied(false);
    setShowShareModal(true);
    
    setTimeout(() => {
      if (phoneInputRef.current) {
        phoneInputRef.current.focus();
      }
    }, 100);
  }, [listing, isClaimedView]);

  // Share modal submit - generates PHP URL with referral
  const handleShareModalSubmit = useCallback(() => {
    if (!phoneNumber.trim()) {
      setShareError(t('phoneRequired') || 'Phone number is required');
      return;
    }
    
    const ethiopianPhoneRegex = /^(09|\+2519)\d{8}$/;
    if (!ethiopianPhoneRegex.test(phoneNumber.replace(/\s/g, ''))) {
      setShareError(t('invalidPhone') || 'Please enter a valid Ethiopian phone number');
      return;
    }
    
    setIsSharing(true);
    // Generate PHP URL with referral phone
    const link = generatePhpShareUrl(true, phoneNumber);
    setGeneratedReferralLink(link);
    setIsSharing(false);
  }, [phoneNumber, generatePhpShareUrl, t]);

  // Copy generated referral link
  const handleCopyGeneratedLink = useCallback(() => {
    if (!generatedReferralLink) return;
    
    navigator.clipboard.writeText(generatedReferralLink)
      .then(() => {
        setLinkCopied(true);
        if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = setTimeout(() => setLinkCopied(false), 2000);
      })
      .catch(() => {
        prompt('Copy this link:', generatedReferralLink);
      });
  }, [generatedReferralLink]);

  // Share generated link - uses PHP URL with preview images
  const handleShareGeneratedLink = useCallback(() => {
    if (!generatedReferralLink || !listing) return;
    
    const title = getListingTitle(listing);
    const price = formatPrice(listing.price);
    let category = 'listing';
    if (listing.category === 'cars') category = 'car';
    else if (listing.category === 'houses') category = 'property';
    else if (listing.category === 'others') category = 'item';
    
    const commissionDisplay = getCommissionDisplay();
    
    // Build share text with commission info
    let shareText = `💰 EARN COMMISSION! 💰\n\n${title}\n💰 ${price}\n\n👋 Click my link to view. If you buy, I earn ${commissionDisplay || 'commission'}!\n${generatedReferralLink}\n\n🚀 Berariw - Ethiopia's Marketplace`;
    
    if (isClaimedView && listing.agent_name) {
      shareText = `🤝 Agent: ${listing.agent_name}\n\n${shareText}`;
    }
    
    if (navigator.share) {
      navigator.share({ 
        title, 
        text: shareText,
        url: generatedReferralLink
      }).catch(() => {
        handleCopyGeneratedLink();
      });
    } else {
      handleCopyGeneratedLink();
    }
  }, [generatedReferralLink, listing, getListingTitle, formatPrice, getCommissionDisplay, isClaimedView, handleCopyGeneratedLink]);

  // Check if user came through a referral
  const hasReferrer = useMemo(() => {
    return referrerPhone || sessionStorage.getItem(`referrer_${id}`);
  }, [referrerPhone, id]);

  // Contact seller - Uses correct phone number
  const handleContactSeller = useCallback(() => {
    const phoneToCall = getCallPhoneNumber();
    
    if (!phoneToCall) {
      alert(t('noPhoneProvided'));
      return;
    }
    
    console.log('Dialing:', phoneToCall);
    window.open(`tel:${phoneToCall}`, '_self');
  }, [getCallPhoneNumber, t]);

  // Handle send request - Uses correct contact user ID
  const handleSendRequest = useCallback((e) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    
    if (!user) {
      alert(t('loginRequiredAlert'));
      navigate('/login');
      return;
    }
    
    if (!contactUserId) {
      alert(t('requestError'));
      return;
    }
    
    if (isCurrentUserTheContact()) {
      alert(t('cannotMessageSelf'));
      return;
    }
    
    setShowMessageModal(true);
    setMessageSuccess(false);
    setMessageError(null);
    setMessageText('');
    setConversationId(null);
  }, [user, contactUserId, isCurrentUserTheContact, t, navigate]);

  // Send message - Sends to the correct contact user
  const sendMessage = useCallback(async () => {
    if (!listing || !user || !messageText.trim()) {
      alert(t('pleaseEnterMessage'));
      return;
    }

    if (!contactUserId) {
      alert(t('requestError'));
      return;
    }

    // Check if user is trying to message themselves
    if (user.id === contactUserId) {
      alert(t('cannotMessageSelf'));
      return;
    }

    try {
      setSendingMessage(true);
      setMessageError(null);

      const messageData = {
        action: "create_request",
        buyer_id: user.id,
        message: messageText.trim()
      };
      
      // CRITICAL FIX: For claimed listings, we MUST set seller_id to the agent
      if (isClaimedView && listing.agent_id) {
        messageData.seller_id = listing.agent_id;
        
        if (listing.shop_profile_id) {
          messageData.shop_profile_id = listing.shop_profile_id;
        }
        
        messageData.agent_id = listing.agent_id;
      }

      if (listing.category === 'cars') {
        messageData.car_id = listing.id;
      } else if (listing.category === 'houses') {
        messageData.house_id = listing.id;
      } else if (listing.category === 'others') {
        messageData.others_id = listing.id;
      } else {
        throw new Error('Invalid listing category');
      }

      console.log('📤 Sending message with data:', messageData);

      const data = await apiRequest('messages_api.php', {
        method: "POST",
        body: JSON.stringify(messageData)
      });

      if (data.success) {
        setMessageSuccess(true);
        setConversationId(data.car_request_id);
        setMessageText('');
      } else {
        setMessageError(data.message || t('failedToSend'));
      }
    } catch (err) {
      console.error("Error sending message:", err);
      if (err.message.includes('no longer available') || err.message.includes('400')) {
        setMessageError(t('listingUnavailable'));
      } else if (err.message.includes('own listing')) {
        setMessageError(t('ownListingError'));
      } else {
        setMessageError(err.message || t('failedToSend'));
      }
    } finally {
      setSendingMessage(false);
    }
  }, [listing, user, messageText, apiRequest, t, isClaimedView, contactUserId]);

  // Navigate to conversation
  const handleNavigateToConversation = () => {
    if (conversationId) {
      navigate(`/messages?car_request_id=${conversationId}&from_request=true`);
    } else {
      navigate('/messages');
    }
  };

  // Close message modal
  const handleCloseMessageModal = useCallback(() => {
    setShowMessageModal(false);
    setMessageText('');
    setMessageSuccess(false);
    setMessageError(null);
    setSendingMessage(false);
    setConversationId(null);
  }, []);

  // Close share modal
  const handleCloseShareModal = useCallback(() => {
    setShowShareModal(false);
    setPhoneNumber('');
    setShareError(null);
    setGeneratedReferralLink('');
    setLinkCopied(false);
  }, []);

  // Handle back navigation
  const handleGoBack = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  // Focus textarea when modal opens
  useEffect(() => {
    if (showMessageModal && messageTextareaRef.current) {
      setTimeout(() => {
        messageTextareaRef.current?.focus();
      }, 100);
    }
  }, [showMessageModal]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = messageTextareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
    }
  }, [messageText]);

  // Handle message key press
  const handleMessageKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Stop propagation for modal content
  const handleModalContentClick = (e) => {
    e.stopPropagation();
  };

  // Clean up copy timeout
  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  // Memoized values
  const memoizedGetListingTitle = useMemo(() => 
    listing ? getListingTitle(listing) : '', 
    [listing, getListingTitle]
  );

  const memoizedFormatPrice = useMemo(() => 
    listing ? formatPrice(listing.price) : '', 
    [listing, formatPrice]
  );

  const memoizedFormatAdType = useMemo(() => 
    listing ? formatAdType(listing.ad_type) : '', 
    [listing, formatAdType]
  );

  const memoizedGetAdTypeClass = useMemo(() => 
    listing ? getAdTypeClass(listing.ad_type) : 'dash-sale', 
    [listing, getAdTypeClass]
  );

  const memoizedFormatTimeAgo = useMemo(() => 
    listing ? formatTimeAgo(listing.created_at) : t('recently'), 
    [listing, formatTimeAgo, t]
  );

  const memoizedGetViews = useMemo(() => 
    listing ? getViews(listing) : 0, 
    [listing, getViews]
  );

  const memoizedListingIcon = useMemo(() => 
    listing ? getListingIcon(listing) : '📋', 
    [listing, getListingIcon]
  );

  const memoizedIsAgentSale = useMemo(() => 
    isAgentSale(), 
    [listing, isAgentSale]
  );

  const memoizedCommissionDisplay = useMemo(() => 
    getCommissionDisplay(), 
    [listing, getCommissionDisplay]
  );

  const memoizedAgencyName = useMemo(() => 
    getAgencyName(), 
    [listing, getAgencyName]
  );

  const memoizedLicenseNumber = useMemo(() => 
    getLicenseNumber(), 
    [listing, getLicenseNumber]
  );

  // Derived values
  const isCar = listing?.category === 'cars';
  const isHouse = listing?.category === 'houses';
  const isOthers = listing?.category === 'others';
  const hasMultiplePhotos = listing?.photos && listing.photos.length > 1;
  const hasPhotos = listing?.photos && listing.photos.length > 0;

  // Loading state
  if (loading) {
    return (
      <div className="dash-detail-loading">
        <div className="dash-detail-spinner"></div>
        <p>{t('loading')}</p>
      </div>
    );
  }

  // Error state
  if (error || !listing) {
    return (
      <div className="dash-detail-error">
        <div className="dash-detail-error-icon">🚫</div>
        <h3>{error || t('listingNotFound')}</h3>
        <p>{t('listingNotFoundMessage') || 'The listing you are looking for does not exist or has been removed.'}</p>
        <button onClick={handleGoBack} className="dash-detail-error-btn">
          {t('goBack')}
        </button>
      </div>
    );
  }

  return (
    <div className="dash-listing-detail-page">
      {/* Back Arrow */}
      <button 
        className="dash-detail-back-arrow"
        onClick={handleGoBack}
        aria-label="Go back"
      >
        ←
      </button>
      
      {/* Agent Badge for Claimed Listings */}
      {isClaimedView && (
        <div className="dash-agent-badge-header">
          <div className="dash-agent-badge-content">
            <span className="dash-agent-icon">🤝</span>
            <span className="dash-agent-text">Handled by Agent: {listing.agent_name || listing.user_name}</span>
          </div>
        </div>
      )}
      
      {/* Referral Banner */}
      {hasReferrer && (
        <div className="dash-referral-banner">
          <i className="fas fa-gift" aria-hidden="true"></i>
          <span>
            {t('referredBySomeone') || 'You were referred to this listing!'}
          </span>
        </div>
      )}
      
      <div className="dash-listing-detail-content">
        {/* Header Section */}
        <div className="dash-detail-header">
          <div className="dash-detail-title-section">
            <div className="dash-detail-title-row">
              <h1 className="dash-detail-title">{memoizedGetListingTitle}</h1>
              <div className="dash-detail-price">{memoizedFormatPrice}</div>
            </div>
            <div className="dash-detail-subtitle-row">
              <span className="dash-detail-subtitle">
                <i className="fas fa-eye" aria-hidden="true"></i>
                <span>{t('seenTimes').replace('{count}', memoizedGetViews)}</span>
              </span>
              <span className="dash-detail-subtitle">
                <i className="fas fa-clock" aria-hidden="true"></i>
                <span>{t('postedAgo').replace('{time}', memoizedFormatTimeAgo)}</span>
              </span>
            </div>
          </div>
          
          <div className="dash-detail-badge-container">
            <span className="dash-detail-badge dash-detail-category-badge">
              {isCar ? `🚗 ${t('car')}` : isHouse ? `🏠 ${t('house')}` : `📦 ${t('item')}`}
            </span>
            <span className={`dash-detail-badge ${memoizedGetAdTypeClass}`}>
              {memoizedFormatAdType}
            </span>
          </div>
        </div>

        {/* Body Section */}
        <div className="dash-detail-body">
          {/* Image Gallery */}
          <div className="dash-detail-section">
            <div 
              className="dash-detail-image-gallery"
              onContextMenu={(e) => e.preventDefault()}
              ref={imageGalleryRef}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              style={{ touchAction: 'pan-y' }}
            >
              {hasPhotos ? (
                <div className="dash-detail-image-wrapper">
                  <img 
                    src={getImageUrl(listing.photos[currentImageIndex])} 
                    alt={`${memoizedGetListingTitle} - ${currentImageIndex + 1}`}
                    className="dash-detail-main-image"
                    loading="eager"
                    fetchPriority="high"
                    onClick={() => openLightbox(currentImageIndex)}
                    onError={() => handleImageError(listing.id, currentImageIndex)}
                  />
                  <button 
                    className="dash-detail-zoom-icon"
                    onClick={() => openLightbox(currentImageIndex)}
                    aria-label="Zoom image"
                  >
                    <i className="fas fa-search-plus" aria-hidden="true"></i>
                  </button>
                </div>
              ) : (
                <div className="dash-detail-no-image-slide">
                  <div className="dash-detail-no-image-icon">{memoizedListingIcon}</div>
                  <p>{t('noImagesAvailable')}</p>
                </div>
              )}

              {hasMultiplePhotos && (
                <>
                  <button 
                    type="button"
                    className="dash-detail-image-nav-btn dash-detail-prev-btn" 
                    onClick={handlePrevImage}
                    aria-label="Previous image"
                  >
                    ‹
                  </button>
                  <button 
                    type="button"
                    className="dash-detail-image-nav-btn dash-detail-next-btn" 
                    onClick={handleNextImage}
                    aria-label="Next image"
                  >
                    ›
                  </button>
                  <div className="dash-detail-image-counter" aria-live="polite">
                    {currentImageIndex + 1} / {listing.photos.length}
                  </div>
                </>
              )}
            </div>

            {/* Image Dots */}
            {hasMultiplePhotos && (
              <div className="dash-detail-image-dots" role="tablist">
                {listing.photos.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`dash-detail-image-dot ${index === currentImageIndex ? 'dash-active' : ''}`}
                    onClick={() => handleDotClick(index)}
                    aria-label={`Go to image ${index + 1}`}
                    aria-selected={index === currentImageIndex}
                    role="tab"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Agent Sale Information Section */}
          {memoizedIsAgentSale && (
            <div className="dash-detail-section dash-agent-sale-section">
              <div className="dash-agent-sale-header">
                <i className="fas fa-building" aria-hidden="true"></i>
                <h2>{t('agentSale') || 'Agent Sale'}</h2>
              </div>
              
              <div className="dash-agent-sale-content">
                {memoizedCommissionDisplay && (
                  <div className="dash-agent-commission">
                    <span className="dash-agent-label">{t('commission') || 'Commission'}:</span>
                    <span className="dash-agent-value dash-commission-value">
                      {memoizedCommissionDisplay}
                    </span>
                  </div>
                )}
                
                {memoizedAgencyName && (
                  <div className="dash-agent-agency">
                    <span className="dash-agent-label">{t('agency') || 'Agency'}:</span>
                    <span className="dash-agent-value">{memoizedAgencyName}</span>
                  </div>
                )}
                
                {memoizedLicenseNumber && (
                  <div className="dash-agent-license">
                    <span className="dash-agent-label">{t('license') || 'License'}:</span>
                    <span className="dash-agent-value">{memoizedLicenseNumber}</span>
                  </div>
                )}
                
                <div className="dash-agent-badge">
                  <i className="fas fa-check-circle" aria-hidden="true"></i>
                  <span>{t('licensedAgent') || 'Licensed Real Estate Agent'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Details Section */}
          <div className="dash-detail-section">
            <h2>{isCar ? t('carDetails') : isHouse ? t('propertyDetails') : t('itemDetails') || 'Item Details'}</h2>
            <div className="dash-detail-grid">
              {isCar ? (
                <>
                  <DetailItem label={t('make')} value={listing.make} highlight t={t} />
                  <DetailItem label={t('model')} value={listing.model} t={t} />
                  <DetailItem label={t('year')} value={listing.year} t={t} />
                  <DetailItem label={t('transmission')} value={listing.transmission} t={t} translate={true} />
                  <DetailItem label={t('fuelType')} value={listing.fuel_type} t={t} translate={true} />
                  <DetailItem 
                    label={t('mileage')} 
                    value={listing.mileage ? `${Number(listing.mileage).toLocaleString()} km` : null} 
                    t={t}
                  />
                  <DetailItem label={t('address') || 'Address'} value={listing.address} fullWidth t={t} translate={true} />
                </>
              ) : isHouse ? (
                <>
                  <DetailItem label={t('houseType')} value={listing.house_type || listing.property_type} highlight t={t} translate={true} />
                  <DetailItem label={t('bedrooms')} value={listing.bedrooms} t={t} />
                  <DetailItem label={t('bathrooms')} value={listing.bathrooms} t={t} />
                  <DetailItem 
                    label={t('area')} 
                    value={listing.area ? `${Number(listing.area).toLocaleString()} ${t('sqft') || 'sq ft'}` : null} 
                    t={t}
                  />
                  <DetailItem label={t('address')} value={listing.address} fullWidth t={t} translate={true} />
                </>
              ) : isOthers ? (
                <>
                  {listing.address && (
                    <DetailItem label={t('address') || 'Address'} value={listing.address} fullWidth highlight t={t} translate={true} />
                  )}
                  {listing.condition && (
                    <DetailItem label={t('condition') || 'Condition'} value={listing.condition} t={t} translate={true} />
                  )}
                </>
              ) : null}
              
              {listing.location && (
                <DetailItem label={t('location')} value={listing.location} t={t} translate={true} />
              )}
            </div>
          </div>

          {/* Description Section */}
          {listing.description && (
            <div className="dash-detail-section">
              <h2>{t('description')}</h2>
              <p className="dash-detail-description">{listing.description}</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="dash-detail-actions">
          <div className="dash-detail-primary-actions">
            {/* Call Button */}
            {getCallPhoneNumber() && !isCurrentUserTheContact() && (
              <ActionButton
                onClick={handleContactSeller}
                icon="fas fa-phone"
                text={t('call')}
                className="dash-detail-call-btn"
              />
            )}
            
            {/* Share Button */}
            <ActionButton
              onClick={memoizedIsAgentSale ? handleAgentShareClick : handleShareClick}
              icon="fas fa-share-alt"
              text={memoizedIsAgentSale ? (t('shareAndEarn') || "Share & Earn") : (t('share') || "Share")}
              className={`dash-detail-share-btn ${memoizedIsAgentSale ? 'dash-share-earn-btn' : ''}`}
            />
            
            {/* Message Button */}
            {!isCurrentUserTheContact() ? (
              <ActionButton
                onClick={handleSendRequest}
                icon="fas fa-envelope"
                text={t('message')}
                className="dash-detail-message-btn"
                disabled={!canSendMessage}
              />
            ) : (
              <div className="dash-detail-owner-message">
                <i className="fas fa-info-circle" aria-hidden="true"></i>
                <span>{t('thisIsYourListing') || 'This is your listing'}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {showLightbox && hasPhotos && (
        <div 
          className="dash-detail-lightbox-overlay" 
          onClick={closeLightbox}
          ref={lightboxRef}
        >
          <div 
            className="dash-detail-lightbox-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              className="dash-detail-lightbox-close"
              onClick={closeLightbox}
              aria-label="Close lightbox"
            >
              ×
            </button>
            
            {hasMultiplePhotos && (
              <>
                <button 
                  className="dash-detail-lightbox-nav dash-detail-lightbox-prev"
                  onClick={() => navigateLightboxImage('prev')}
                  aria-label="Previous image"
                >
                  ‹
                </button>
                <button 
                  className="dash-detail-lightbox-nav dash-detail-lightbox-next"
                  onClick={() => navigateLightboxImage('next')}
                  aria-label="Next image"
                >
                  ›
                </button>
              </>
            )}
            
            <div className="dash-detail-lightbox-image-container">
              <img 
                src={getImageUrl(listing.photos[lightboxImageIndex])}
                alt={`${memoizedGetListingTitle} - ${lightboxImageIndex + 1}`}
                className="dash-detail-lightbox-image"
                onError={() => handleImageError(listing.id, lightboxImageIndex)}
              />
            </div>
            
            {hasMultiplePhotos && (
              <div className="dash-detail-lightbox-counter" aria-live="polite">
                {lightboxImageIndex + 1} / {listing.photos.length}
              </div>
            )}
            
            <div className="dash-detail-lightbox-caption">
              {memoizedGetListingTitle}
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="dash-detail-message-modal-overlay" onClick={handleCloseShareModal}>
          <div 
            className="dash-detail-message-modal-content dash-share-modal-content"
            onClick={handleModalContentClick}
          >
            <div className="dash-share-modal-body">
              <div className="dash-share-icon">💰</div>
              <h3>{t('earnCommission') || 'Earn Commission!'}</h3>
              
              {!generatedReferralLink ? (
                <>
                  <p className="dash-share-description">
                    {t('sharePhonePrompt') || 'Enter your phone number to get a unique referral link. You will earn commission if someone buys this property through your link.'}
                  </p>
                  
                  <div className="dash-share-form">
                    <label htmlFor="sharePhoneInput">
                      {t('phoneNumber') || 'Phone Number'} <span className="dash-required">*</span>
                    </label>
                    <input
                      ref={phoneInputRef}
                      type="tel"
                      id="sharePhoneInput"
                      className="dash-share-phone-input"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="0912345678 or +251912345678"
                      disabled={isSharing}
                    />
                    {shareError && (
                      <div className="dash-share-error" role="alert">
                        {shareError}
                      </div>
                    )}
                  </div>

                  <div className="dash-share-modal-actions">
                    <button
                      type="button"
                      onClick={handleCloseShareModal}
                      className="dash-share-cancel-btn"
                      disabled={isSharing}
                    >
                      {t('cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={handleShareModalSubmit}
                      disabled={!phoneNumber.trim() || isSharing}
                      className="dash-share-submit-btn"
                    >
                      {isSharing ? t('processing') || 'Processing...' : t('generateLink') || 'Generate Link'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="dash-generated-link-container">
                    <div className="dash-generated-link">
                      {generatedReferralLink}
                    </div>
                    <div className="dash-link-actions">
                      <button
                        type="button"
                        onClick={handleCopyGeneratedLink}
                        className={`dash-link-action-btn dash-copy-link-btn ${linkCopied ? 'dash-copied' : ''}`}
                      >
                        <i className={linkCopied ? "fas fa-check" : "fas fa-copy"}></i>
                        {linkCopied ? (t('copied') || 'Copied!') : (t('copy') || 'Copy')}
                      </button>
                      <button
                        type="button"
                        onClick={handleShareGeneratedLink}
                        className="dash-link-action-btn dash-share-link-btn"
                      >
                        <i className="fas fa-share-alt"></i>
                        {t('share') || 'Share'}
                      </button>
                    </div>
                  </div>
                  
                  <div className="dash-share-modal-actions dash-single-action">
                    <button
                      type="button"
                      onClick={handleCloseShareModal}
                      className="dash-share-done-btn"
                    >
                      {t('done') || 'Done'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseShareModal}
                      className="dash-share-cancel-btn"
                      disabled={isSharing}
                    >
                      {t('cancel')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {showMessageModal && (
        <div className="dash-detail-message-modal-overlay" onClick={handleCloseMessageModal}>
          <div 
            className="dash-detail-message-modal-content" 
            onClick={handleModalContentClick}
          >
            <div className="dash-detail-message-modal-header">
              <h2>{t('sendMessage')}</h2>
              <button 
                type="button"
                className="dash-detail-message-modal-close-btn" 
                onClick={handleCloseMessageModal}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <div className="dash-detail-message-modal-car-info">
              <div className="dash-detail-message-modal-car-image">
                {listing.photos?.[0] ? (
                  <img 
                    src={getImageUrl(listing.photos[0])} 
                    alt={memoizedGetListingTitle}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentNode.innerHTML = `<div class="dash-detail-message-car-placeholder">${memoizedListingIcon}</div>`;
                    }}
                  />
                ) : (
                  <div className="dash-detail-message-car-placeholder">{memoizedListingIcon}</div>
                )}
              </div>
              <div className="dash-detail-message-modal-car-text">
                <div className="dash-detail-message-modal-car-title">
                  {memoizedGetListingTitle}
                </div>
                <div className="dash-detail-message-modal-car-price">
                  {memoizedFormatPrice}
                </div>
                <div className="dash-detail-message-modal-car-seller">
                  {t('seller')}: <strong>{getSellerName()}</strong>
                  {memoizedIsAgentSale && memoizedAgencyName && (
                    <span className="dash-message-agent-badge">
                      ({memoizedAgencyName})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="dash-detail-message-modal-body">
              {messageSuccess ? (
                <div className="dash-detail-message-success">
                  <div className="dash-detail-success-icon">✓</div>
                  <h3>{t('conversationStarted')}</h3>
                  <p>{t('messageSentSuccess')}</p>
                  <p className="dash-detail-hint">{t('continueInMessages')}</p>
                  <div className="dash-detail-success-actions">
                    <button 
                      type="button"
                      className="dash-detail-success-btn dash-detail-view-conversation-btn"
                      onClick={handleNavigateToConversation}
                    >
                      {t('viewConversation')}
                    </button>
                    <button 
                      type="button"
                      className="dash-detail-success-btn dash-detail-close-btn"
                      onClick={handleCloseMessageModal}
                    >
                      {t('close')}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="dash-detail-message-input-container">
                    <label htmlFor="dashDetailMessageTextarea">{t('typeYourMessage')}</label>
                    <textarea
                      ref={messageTextareaRef}
                      id="dashDetailMessageTextarea"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyPress={handleMessageKeyPress}
                      placeholder={
                        isCar 
                          ? t('messagePlaceholderCar') || "Hi, I'm interested in this car. Is it still available?"
                          : isHouse
                            ? t('messagePlaceholderHouse') || "Hi, I'm interested in this property. Is it still available?"
                            : t('messagePlaceholderItem') || "Hi, I'm interested in this item. Is it still available?"
                      }
                      rows="3"
                      className="dash-detail-message-textarea"
                      disabled={sendingMessage}
                      autoFocus
                    />
                    {messageError && (
                      <div className="dash-detail-message-error" role="alert">
                        {messageError}
                      </div>
                    )}
                    <div className="dash-detail-message-hint">
                      {t('messageHint') || "Your message will start a conversation with the seller."}
                    </div>
                  </div>

                  <div className="dash-detail-message-modal-actions">
                    <button
                      type="button"
                      onClick={handleCloseMessageModal}
                      className="dash-detail-message-cancel-btn"
                      disabled={sendingMessage}
                    >
                      {t('cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={sendMessage}
                      disabled={!messageText.trim() || sendingMessage || isCurrentUserTheContact()}
                      className="dash-detail-message-send-btn"
                    >
                      {sendingMessage ? t('sending') : t('send')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// DetailItem component
const DetailItem = ({ label, value, highlight = false, fullWidth = false, t = (v) => v, translate = false }) => {
  if (!value && value !== 0) return null;
  
  const displayValue = translate ? t(value, value) : value;
  
  return (
    <div className={`dash-detail-item ${fullWidth ? 'dash-detail-item-fullwidth' : ''}`}>
      <div className="dash-detail-label">{label}</div>
      <div className={`dash-detail-value ${highlight ? 'dash-detail-highlight' : ''}`}>
        {displayValue}
      </div>
    </div>
  );
};

// ActionButton component
const ActionButton = ({ onClick, icon, text, className, disabled = false }) => (
  <button 
    type="button"
    className={`dash-detail-action-btn ${className}`}
    onClick={onClick}
    disabled={disabled}
  >
    <i className={icon} aria-hidden="true"></i>
    <span>{text}</span>
  </button>
);

export default ListingDetailPage;