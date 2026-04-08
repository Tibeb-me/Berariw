import React, { useState, useEffect, useContext, useRef, useCallback, useMemo } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import './dashboard.css';

// Import extracted components
import DashBrowseListings from './dashBrowseListings.jsx';
import DashHeader from './dashHeader.jsx';
import DashboardFooter from './dashboardFooter.jsx';

// ==================== OFFLINE BANNER COMPONENT ====================
const OfflineBanner = React.memo(function OfflineBanner({ isOnline, isOfflineMode, t }) {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setShowBanner(true);
    } else {
      const timer = setTimeout(() => setShowBanner(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOnline]);

  if (!showBanner) return null;

  return (
    <div className={`dash-offline-banner ${isOnline ? 'dash-online-banner' : ''}`}>
      <div className="dash-offline-banner-content">
        <span className="dash-offline-icon">{isOnline ? '✅' : '📡'}</span>
        <span className="dash-offline-text">
          {isOnline 
            ? (t ? t('connectionRestored', 'Connection restored!') : 'Connection restored!')
            : (t ? t('offlineMode', 'You are offline. Showing cached data.') : 'You are offline. Showing cached data.')}
        </span>
      </div>
    </div>
  );
});

// ==================== LANGUAGE SELECTOR MODAL ====================
const LanguageSelectorModal = React.memo(function LanguageSelectorModal({
  show,
  onLanguageSelect
}) {
  const handleLanguageSelect = (lang) => {
    localStorage.setItem('languageSelected', 'true');
    onLanguageSelect(lang);
  };

  const handleModalContentClick = (e) => {
    e.stopPropagation();
  };

  if (!show) return null;

  return (
    <div className="dash-language-modal-overlay">
      <div className="dash-language-modal-content" onClick={handleModalContentClick}>
        <div className="dash-language-modal-header">
          <div className="dash-language-icon">🌍</div>
          <h2 className="dash-language-modal-title">
            እባክዎ ቋንቋዎን ይምረጡ / Please select your language
          </h2>
          <p className="dash-language-modal-subtitle">
            ይህንን አገልግሎት በምትመርጡት ቋንቋ ለማየት / Choose your preferred language for this service
          </p>
        </div>

        <div className="dash-language-options">
          <button
            type="button"
            className="dash-language-option"
            onClick={() => handleLanguageSelect('am')}
          >
            <div className="dash-language-option-content">
              <div className="dash-language-flag">🇪🇹</div>
              <div className="dash-language-text">
                <div className="dash-language-name">አማርኛ</div>
                <div className="dash-language-label">Amharic</div>
              </div>
              <div className="dash-language-check">✓</div>
            </div>
          </button>

          <button
            type="button"
            className="dash-language-option"
            onClick={() => handleLanguageSelect('en')}
          >
            <div className="dash-language-option-content">
              <div className="dash-language-flag">🇺🇸</div>
              <div className="dash-language-text">
                <div className="dash-language-name">English</div>
                <div className="dash-language-label">English</div>
              </div>
              <div className="dash-language-check">✓</div>
            </div>
          </button>
        </div>

        <div className="dash-language-modal-note">
          <p>ቋንቋ በኋላ ማስተካከል ይችላሉ / You can change your language later in settings</p>
        </div>
      </div>
    </div>
  );
});

// ==================== PWA INSTALL CONSTANTS ====================
const PWA_GUIDES = {
  chrome_android: {
    title_en: 'Install on Chrome/Android',
    title_am: 'በ Chrome/Android ላይ ጫን',
    steps_en: [
      'Tap the menu button (⋮) in Chrome',
      'Select "Install app" or "Add to home screen"',
      'Follow the prompts to install'
    ],
    steps_am: [
      'ከስልክዎ ከላይ ያሉትን 3 ነጥቦች (⋮) ይንኩ',
      '"install" ወይም "Add to home screen" ይምረጡ',
      'ለመጫን መመሪያዎቹን ይከተሉ'
    ],
    icon: '📱',
    browser: 'Chrome'
  },
  safari_ios: {
    title_en: 'Install on Safari (iPhone/iPad)',
    title_am: 'በ Safari (iPhone/iPad) ላይ ጫን',
    steps_en: [
      'Tap the share icon (⎗) at the bottom',
      'Scroll down and tap "Add to Home Screen"',
      'Tap "Add" in the top right corner'
    ],
    steps_am: [
      'ከስር ያለውን የማጋራት ምልክት (⎗) ይንኩ',
      'ወደ ታች scroll እና "Add to Home Screen" ይንኩ',
      'ከላይ በቀኝ ጥግ "Add" ይንኩ'
    ],
    icon: '📱',
    browser: 'Safari'
  },
  samsung_internet: {
    title_en: 'Install on Samsung Internet',
    title_am: 'በ Samsung Internet ላይ ጫን',
    steps_en: [
      'Tap the menu button (⋮)',
      'Select "Add page to"',
      'Choose "Home screen"'
    ],
    steps_am: [
      'ከላይ ያሉትን 3 ነጥቦች (⋮) ይንኩ',
      '"Add page to" ይምረጡ',
      '"Home screen" ይምረጡ'
    ],
    icon: '📱',
    browser: 'Samsung Internet'
  },
  firefox: {
    title_en: 'Install on Firefox',
    title_am: 'በ Firefox ላይ ጫን',
    steps_en: [
      'Tap the menu button (≡)',
      'Select "Install" or "Add to Home Screen"',
      'Confirm installation'
    ],
    steps_am: [
      'ከላይ ያሉትን 3 ነጥቦች (≡) ይንኩ',
      '"ጫን" ወይም "Add to Home Screen" ይምረጡ',
      'መጫኑን ያረጋግጡ'
    ],
    icon: '🦊',
    browser: 'Firefox'
  },
  edge: {
    title_en: 'Install on Microsoft Edge',
    title_am: 'በ Microsoft Edge ላይ ጫን',
    steps_en: [
      'Tap the menu button (⋯)',
      'Select "Apps"',
      'Choose "Install this site as an app"'
    ],
    steps_am: [
      'ከላይ ያሉትን 3 ነጥቦች (⋯) ይንኩ',
      '"Apps" ይምረጡ',
      '"Install this site as an app" ይምረጡ'
    ],
    icon: '🌐',
    browser: 'Edge'
  },
  telegram: {
    title_en: 'Install from Telegram',
    title_am: 'ከ Telegram ጫን',
    steps_en: [
      'Tap the menu button (⋮) in the top right',
      'Select "Open in browser"',
      'Then follow Chrome/Android instructions'
    ],
    steps_am: [
      'ከላይ በቀኝ ጥግ ላይ ያለውን ሶስቱን ነጥቦች (⋮) ይንኩ',
      '"Open in browser" ይምረጡ',
      'ከዚያ የ Chrome/Android መመሪያዎችን ይከተሉ'
    ],
    icon: '📲',
    browser: 'Telegram'
  },
  facebook: {
    title_en: 'Install from Facebook',
    title_am: 'ከ Facebook ጫን',
    steps_en: [
      'Tap the menu button (⋮) in the top right',
      'Select "Open in browser"',
      'Then follow Chrome/Android instructions'
    ],
    steps_am: [
      'ከላይ በቀኝ ጥግ ላይ ያለውን ሶስት ነጥቦች (⋮) ይንኩ',
      '"Open in browser" ይምረጡ',
      'ከዚያ የ Chrome/Android መመሪያዎችን ይከተሉ'
    ],
    icon: '📲',
    browser: 'Facebook'
  }
};

const BROWSER_DETECTION = {
  isIOS: () => /iPad|iPhone|iPod/.test(navigator.userAgent),
  isSafari: () => /^((?!chrome|android).)*safari/i.test(navigator.userAgent) || 
                  (typeof window.safari !== 'undefined'),
  isChrome: () => /chrome|chromium|crios/i.test(navigator.userAgent) && 
                   !/edg/i.test(navigator.userAgent),
  isFirefox: () => /firefox|fxios/i.test(navigator.userAgent),
  isEdge: () => /edg/i.test(navigator.userAgent),
  isSamsungInternet: () => /samsungbrowser/i.test(navigator.userAgent),
  isOpera: () => /opr|opera/i.test(navigator.userAgent),
  isInAppBrowser: () => {
    try {
      const ua = navigator.userAgent.toLowerCase();
      return ua.includes('fb_iab') || 
             ua.includes('twitter') || 
             ua.includes('tiktok') ||
             ua.includes('instagram') ||
             ua.includes('line') ||
             ua.includes('whatsapp') ||
             ua.includes('telegram');
    } catch (e) {
      return false;
    }
  },
  isTelegram: () => {
    try {
      return navigator.userAgent.toLowerCase().includes('telegram');
    } catch (e) {
      return false;
    }
  },
  isFacebook: () => {
    try {
      return navigator.userAgent.toLowerCase().includes('fb_iab') || 
             navigator.userAgent.toLowerCase().includes('facebook');
    } catch (e) {
      return false;
    }
  }
};

// ==================== MESSAGE MODAL ====================
const MessageModal = React.memo(function MessageModal({
  show,
  listing,
  messageText,
  setMessageText,
  sending,
  messageSuccess,
  messageError,
  onClose,
  onSend,
  t,
  getImageUrl,
  getListingTitle,
  formatPrice,
  navigate
}) {
  const messageTextareaRef = useRef(null);
  
  useEffect(() => {
    if (show && messageTextareaRef.current) {
      const timer = setTimeout(() => {
        messageTextareaRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [show]);

  useEffect(() => {
    const textarea = messageTextareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
    }
  }, [messageText]);

  const handleMessageKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  const handleModalContentClick = (e) => {
    e.stopPropagation();
  };

  const handleNavigateToMessages = () => {
    navigate('/messages');
  };

  if (!show || !listing) return null;

  const isCar = listing.category === 'cars';
  const isHouse = listing.category === 'houses';
  const isOthers = listing.category === 'others';
  
  const placeholderText = isCar 
    ? (t ? t('messagePlaceholder', 'Ask about this car (e.g., "Is it still available? Can I see it?")') : 'Ask about this car')
    : isHouse
      ? (t ? t('messagePlaceholderHouse', 'Ask about this property (e.g., "Is it still available? Can I visit?")') : 'Ask about this property')
      : (t ? t('messagePlaceholderOthers', 'Ask about this item (e.g., "Is it still available? What condition is it in?")') : 'Ask about this item');

  return (
    <div className="dash-message-modal-overlay" onClick={onClose}>
      <div 
        className="dash-message-modal-content" 
        onClick={handleModalContentClick}
      >
        <div className="dash-message-modal-header">
          <h2>{t ? t('sendMessage', 'Send Message') : 'Send Message'}</h2>
          <button 
            type="button"
            className="dash-message-modal-close-btn" 
            onClick={onClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <div className="dash-message-modal-car-info">
          <div className="dash-message-modal-car-image">
            {listing.photos && listing.photos[0] ? (
              <img 
                src={getImageUrl ? getImageUrl(listing.photos[0]) : listing.photos[0]} 
                alt={getListingTitle ? getListingTitle(listing) : 'Listing'}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentNode.innerHTML = `<div class="dash-message-car-placeholder">${isCar ? '🚗' : isHouse ? '🏠' : '📦'}</div>`;
                }}
                loading="lazy"
              />
            ) : (
              <div className="dash-message-car-placeholder">{isCar ? '🚗' : isHouse ? '🏠' : '📦'}</div>
            )}
          </div>
          <div className="dash-message-modal-car-text">
            <div className="dash-message-modal-car-title">
              {getListingTitle ? getListingTitle(listing) : 'Listing'}
            </div>
            <div className="dash-message-modal-car-price">
              {formatPrice ? formatPrice(listing.price) : listing.price}
            </div>
            <div className="dash-message-modal-car-seller">
              {t ? t('seller', 'Seller') : 'Seller'}: <strong>{listing.user_name || listing.username || 'Seller'}</strong>
            </div>
          </div>
        </div>

        <div className="dash-message-modal-body">
          {messageSuccess ? (
            <div className="dash-message-success">
              <div className="dash-success-icon">✓</div>
              <h3>{t ? t('conversationStarted', 'Conversation Started!') : 'Conversation Started!'}</h3>
              <p>{t ? t('messageSent', 'Your message has been sent successfully.') : 'Your message has been sent successfully.'}</p>
              <p className="dash-hint">{t ? t('continueInMessages', 'Continue the conversation in your messages.') : 'Continue the conversation in your messages.'}</p>
              <div className="dash-success-actions">
                <button 
                  type="button"
                  className="dash-success-btn dash-view-conversation-btn"
                  onClick={handleNavigateToMessages}
                >
                  {t ? t('viewConversation', 'View Conversation') : 'View Conversation'}
                </button>
                <button 
                  type="button"
                  className="dash-success-btn dash-close-btn"
                  onClick={onClose}
                >
                  {t ? t('close', 'Close') : 'Close'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="dash-message-input-container">
                <label htmlFor="dashMessageTextarea">{t ? t('typeYourMessage', 'Type your message:') : 'Type your message:'}</label>
                <textarea
                  ref={messageTextareaRef}
                  id="dashMessageTextarea"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyPress={handleMessageKeyPress}
                  placeholder={placeholderText}
                  rows="3"
                  className="dash-message-textarea"
                  disabled={sending}
                />
                {messageError && (
                  <div className="dash-message-error">{messageError}</div>
                )}
              </div>

              <div className="dash-message-modal-actions">
                <button
                  type="button"
                  onClick={onClose}
                  className="dash-message-cancel-btn"
                  disabled={sending}
                >
                  {t ? t('cancel', 'Cancel') : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={onSend}
                  disabled={!messageText.trim() || sending}
                  className="dash-message-send-btn"
                >
                  {sending ? (t ? t('sending', 'Sending...') : 'Sending...') : (t ? t('send', 'Send') : 'Send')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
});

// ==================== MAIN DASHBOARD COMPONENT ====================
const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  // ==================== OFFLINE/ONLINE STATE ====================
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  
  // ==================== LANGUAGE SELECTION STATE ====================
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  
  // ==================== PWA STATE ====================
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  
  // ==================== MAIN STATE ====================
  const listingsDataRef = useRef({
    allListings: [],
    filteredListings: [],
    searchTerm: '',
    filters: { filterType: 'all' }
  });
  
  const [loading, setLoading] = useState(true);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [activeTab, setActiveTab] = useState('browse');
  const [imageErrors, setImageErrors] = useState({});
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [unreadSupportCount, setUnreadSupportCount] = useState(0);
  const [isLoadingUnreadCount, setIsLoadingUnreadCount] = useState(false);
  const [filterTrigger, setFilterTrigger] = useState(0);
  
  // Message modal state
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageSuccess, setMessageSuccess] = useState(false);
  const [messageError, setMessageError] = useState(null);
  
  // Translation state
  const [translations, setTranslations] = useState({});
  const [loadingTranslations, setLoadingTranslations] = useState(false);
  const [translationError, setTranslationError] = useState(false);

  const searchInputRef = useRef(null);

  // ==================== ONLINE/OFFLINE DETECTION ====================
  useEffect(() => {
    const handleOnline = () => {
      console.log('📡 Connection restored - refetching data...');
      setIsOnline(true);
      setIsOfflineMode(false);
      if (!showLanguageSelector) {
        fetchListings();
        if (user?.id) {
          fetchAllUnreadCounts();
        }
      }
    };

    const handleOffline = () => {
      console.log('📡 Connection lost - entering offline mode');
      setIsOnline(false);
      setIsOfflineMode(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showLanguageSelector, user?.id]);

  // ==================== AUTO-RETRY ON FAILURE ====================
  useEffect(() => {
    if (!isOnline) return;
    
    const hasNoListings = !listingsDataRef.current.allListings || 
                         listingsDataRef.current.allListings.length === 0;
    
    if (hasNoListings && !loading && initialLoadDone && isOnline) {
      console.log('🔄 Auto-retry: No listings found, retrying fetch...');
      const timer = setTimeout(() => {
        fetchListings();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, loading, initialLoadDone, listingsDataRef.current.allListings?.length]);

  // ==================== LANGUAGE SELECTION LOGIC ====================
  useEffect(() => {
    const languageAlreadySelected = localStorage.getItem('languageSelected');
    const savedLanguage = localStorage.getItem('preferredLanguage');
    
    if (!languageAlreadySelected && !savedLanguage) {
      setShowLanguageSelector(true);
    } else {
      const lang = savedLanguage || 'en';
      loadTranslations(lang);
    }
  }, []);

  const handleLanguageSelect = useCallback((lang) => {
    localStorage.setItem('preferredLanguage', lang);
    localStorage.setItem('languageSelected', 'true');
    setShowLanguageSelector(false);
    loadTranslations(lang);
  }, []);

  // ==================== PWA INSTALL LOGIC ====================
  useEffect(() => {
    const checkInstalled = () => {
      try {
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
        const isStandaloneIOS = window.navigator.standalone === true;
        const localStorageInstalled = localStorage.getItem('pwaInstalled') === 'true';
        return isStandalone || isStandaloneIOS || localStorageInstalled;
      } catch (e) {
        return false;
      }
    };

    const handleBeforeInstallPrompt = (e) => {
      try {
        e.preventDefault();
        setDeferredPrompt(e);
        console.log('Install prompt captured');
      } catch (error) {
        console.error('Error handling beforeinstallprompt:', error);
      }
    };

    const handleAppInstalled = () => {
      try {
        setIsInstalled(true);
        setDeferredPrompt(null);
        localStorage.setItem('pwaInstalled', 'true');
        console.log('App installed successfully');
        
        const language = localStorage.getItem('preferredLanguage') || 'en';
        if (language === 'am') {
          alert('መተግበሪያው በተሳካ ሁኔታ ተጭኗል!');
        } else {
          alert('App installed successfully!');
        }
      } catch (error) {
        console.error('Error handling appinstalled:', error);
      }
    };

    try {
      setIsInstalled(checkInstalled());
      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.addEventListener('appinstalled', handleAppInstalled);
    } catch (error) {
      console.error('Error setting up PWA event listeners:', error);
    }

    return () => {
      try {
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.removeEventListener('appinstalled', handleAppInstalled);
      } catch (error) {
        console.error('Error removing PWA event listeners:', error);
      }
    };
  }, []);

  // ==================== PWA ALERT FUNCTION ====================
  const showPWAAlert = useCallback((showDirectInstall = false) => {
    try {
      const { 
        isIOS, isSafari, isChrome, isFirefox, isEdge, 
        isSamsungInternet, isTelegram, isFacebook 
      } = BROWSER_DETECTION;
      
      let guideKey = 'chrome_android';
      if (isTelegram()) guideKey = 'telegram';
      else if (isFacebook()) guideKey = 'facebook';
      else if (isIOS() || isSafari()) guideKey = 'safari_ios';
      else if (isChrome()) guideKey = 'chrome_android';
      else if (isSamsungInternet()) guideKey = 'samsung_internet';
      else if (isFirefox()) guideKey = 'firefox';
      else if (isEdge()) guideKey = 'edge';
      
      const guide = PWA_GUIDES[guideKey];
      const language = localStorage.getItem('preferredLanguage') || 'en';
      const title = language === 'am' ? guide?.title_am : guide?.title_en;
      const steps = language === 'am' ? guide?.steps_am : guide?.steps_en;
      
      let message = '';
      
      if (showDirectInstall && deferredPrompt && typeof deferredPrompt.prompt === 'function') {
        message = language === 'am' 
          ? 'መተግበሪያውን ወደ መነሻ ገጽዎ ለመጫን እሺን ይጫኑ።'
          : 'Tap OK to install the app to your home screen.';
        
        const shouldInstall = window.confirm(`${title}\n\n${message}`);
        if (shouldInstall) {
          handleInstallApp();
        }
      } else {
        message = language === 'am'
          ? 'መተግበሪያውን ለመጫን እነዚህን ደረጃዎች ይከተሉ፡\n\n'
          : 'Follow these steps to install the app:\n\n';
        
        steps?.forEach((step, index) => {
          message += `${index + 1}. ${step}\n`;
        });
        
        if (BROWSER_DETECTION.isInAppBrowser() && !BROWSER_DETECTION.isTelegram() && !BROWSER_DETECTION.isFacebook()) {
          message += language === 'am'
            ? '\nማስታወሻ፡ እርስዎ በውስጥ አሳሽ ውስጥ ነዎት። ለተሻለ ተሞክሮ ይህን ገጽ በዋናው አሳሽዎ ይክፈቱ (Chrome፣ Safari፣ ወዘተ)።'
            : '\nNote: You\'re in an in-app browser. For best experience, open this page in your device\'s main browser (Chrome, Safari, etc.).';
        }
        
        if (BROWSER_DETECTION.isInAppBrowser() && (BROWSER_DETECTION.isTelegram() || BROWSER_DETECTION.isFacebook())) {
          message += language === 'am'
            ? '\nከላይ ያለውን "Open in browser" ይንኩ ከዚያም የመጫኛ ደረጃዎቹን ይከተሉ።'
            : '\nTap "Open in browser" above, then follow the installation steps.';
        }
        
        alert(`${title}\n\n${message}`);
      }
    } catch (error) {
      console.error('Error showing PWA alert:', error);
      alert('Failed to show installation instructions. Please try again.');
    }
  }, [deferredPrompt]);

  const handleInstallApp = useCallback(async () => {
    try {
      if (deferredPrompt && typeof deferredPrompt.prompt === 'function') {
        console.log('Showing install prompt');
        await deferredPrompt.prompt();
        const choiceResult = await deferredPrompt.userChoice;
        
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the install prompt');
          localStorage.setItem('pwaInstalled', 'true');
          setIsInstalled(true);
        } else {
          console.log('User dismissed the install prompt');
        }
        setDeferredPrompt(null);
      } else {
        console.log('No valid install prompt available, showing manual guide');
        showPWAAlert(false);
      }
    } catch (error) {
      console.error('Installation error:', error);
      showPWAAlert(false);
    }
  }, [deferredPrompt, showPWAAlert]);

  const handleInstallClick = useCallback(() => {
    try {
      if (deferredPrompt && typeof deferredPrompt.prompt === 'function') {
        showPWAAlert(true);
      } else {
        showPWAAlert(false);
      }
    } catch (error) {
      console.error('Error in handleInstallClick:', error);
      showPWAAlert(false);
    }
  }, [deferredPrompt, showPWAAlert]);

  // ==================== TRANSLATIONS ====================
  const loadTranslations = useCallback(async (lang) => {
    try {
      setLoadingTranslations(true);
      setTranslationError(false);
      
      const fallbackTranslations = {
        appName: 'Berariw',
        browse: 'Browse',
        post: 'Post',
        shop: 'Shop',
        messages: 'Messages',
        account: 'Account',
        support: 'Support',
        all: 'All',
        houses: 'Houses',
        cars: 'Cars',
        others: 'Others',
        wanted: 'Wanted',
        agentSale: 'Agent Sale',
        commission: 'Commission',
        searchPlaceholder: 'Search listings...',
        loadingListings: 'Loading listings...',
        noListingsFound: 'No listings found',
        tryAdjusting: 'Try adjusting your search or filters',
        resetFilters: 'Reset Filters',
        forSale: 'For Sale',
        forRent: 'For Rent',
        noImage: 'No Image',
        priceN_A: 'Price N/A',
        recently: 'Recently',
        house: 'House',
        bedrooms: 'bedrooms',
        n_a: 'N/A',
        mi: 'mi',
        sq: 'sq',
        installApp: 'Install App',
        howToInstall: 'How to Install',
        ready: 'Ready',
        close: 'Close',
        sendMessage: 'Send Message',
        seller: 'Seller',
        login: 'Login',
        signUp: 'Sign Up',
        connectionRestored: 'Connection restored!',
        offlineMode: 'You are offline. Showing cached data.',
        retry: 'Retry'
      };
      
      try {
        const response = await fetch(`https://berariw.negattech.com/language/lang-${lang}.php`);
        
        if (!response.ok) {
          throw new Error(`Failed to load ${lang} translations`);
        }
        
        const text = await response.text();
        
        if (!text || text.trim() === '') {
          console.warn(`Empty response for ${lang} translations`);
          setTranslations(fallbackTranslations);
        } else {
          try {
            const data = JSON.parse(text);
            setTranslations(data);
          } catch (parseError) {
            console.warn(`Failed to parse ${lang} translations as JSON, using fallback`);
            setTranslations(fallbackTranslations);
          }
        }
      } catch (fetchError) {
        console.error('Error fetching translations:', fetchError);
        setTranslations(fallbackTranslations);
      }
      
      localStorage.setItem('preferredLanguage', lang);
      
    } catch (error) {
      console.error('Error in loadTranslations:', error);
      setTranslations({});
      setTranslationError(true);
    } finally {
      setLoadingTranslations(false);
    }
  }, []);

  const t = useCallback((key, defaultValue = '') => {
    try {
      if (loadingTranslations) {
        return defaultValue || key;
      }
      return translations[key] || defaultValue || key;
    } catch (error) {
      return defaultValue || key;
    }
  }, [translations, loadingTranslations]);

  // ==================== HELPER FUNCTIONS ====================
  const normalizeAdType = useCallback((dbType) => {
    try {
      if (!dbType || dbType === null || dbType === undefined) {
        return 'sale';
      }
      
      const typeString = String(dbType).toLowerCase().trim();
      
      if (typeString === 'wanted' || typeString === 'want') {
        return 'wanted';
      }
      
      if (typeString === 'agent-sale' || typeString === 'agent_sale' || typeString === 'agent sale') {
        return 'agent-sale';
      }
      
      if (typeString === 'rent' || typeString === 'for_rent' || typeString === 'for rent') {
        return 'rent';
      }
      
      if (typeString === 'sale' || typeString === 'for_sale' || typeString === 'for sale') {
        return 'sale';
      }
      
      if (typeString.includes('want') || typeString.includes('ፈለገ')) {
        return 'wanted';
      }
      
      if (typeString.includes('agent') || typeString.includes('ወኪል')) {
        return 'agent-sale';
      }
      
      if (typeString.includes('rent') || typeString.includes('ኪራይ')) {
        return 'rent';
      }
      
      if (typeString.includes('sale') || typeString.includes('ሽያጭ')) {
        return 'sale';
      }
      
      return 'sale';
    } catch (error) {
      return 'sale';
    }
  }, []);

  const formatAdType = useCallback((type) => {
    try {
      if (!type) {
        return t('forSale', 'For Sale');
      }
      
      const normalized = normalizeAdType(type);
      
      switch(normalized) {
        case 'rent':
          return t('forRent', 'For Rent');
        case 'sale':
          return t('forSale', 'For Sale');
        case 'wanted':
          return t('wanted', 'Wanted');
        case 'agent-sale':
          return t('agentSale', 'Agent Sale');
        default:
          return t('forSale', 'For Sale');
      }
    } catch (error) {
      return 'For Sale';
    }
  }, [t, normalizeAdType]);

  const getAdTypeClass = useCallback((type) => {
    try {
      if (!type) return 'dash-sale';
      const normalized = normalizeAdType(type);
      
      switch(normalized) {
        case 'rent':
          return 'dash-rent';
        case 'sale':
          return 'dash-sale';
        case 'wanted':
          return 'dash-wanted';
        case 'agent-sale':
          return 'dash-agent-sale';
        default:
          return 'dash-sale';
      }
    } catch (error) {
      return 'dash-sale';
    }
  }, [normalizeAdType]);

  const getFilterLabel = useCallback((filterType) => {
    try {
      switch(filterType) {
        case 'house':
          return t('houses', 'Houses');
        case 'car':
          return t('cars', 'Cars');
        case 'others':
          return t('others', 'Others');
        case 'wanted':
          return t('wanted', 'Wanted');
        case 'agent-sale':
          return t('Earn', 'Earn');
        case 'all':
        default:
          return t('all', 'All');
      }
    } catch (error) {
      return filterType || 'All';
    }
  }, [t]);

  const getFilterIcon = useCallback((filterType) => {
    switch(filterType) {
      case 'house':
        return '🏠';
      case 'car':
        return '🚗';
      case 'others':
        return '📦';
      case 'wanted':
        return '🔍';
      case 'agent-sale':
        return '🏢';
      case 'all':
      default:
        return '📋';
    }
  }, []);

  const formatTimeAgo = useCallback((dateString) => {
    try {
      if (!dateString) return t('recently', 'Recently');
      
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return t('recently', 'Recently');
      }
      
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);
      
      const language = localStorage.getItem('preferredLanguage') || 'en';
      
      if (language === 'am') {
        if (diffMins < 60) return `ከ${diffMins} ደቂቃ በፊት`;
        if (diffHours < 24) return `ከ${diffHours} ሰዓት በፊት`;
        if (diffDays < 7) return `ከ${diffDays} ቀን በፊት`;
        return date.toLocaleDateString('am-ET', { month: 'short', day: 'numeric' });
      } else {
        if (diffMins < 60) return `${diffMins} minutes ago`;
        if (diffHours < 24) return `${diffHours} hours ago`;
        if (diffDays < 7) return `${diffDays} days ago`;
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
    } catch (error) {
      console.error('Error formatting date:', error);
      return t('recently', 'Recently');
    }
  }, [t]);

  // ==================== Format price ====================
  const formatPrice = useCallback((price) => {
    try {
      if (!price || price === '' || price === '0') {
        return t('priceN_A', 'Price N/A');
      }
      
      const currentLanguage = localStorage.getItem('preferredLanguage') || 'en';
      
      if (typeof price === 'number') {
        return `${price.toLocaleString(currentLanguage === 'am' ? 'am-ET' : 'en-US')} ${t('birr', 'Birr')}`;
      }
      
      if (typeof price === 'string') {
        const cleanPrice = price.replace(/,/g, '');
        
        if (/^\d+(\.\d+)?$/.test(cleanPrice)) {
          const numericPrice = parseFloat(cleanPrice);
          return `${numericPrice.toLocaleString(currentLanguage === 'am' ? 'am-ET' : 'en-US')} ${t('birr', 'Birr')}`;
        }
        
        return price;
      }
      
      return t('priceN_A', 'Price N/A');
    } catch (error) {
      console.error('Error formatting price:', error);
      return price || t('priceN_A', 'Price N/A');
    }
  }, [t]);

  // ==================== Format commission display ====================
  const formatCommission = useCallback((listing) => {
    try {
      if (!listing || normalizeAdType(listing.ad_type) !== 'agent-sale') return null;
      
      const commissionType = listing.commission_type;
      const commissionPercentage = listing.commission_percentage;
      const commissionFixed = listing.commission_fixed;
      
      if (commissionType === 'percentage' && commissionPercentage) {
        return `${commissionPercentage}% ${t('commission', 'Commission')}`;
      } else if (commissionType === 'fixed' && commissionFixed) {
        return formatPrice(commissionFixed) + ` ${t('commission', 'Commission')}`;
      } else if (commissionType === 'negotiable') {
        return t('commissionNegotiable', 'Commission Negotiable');
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }, [t, normalizeAdType, formatPrice]);

  // ==================== Get agency name if available ====================
  const getAgencyName = useCallback((listing) => {
    try {
      if (!listing || normalizeAdType(listing.ad_type) !== 'agent-sale') return null;
      return listing.agency_name || null;
    } catch (error) {
      return null;
    }
  }, [normalizeAdType]);

  // ==================== Get listing title ====================
  const getListingTitle = useCallback((listing) => {
    try {
      if (!listing) return '';
      
      if (listing.category === 'houses') {
        const houseType = listing.house_type || listing.property_type || t('house', 'House');
        const translatedHouseType = t(houseType, houseType);
        const bedrooms = listing.bedrooms ? `(${listing.bedrooms} ${t('bedrooms', 'bedrooms')})` : '';
        return `${translatedHouseType} ${bedrooms}`.trim();
      } else if (listing.category === 'cars') {
        return `${listing.make || ''} ${listing.model || ''} ${listing.year ? `(${listing.year})` : ''}`.trim();
      } else if (listing.category === 'others') {
        return listing.title || listing.sub_category || t('item', 'Item');
      }
      
      return 'Listing';
    } catch (error) {
      return 'Listing';
    }
  }, [t]);

  // ==================== API FUNCTIONS ====================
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
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const responseText = await response.text();
      
      if (!responseText || responseText.trim() === '') {
        return { success: false, message: 'Empty response' };
      }
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (jsonError) {
        console.error('Failed to parse JSON:', responseText.substring(0, 500));
        return { success: false, message: 'Invalid JSON response' };
      }
      
      return data;
    } catch (error) {
      console.error(`API Error (${endpoint}):`, error);
      throw error;
    }
  }, []);

  const incrementViewCount = useCallback(async (listingId, category) => {
    try {
      await apiRequest('listings.php', {
        method: 'POST',
        body: JSON.stringify({
          action: 'update_views',
          id: listingId,
          category: category
        })
      });
    } catch (error) {
      console.error('Error incrementing view count:', error);
    }
  }, [apiRequest]);

  // ==================== FILTER FUNCTIONS ====================
  const filterListings = useCallback(() => {
    try {
      const { allListings, searchTerm, filters } = listingsDataRef.current;
      
      if (!allListings || !Array.isArray(allListings)) {
        listingsDataRef.current.filteredListings = [];
        setFilterTrigger(prev => prev + 1);
        return;
      }
      
      let results = allListings.filter(listing => {
        const filterType = filters.filterType;
        const normalizedAdType = normalizeAdType(listing?.ad_type);
        const isWanted = normalizedAdType === 'wanted';
        const isAgentSale = normalizedAdType === 'agent-sale';
        const category = listing?.category || 'cars';
        
        if (filterType === 'all') {
          return true;
        } 
        else if (filterType === 'wanted') {
          return isWanted;
        }
        else if (filterType === 'agent-sale') {
          return isAgentSale;
        }
        else if (filterType === 'car') {
          return category === 'cars' && !isWanted;
        }
        else if (filterType === 'house') {
          return category === 'houses' && !isWanted;
        }
        else if (filterType === 'others') {
          return category === 'others' && !isWanted;
        }
        
        return true;
      });
      
      if (searchTerm && searchTerm.trim() !== '') {
        const searchLower = searchTerm.toLowerCase().trim();
        results = results.filter(listing => {
          const category = listing?.category || 'cars';
          
          if (category === 'cars') {
            return (
              (listing?.make?.toLowerCase().includes(searchLower)) ||
              (listing?.model?.toLowerCase().includes(searchLower)) ||
              (listing?.location?.toLowerCase().includes(searchLower)) ||
              (listing?.description?.toLowerCase().includes(searchLower))
            );
          } else if (category === 'houses') {
            return (
              (listing?.house_type?.toLowerCase().includes(searchLower)) ||
              (listing?.property_type?.toLowerCase().includes(searchLower)) ||
              (listing?.location?.toLowerCase().includes(searchLower)) ||
              (listing?.description?.toLowerCase().includes(searchLower)) ||
              (listing?.address?.toLowerCase().includes(searchLower))
            );
          } else if (category === 'others') {
            return (
              (listing?.title?.toLowerCase().includes(searchLower)) ||
              (listing?.sub_category?.toLowerCase().includes(searchLower)) ||
              (listing?.main_category?.toLowerCase().includes(searchLower)) ||
              (listing?.location?.toLowerCase().includes(searchLower)) ||
              (listing?.description?.toLowerCase().includes(searchLower))
            );
          }
          
          return listing?.location?.toLowerCase().includes(searchLower);
        });
      }
      
      listingsDataRef.current.filteredListings = results;
      setFilterTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error filtering listings:', error);
    }
  }, [normalizeAdType]);

  const fetchAllUnreadCounts = useCallback(async () => {
    if (!user || !user.id) {
      setUnreadMessagesCount(0);
      setUnreadNotificationsCount(0);
      setUnreadSupportCount(0);
      return;
    }
    
    try {
      setIsLoadingUnreadCount(true);
      
      const [messagesData, notificationsData, supportData] = await Promise.allSettled([
        apiRequest(`messages_api.php?action=get_unread_count&user_id=${user.id}`),
        apiRequest(`notifications_api.php?action=get_unread_count&user_id=${user.id}`),
        apiRequest(`support_chat_api.php?action=get_unread_count&user_id=${user.id}`)
      ]);

      setUnreadMessagesCount(
        messagesData.status === 'fulfilled' && messagesData.value?.success 
          ? (messagesData.value?.unread_count || 0) 
          : 0
      );

      setUnreadNotificationsCount(
        notificationsData.status === 'fulfilled' && notificationsData.value?.success 
          ? (notificationsData.value?.unread_count || 0) 
          : 0
      );

      setUnreadSupportCount(
        supportData.status === 'fulfilled' && supportData.value?.success 
          ? (supportData.value?.unread_count || 0) 
          : 0
      );

    } catch (error) {
      console.error('Error fetching all unread counts:', error);
      setUnreadMessagesCount(0);
      setUnreadNotificationsCount(0);
      setUnreadSupportCount(0);
    } finally {
      setIsLoadingUnreadCount(false);
    }
  }, [user, apiRequest]);

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiRequest('listings.php');
      
      if (data && data.success) {
        listingsDataRef.current.allListings = data.listings || [];
        filterListings();
        setImageErrors({});
        setInitialLoadDone(true);
      } else {
        console.warn('Failed to fetch listings:', data?.message);
        listingsDataRef.current.allListings = [];
        listingsDataRef.current.filteredListings = [];
        setInitialLoadDone(true);
        
        try {
          const [carsData, housesData, othersData] = await Promise.allSettled([
            apiRequest('cars.php'),
            apiRequest('houses.php'),
            apiRequest('others.php')
          ]);
          
          const allListings = [];
          
          if (carsData.status === 'fulfilled' && carsData.value?.success) {
            const carsWithCategory = (carsData.value.cars || []).map(car => ({
              ...car,
              category: 'cars',
              photos: car.photos || []
            }));
            allListings.push(...carsWithCategory);
          }
          
          if (housesData.status === 'fulfilled' && housesData.value?.success) {
            const housesWithCategory = (housesData.value.houses || []).map(house => ({
              ...house,
              category: 'houses',
              photos: house.photos || []
            }));
            allListings.push(...housesWithCategory);
          }
          
          if (othersData.status === 'fulfilled' && othersData.value?.success) {
            const othersWithCategory = (othersData.value.others || []).map(item => ({
              ...item,
              category: 'others',
              photos: item.photos || []
            }));
            allListings.push(...othersWithCategory);
          }
          
          if (allListings.length > 0) {
            listingsDataRef.current.allListings = allListings;
            filterListings();
          }
        } catch (fallbackError) {
          console.error('Fallback error:', fallbackError);
        }
      }
    } catch (error) {
      console.error('Error fetching listings:', error);
      listingsDataRef.current.allListings = [];
      listingsDataRef.current.filteredListings = [];
      setInitialLoadDone(true);
    } finally {
      setLoading(false);
    }
  }, [apiRequest, filterListings]);

  // Manual retry function
  const handleRetry = useCallback(() => {
    if (isOnline) {
      console.log('🔄 Manual retry triggered');
      setRetryCount(prev => prev + 1);
      fetchListings();
      if (user?.id) {
        fetchAllUnreadCounts();
      }
    }
  }, [isOnline, fetchListings, fetchAllUnreadCounts, user?.id]);

  // ==================== IMAGE FUNCTIONS ====================
  const getImageUrl = useCallback((photoUrl) => {
    try {
      if (!photoUrl) return null;
      if (photoUrl.startsWith('http')) return photoUrl;
      const cleanUrl = photoUrl.startsWith('/') ? photoUrl.substring(1) : photoUrl;
      if (cleanUrl.includes('uploads/')) {
        return `https://berariw.negattech.com/${cleanUrl}`;
      }
      return `https://berariw.negattech.com/uploads/${cleanUrl}`;
    } catch (error) {
      return null;
    }
  }, []);

  const handleImageError = useCallback((listingId, photoIndex) => {
    setImageErrors(prev => ({
      ...prev,
      [`${listingId}_${photoIndex}`]: true
    }));
  }, []);

  // ==================== EVENT HANDLERS ====================
  const handleViewListingDetails = useCallback((listing, e) => {
    try {
      if (listing && listing.id) {
        incrementViewCount(listing.id, listing.category || 'cars');
        navigate(`/listing/${listing.id}`, { 
          state: { 
            listing,
            category: listing.category || 'cars'
          } 
        });
      }
    } catch (error) {
      console.error('Error viewing listing details:', error);
    }
  }, [incrementViewCount, navigate]);

  const handleSearch = useCallback((e) => {
    try {
      listingsDataRef.current.searchTerm = e?.target?.value || '';
      filterListings();
    } catch (error) {
      console.error('Error handling search:', error);
    }
  }, [filterListings]);

  const handleFilter = useCallback((filterType) => {
    try {
      listingsDataRef.current.filters.filterType = filterType;
      filterListings();
    } catch (error) {
      console.error('Error handling filter:', error);
    }
  }, [filterListings]);

  // ==================== NAVIGATION HANDLERS ====================
  const handleNavClick = useCallback((tabId, e) => {
    try {
      if (e) e.preventDefault();
      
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
    } catch (error) {
      console.error('Error handling navigation:', error);
    }
  }, [navigate, user]);

  // ==================== HEADER NAVIGATION HANDLER (Support only) ====================
  const handleSupportClick = useCallback(() => {
    navigate('/support');
  }, [navigate]);

  // ==================== EFFECTS ====================
  useEffect(() => {
    if (!showLanguageSelector) {
      fetchListings();
    }
  }, [fetchListings, showLanguageSelector, retryCount]);

  useEffect(() => {
    if (user && user.id && !showLanguageSelector) {
      fetchAllUnreadCounts();
      const pollInterval = setInterval(fetchAllUnreadCounts, 30000);
      return () => clearInterval(pollInterval);
    } else {
      setUnreadMessagesCount(0);
      setUnreadNotificationsCount(0);
      setUnreadSupportCount(0);
    }
  }, [user, fetchAllUnreadCounts, showLanguageSelector, retryCount]);

  // ==================== MEMOIZED VALUES ====================
  const totalMessagesCount = useMemo(() => {
    const messages = Number(unreadMessagesCount) || 0;
    const notifications = Number(unreadNotificationsCount) || 0;
    return messages + notifications;
  }, [unreadMessagesCount, unreadNotificationsCount]);

  // Footer nav items - SHOP added, SUPPORT removed
  const navItems = useMemo(() => [
    { id: 'browse', label: t('browse', 'Browse'), icon: '🔍' },
    { id: 'post', label: t('post', 'Post'), icon: '➕' },
    { id: 'shop', label: t('shop', 'Shop'), icon: '🛒' },
    { 
      id: 'messages', 
      label: t('messages', 'Messages'), 
      icon: '💬', 
      showCount: true, 
      count: totalMessagesCount
    },
    { id: 'account', label: t('account', 'Account'), icon: '👤' }
  ], [totalMessagesCount, t]);

  const currentSearchTerm = listingsDataRef.current?.searchTerm || '';

  // ==================== RENDER ====================
  if (showLanguageSelector) {
    return (
      <LanguageSelectorModal
        show={showLanguageSelector}
        onLanguageSelect={handleLanguageSelect}
      />
    );
  }

  return (
    <div className="dash-dashboard-container">
      {/* Offline/Online Banner */}
      <OfflineBanner isOnline={isOnline} isOfflineMode={isOfflineMode} t={t} />

      <DashHeader
        searchTerm={currentSearchTerm}
        onSearch={handleSearch}
        user={user}
        t={t}
        searchInputRef={searchInputRef}
        onSupportClick={handleSupportClick}
        supportUnreadCount={unreadSupportCount}
      />

      {activeTab === 'browse' && (
        <div className="dash-fixed-filters">
          <div className="dash-main-filters">
            <button 
              type="button"
              className={`dash-main-filter-btn ${listingsDataRef.current?.filters?.filterType === 'all' ? 'dash-active' : ''}`}
              onClick={() => handleFilter('all')}
            >
              <span className="dash-filter-icon">{getFilterIcon('all')}</span>
              <span className="dash-filter-label">{getFilterLabel('all')}</span>
            </button>
            <button 
              type="button"
              className={`dash-main-filter-btn ${listingsDataRef.current?.filters?.filterType === 'house' ? 'dash-active' : ''}`}
              onClick={() => handleFilter('house')}
            >
              <span className="dash-filter-icon">{getFilterIcon('house')}</span>
              <span className="dash-filter-label">{getFilterLabel('house')}</span>
            </button>
            <button 
              type="button"
              className={`dash-main-filter-btn ${listingsDataRef.current?.filters?.filterType === 'car' ? 'dash-active' : ''}`}
              onClick={() => handleFilter('car')}
            >
              <span className="dash-filter-icon">{getFilterIcon('car')}</span>
              <span className="dash-filter-label">{getFilterLabel('car')}</span>
            </button>
            <button 
              type="button"
              className={`dash-main-filter-btn ${listingsDataRef.current?.filters?.filterType === 'others' ? 'dash-active' : ''}`}
              onClick={() => handleFilter('others')}
            >
              <span className="dash-filter-icon">{getFilterIcon('others')}</span>
              <span className="dash-filter-label">{getFilterLabel('others')}</span>
            </button>
            <button 
              type="button"
              className={`dash-main-filter-btn ${listingsDataRef.current?.filters?.filterType === 'wanted' ? 'dash-active' : ''}`}
              onClick={() => handleFilter('wanted')}
            >
              <span className="dash-filter-icon">{getFilterIcon('wanted')}</span>
              <span className="dash-filter-label">{getFilterLabel('wanted')}</span>
            </button>
            <button 
              type="button"
              className={`dash-main-filter-btn ${listingsDataRef.current?.filters?.filterType === 'agent-sale' ? 'dash-active' : ''}`}
              onClick={() => handleFilter('agent-sale')}
            >
              <span className="dash-filter-icon">{getFilterIcon('agent-sale')}</span>
              <span className="dash-filter-label">{getFilterLabel('agent-sale')}</span>
            </button>
          </div>
        </div>
      )}

      <main className="dash-dashboard-main">
        {activeTab === 'browse' ? (
          <div className="dash-content-wrapper">
            {!isOnline && (
              <div className="dash-offline-retry">
                <p>{t('offlineMode', 'You are offline. Showing cached data.')}</p>
                <button 
                  type="button"
                  className="dash-retry-btn"
                  onClick={handleRetry}
                >
                  🔄 {t('retry', 'Retry')}
                </button>
              </div>
            )}
            
            {isOnline && !loading && listingsDataRef.current.allListings?.length === 0 && (
              <div className="dash-no-data">
                <p>{t('noListingsFound', 'No listings found')}</p>
                <button 
                  type="button"
                  className="dash-retry-btn"
                  onClick={handleRetry}
                >
                  🔄 {t('retry', 'Retry')}
                </button>
              </div>
            )}
            
            <DashBrowseListings
              listingsRef={listingsDataRef}
              loading={loading}
              imageErrors={imageErrors}
              handleViewListingDetails={handleViewListingDetails}
              formatAdType={formatAdType}
              getAdTypeClass={getAdTypeClass}
              formatPrice={formatPrice}
              formatCommission={formatCommission}
              getAgencyName={getAgencyName}
              getListingTitle={getListingTitle}
              getImageUrl={getImageUrl}
              handleImageError={handleImageError}
              t={t}
              filterTrigger={filterTrigger}
            />
          </div>
        ) : (
          <div className="dash-dashboard-content">
            <div className="dash-tab-redirect-message">
              <p>{t('pleaseUseNav', 'Please use the navigation tabs below')}</p>
              <button 
                type="button"
                className="dash-browse-btn"
                onClick={() => setActiveTab('browse')}
              >
                {t('browseListings', 'Browse Listings')}
              </button>
            </div>
          </div>
        )}
      </main>

      {!isInstalled && (
        <button
          type="button"
          className="dash-install-btn"
          onClick={handleInstallClick}
          aria-label="Install App"
        >
          <span className="dash-install-icon">📱</span>
          <span className="dash-install-text">
            {deferredPrompt && typeof deferredPrompt.prompt === 'function'
              ? t('installApp', 'Install App') 
              : t('howToInstall', 'How to Install')}
          </span>
          {deferredPrompt && typeof deferredPrompt.prompt === 'function' && (
            <span className="dash-install-badge">
              {t('ready', 'Ready')}
            </span>
          )}
        </button>
      )}

      <DashboardFooter
        navItems={navItems}
        activeTab={activeTab}
        onNavClick={handleNavClick}
      />

      <MessageModal
        show={showMessageModal}
        listing={selectedListing}
        messageText={messageText}
        setMessageText={setMessageText}
        sending={sendingMessage}
        messageSuccess={messageSuccess}
        messageError={messageError}
        onClose={() => {
          setShowMessageModal(false);
          setSelectedListing(null);
          setMessageText('');
          setMessageSuccess(false);
          setMessageError(null);
        }}
        onSend={() => {}}
        t={t}
        getImageUrl={getImageUrl}
        getListingTitle={getListingTitle}
        formatPrice={formatPrice}
        navigate={navigate}
      />
    </div>
  );
};

export default Dashboard;