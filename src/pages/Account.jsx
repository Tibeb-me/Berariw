import React, { useState, useEffect, useContext, useRef, useCallback, useMemo } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import './account.css';

// Import from split files - Now importing PAGE components instead of MODAL components
import { 
  ProfileAvatar, 
  EditCarPage,      // Changed from EditCarForm
  EditHousePage,    // Changed from EditHouseForm
  EditOthersPage,   // Changed from EditOthersForm
  EditProfileModal, // Keep this as modal (quick edit)
  DeleteModal       // Keep this as modal (confirmation)
} from './accountmodal.jsx';

import { 
  accountApiRequest, 
  apiRequest, 
  getImageUrl, 
  extractFilename, 
  shouldFilterImage, 
  isCar, 
  isHouse, 
  isOthers,
  formatPrice, 
  formatBalance, 
  getPropertyTypeLabel, 
  getAdTypeLabel, 
  loadTranslations, 
  fetchUserData as fetchUserDataAPI, 
  fetchAllUnreadCounts as fetchAllUnreadCountsAPI, 
  handleUpdateProfile as handleUpdateProfileAPI, 
  handleDeleteListing as handleDeleteListingAPI 
} from './accountapi.jsx';

import { 
  ImageWithFallback, 
  AccountHeader, 
  MyAdsSection, 
  DashboardFooter, 
  AccountLoading, 
  MessageAlert 
} from './renderaccount.jsx';

const Account = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [userProfile, setUserProfile] = useState(null);
  const [userListings, setUserListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('account');
  
  const [language, setLanguage] = useState('en');
  const [translations, setTranslations] = useState({});
  const [loadingTranslations, setLoadingTranslations] = useState(false);
  
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState({
    username: '',
    email: '',
    phone: '',
    location: '',
    bio: ''
  });
  const [profileImage, setProfileImage] = useState(null);
  const [uploadingProfile, setUploadingProfile] = useState(false);

  const profileFileInputRef = useRef(null);
  const [showActionsMenu, setShowActionsMenu] = useState(null);

  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadSupportCount, setUnreadSupportCount] = useState(0);
  const [isLoadingUnreadCount, setIsLoadingUnreadCount] = useState(false);

  // Translation function
  const t = useCallback((key, defaultValue = '') => {
    if (loadingTranslations) {
      return defaultValue || key;
    }
    
    if (translations[key]) {
      return translations[key];
    }
    
    return defaultValue || key;
  }, [translations, loadingTranslations]);

  const totalMessagesCount = useMemo(() => {
    return unreadMessagesCount;
  }, [unreadMessagesCount]);

  // Navigation handler for Dashboard footer
  const handleNavClick = useCallback((tabId, e) => {
    if (e) e.preventDefault();
    if (tabId === 'post') {
      navigate('/post');
    } else if (tabId === 'messages') {
      navigate('/messages');
    } else if (tabId === 'account') {
      setActiveTab('account');
      window.scrollTo(0, 0);
    } else if (tabId === 'support') {
      navigate('/support');
    } else if (tabId === 'browse') {
      navigate('/dashboard');
    } else if (tabId === 'logout') {
      handleLogout();
    }
  }, [navigate]);

  const navItems = useMemo(() => [
    { id: 'browse', label: t('browse'), icon: '🔍' },
    { id: 'post', label: t('post'), icon: '➕' },
    { 
      id: 'messages', 
      label: t('messages'), 
      icon: '💬', 
      showCount: true, 
      count: totalMessagesCount 
    },
    { 
      id: 'support', 
      label: t('support'), 
      icon: '🆘', 
      showCount: true, 
      count: unreadSupportCount 
    },
    { id: 'logout', label: t('logout'), icon: '🚪' }
  ], [totalMessagesCount, unreadSupportCount, t]);

  // Get user balance
  const getUserBalance = useCallback(() => {
    return userProfile?.balance || 0;
  }, [userProfile]);

  // Fetch user data
  const fetchUserData = useCallback(async () => {
    await fetchUserDataAPI(
      user, 
      navigate, 
      setLoading, 
      setMessage, 
      setUserProfile, 
      setEditProfileForm, 
      setUserListings, 
      accountApiRequest, 
      getImageUrl, 
      extractFilename, 
      shouldFilterImage, 
      isCar,
      isHouse,
      isOthers
    );
  }, [user, navigate]);

  // Fetch all unread counts
  const fetchAllUnreadCounts = useCallback(async () => {
    await fetchAllUnreadCountsAPI(
      user, 
      apiRequest, 
      setUnreadMessagesCount, 
      setUnreadSupportCount, 
      setIsLoadingUnreadCount
    );
  }, [user, apiRequest]);

  // Handle update profile
  const handleUpdateProfile = useCallback(async () => {
    await handleUpdateProfileAPI(
      user,
      editProfileForm,
      profileImage,
      setUploadingProfile,
      setMessage,
      setUserProfile,
      setShowEditProfileModal,
      setProfileImage,
      fetchUserData
    );
  }, [user, editProfileForm, profileImage, fetchUserData]);

  // Handle delete listing
  const handleDeleteListing = useCallback(async () => {
    await handleDeleteListingAPI(
      selectedListing,
      accountApiRequest,
      isCar,
      isHouse,
      isOthers,
      setUserListings,
      handleCloseDeleteModal,
      setMessage
    );
  }, [selectedListing]);

  // Handle language change
  const handleLanguageChange = useCallback((newLang) => {
    setLanguage(newLang);
    localStorage.setItem('preferredLanguage', newLang);
    loadTranslations(newLang, setTranslations, setLoadingTranslations);
  }, []);

  // Handle profile image upload
  const handleProfileImageUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'Image size should be less than 5MB' });
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage({
          file: file,
          preview: reader.result,
          isNew: true
        });
      };
      reader.readAsDataURL(file);
    }
  }, []);

  // Open Edit Page (Navigate to edit page) - FIXED: Include ALL fields
  const handleOpenEditPage = useCallback((listing) => {
    setShowActionsMenu(null);
    
    // Create a clean copy of listing with ALL serializable data
    const cleanListing = {
      // Common fields for all types
      id: listing.id,
      price: listing.price,
      location: listing.location,
      address: listing.address || '',
      description: listing.description || '',
      status: listing.status,
      ad_type: listing.ad_type,
      views: listing.views,
      created_at: listing.created_at,
      photos: listing.photos || [],
      seller_type: listing.seller_type || 'owner',
      
      // Car specific fields
      make: listing.make || '',
      model: listing.model || '',
      year: listing.year || '',
      mileage: listing.mileage || '',
      fuel_type: listing.fuel_type || 'petrol',
      transmission: listing.transmission || 'manual',
      
      // House specific fields
      house_type: listing.house_type || '',
      property_type: listing.property_type || '',
      bedrooms: listing.bedrooms || '',
      bathrooms: listing.bathrooms || '',
      area: listing.area || '',
      floor_number: listing.floor_number || '',
      total_floors: listing.total_floors || '',
      furnished: listing.furnished || false,
      
      // Others specific fields
      title: listing.title || '',
      main_category: listing.main_category || '',
      sub_category: listing.sub_category || '',
    };
    
    // Log for debugging
    console.log('Opening edit page for listing:', cleanListing);
    
    if (isCar(listing)) {
      navigate(`/edit-car/${listing.id}`, { 
        state: { 
          listing: cleanListing,
          userId: user?.id,
          language: language
        } 
      });
    } else if (isHouse(listing)) {
      navigate(`/edit-house/${listing.id}`, { 
        state: { 
          listing: cleanListing,
          userId: user?.id,
          language: language
        } 
      });
    } else if (isOthers(listing)) {
      navigate(`/edit-others/${listing.id}`, { 
        state: { 
          listing: cleanListing,
          userId: user?.id,
          language: language
        } 
      });
    }
  }, [navigate, user?.id, language, isCar, isHouse, isOthers]);

  // Open Delete Modal
  const handleOpenDeleteModal = useCallback((listing) => {
    setSelectedListing(listing);
    setShowActionsMenu(null);
    setShowDeleteModal(true);
  }, []);

  // Close Delete Modal
  const handleCloseDeleteModal = useCallback(() => {
    setShowDeleteModal(false);
    setSelectedListing(null);
  }, []);

  // Toggle actions menu
  const toggleActionsMenu = useCallback((listingId) => {
    setShowActionsMenu(prev => prev === listingId ? null : listingId);
  }, []);

  // Handle logout
  const handleLogout = useCallback(() => {
    logout();
    navigate('/login');
  }, [logout, navigate]);

  // Close actions menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.ad-actions-menu')) {
        setShowActionsMenu(null);
      }
      if (!event.target.closest('.profile-edit-modal') && 
          !event.target.closest('.account-header')) {
        setShowEditProfileModal(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch user data and unread counts
  useEffect(() => {
    if (user && user.id) {
      fetchUserData();
      fetchAllUnreadCounts();
      
      const interval = setInterval(() => {
        fetchAllUnreadCounts();
      }, 30000);
      
      return () => clearInterval(interval);
    } else {
      navigate('/login');
    }
  }, [user, fetchUserData, fetchAllUnreadCounts, navigate]);

  // Load language on component mount
  useEffect(() => {
    const savedLanguage = localStorage.getItem('preferredLanguage') || 'en';
    setLanguage(savedLanguage);
    loadTranslations(savedLanguage, setTranslations, setLoadingTranslations);
  }, []);

  if (loading) {
    return <AccountLoading t={t} />;
  }

  return (
    <div className="account-container">
      <div className="account-content-wrapper">
        <MessageAlert message={message} />
        
        <AccountHeader
          userProfile={userProfile}
          language={language}
          handleLanguageChange={handleLanguageChange}
          setShowEditProfileModal={setShowEditProfileModal}
          formatBalance={formatBalance}
          getUserBalance={getUserBalance}
          t={t}
        />

        <MyAdsSection
          userListings={userListings}
          t={t}
          navigate={navigate}
          getImageUrl={getImageUrl}
          isCar={isCar}
          isHouse={isHouse}
          isOthers={isOthers}
          formatPrice={formatPrice}
          getAdTypeLabel={getAdTypeLabel}
          getPropertyTypeLabel={getPropertyTypeLabel}
          toggleActionsMenu={toggleActionsMenu}
          showActionsMenu={showActionsMenu}
          handleOpenEditPage={handleOpenEditPage}
          handleOpenDeleteModal={handleOpenDeleteModal}
        />
      </div>

      {/* Profile Edit Modal - Keep as modal for quick edits */}
      <EditProfileModal
        showEditProfileModal={showEditProfileModal}
        setShowEditProfileModal={setShowEditProfileModal}
        userProfile={userProfile}
        profileImage={profileImage}
        editProfileForm={editProfileForm}
        setEditProfileForm={setEditProfileForm}
        handleProfileImageUpload={handleProfileImageUpload}
        setProfileImage={setProfileImage}
        handleUpdateProfile={handleUpdateProfile}
        uploadingProfile={uploadingProfile}
        t={t}
        profileFileInputRef={profileFileInputRef}
        message={message}
      />

      {/* Delete Confirmation Modal - Keep as modal */}
      <DeleteModal
        showDeleteModal={showDeleteModal}
        handleCloseDeleteModal={handleCloseDeleteModal}
        selectedListing={selectedListing}
        handleDeleteListing={handleDeleteListing}
        isCar={isCar}
        isHouse={isHouse}
        isOthers={isOthers}
        getPropertyTypeLabel={getPropertyTypeLabel}
        t={t}
        message={message}
      />

      <DashboardFooter
        navItems={navItems}
        activeTab={activeTab}
        handleNavClick={handleNavClick}
      />
    </div>
  );
};

export default Account;