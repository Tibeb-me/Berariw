import React, { useState, useEffect, useContext, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext.jsx';
import CreateShopProfile from './CreateShopProfile.jsx';
import DashboardFooter from '../../pages/dashboardFooter.jsx';
import './shoppro.css';

// ==================== SHOP CARD COMPONENT (NO ACTION BUTTONS - TAP TO VIEW) ====================
const ShopProfileCard = React.memo(({ profile, type, onCardClick, t }) => {
  const [imageError, setImageError] = useState(false);
  
  const getImageUrl = useCallback((imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    const cleanPath = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;
    if (cleanPath.includes('uploads/')) {
      return `https://berariw.negattech.com/${cleanPath}`;
    }
    return `https://berariw.negattech.com/uploads/${cleanPath}`;
  }, []);
  
  return (
    <div className="sho-profile-card" onClick={() => onCardClick(profile.user_id)}>
      <div className="sho-profile-image">
        {!imageError && profile.logo_url ? (
          <img 
            src={getImageUrl(profile.logo_url)} 
            alt={profile.business_name}
            onError={() => setImageError(true)}
            loading="lazy"
          />
        ) : (
          <div className="sho-profile-placeholder">
            {type === 'agent' ? '🤝' : '🏪'}
          </div>
        )}
      </div>
      
      <div className="sho-profile-info">
        <div className="sho-profile-header-row">
          <h3 className="sho-profile-business-name">{profile.business_name}</h3>
          {profile.avg_rating > 0 && (
            <div className="sho-profile-rating-badge">
              <span className="sho-rating-value">{profile.avg_rating}</span>
              <span className="sho-rating-star">★</span>
              <span className="sho-rating-count">({profile.total_ratings})</span>
            </div>
          )}
        </div>
        
        {profile.location && (
          <p className="sho-profile-location">
            📍 {profile.location}
          </p>
        )}
        
        <div className="sho-profile-tags">
          {type === 'agent' && profile.specialization && (
            <span className="sho-profile-tag">🎯 {profile.specialization}</span>
          )}
          {type === 'wholesaler' && profile.category && (
            <span className="sho-profile-tag">📦 {profile.category}</span>
          )}
          {type === 'agent' && profile.experience && (
            <span className="sho-profile-tag">⭐ {profile.experience}yrs</span>
          )}
        </div>
        
        {profile.description && (
          <p className="sho-profile-description">
            {profile.description.length > 80 
              ? `${profile.description.substring(0, 80)}...` 
              : profile.description}
          </p>
        )}
        
        <div className="sho-profile-tap-hint">
          <span className="sho-tap-hint-icon">👆</span>
          <span className="sho-tap-hint-text">{t('tapToView', 'Tap to view profile')}</span>
        </div>
      </div>
    </div>
  );
});

// ==================== FILTER CHIPS COMPONENT ====================
const FilterChips = ({ filters, onFilterChange, t, activeTab }) => {
  const [activeFilters, setActiveFilters] = useState({
    rating: null,
    distance: null,
    experience: null
  });
  
  useEffect(() => {
    setActiveFilters(filters);
  }, [filters]);
  
  const ratingOptions = [
    { value: 4, label: '4★+', icon: '⭐', minRating: 4 },
    { value: 3, label: '3★+', icon: '⭐', minRating: 3 },
    { value: 2, label: '2★+', icon: '⭐', minRating: 2 },
  ];
  
  const distanceOptions = [
    { value: 5, label: '<5km', icon: '📍' },
    { value: 10, label: '<10km', icon: '📍' },
    { value: 25, label: '<25km', icon: '📍' },
  ];
  
  const experienceOptions = [
    { value: 1, label: '1+ yrs', icon: '📅' },
    { value: 3, label: '3+ yrs', icon: '📅' },
    { value: 5, label: '5+ yrs', icon: '📅' },
  ];
  
  const handleFilterClick = (type, value) => {
    const newFilters = { ...activeFilters };
    if (newFilters[type] === value) {
      newFilters[type] = null;
    } else {
      newFilters[type] = value;
    }
    setActiveFilters(newFilters);
    onFilterChange(newFilters);
  };
  
  const hasActiveFilters = Object.values(activeFilters).some(v => v !== null);
  
  return (
    <div className="sho-filter-chips-container">
      <div className="sho-filter-chips-scroll">
        {activeTab === 'agents' && (
          <div className="sho-filter-chip-group">
            <span className="sho-filter-group-label">{t('rating', 'Rating')}</span>
            {ratingOptions.map(option => (
              <button
                key={`rating-${option.value}`}
                className={`sho-filter-chip ${activeFilters.rating === option.value ? 'active' : ''}`}
                onClick={() => handleFilterClick('rating', option.value)}
              >
                {option.icon} {option.label}
              </button>
            ))}
          </div>
        )}
        
        <div className="sho-filter-chip-group">
          <span className="sho-filter-group-label">{t('distance', 'Distance')}</span>
          {distanceOptions.map(option => (
            <button
              key={`distance-${option.value}`}
              className={`sho-filter-chip ${activeFilters.distance === option.value ? 'active' : ''}`}
              onClick={() => handleFilterClick('distance', option.value)}
            >
              {option.icon} {option.label}
            </button>
          ))}
        </div>
        
        {activeTab === 'agents' && (
          <div className="sho-filter-chip-group">
            <span className="sho-filter-group-label">{t('experience', 'Experience')}</span>
            {experienceOptions.map(option => (
              <button
                key={`exp-${option.value}`}
                className={`sho-filter-chip ${activeFilters.experience === option.value ? 'active' : ''}`}
                onClick={() => handleFilterClick('experience', option.value)}
              >
                {option.icon} {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
      
      {hasActiveFilters && (
        <button className="sho-clear-filters-btn" onClick={() => {
          const clearedFilters = { rating: null, distance: null, experience: null };
          setActiveFilters(clearedFilters);
          onFilterChange(clearedFilters);
        }}>
          {t('clearAll', 'Clear All')}
        </button>
      )}
    </div>
  );
};

// ==================== LOADING SKELETON ====================
const LoadingSkeleton = React.memo(() => {
  return (
    <div className="sho-profiles-grid">
      {[1, 2, 3, 4, 5, 6].map(i => (
        <div key={i} className="sho-profile-card skeleton">
          <div className="sho-skeleton-image"></div>
          <div className="sho-skeleton-info">
            <div className="sho-skeleton-title"></div>
            <div className="sho-skeleton-text"></div>
            <div className="sho-skeleton-tags"></div>
            <div className="sho-skeleton-hint"></div>
          </div>
        </div>
      ))}
    </div>
  );
});

// ==================== MAIN SHOP COMPONENT ====================
const Shop = () => {
  const { user, hasShopProfile, shopProfile } = useContext(AuthContext);
  const navigate = useNavigate();
  
  // State
  const [activeTab, setActiveTab] = useState('agents');
  const [allProfiles, setAllProfiles] = useState([]);
  const [filteredProfiles, setFilteredProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState({
    rating: null,
    distance: null,
    experience: null
  });
  
  const [footerActiveTab, setFooterActiveTab] = useState('shop');
  
  const searchTimeoutRef = useRef(null);
  
  const language = localStorage.getItem('preferredLanguage') || 'en';
  
  // ==================== TRANSLATIONS ====================
  const t = useCallback((key, defaultValue = '') => {
    const translations = {
      en: {
        shop: 'Shop',
        agents: 'Agents',
        wholesalers: 'Wholesalers',
        search: 'Search',
        searchPlaceholder: 'Search by name, location...',
        rating: 'Rating',
        distance: 'Distance',
        experience: 'Experience',
        clearAll: 'Clear All',
        yourProfile: 'Your Profile',
        editProfile: 'Edit',
        tapToView: 'Tap to view profile',
        noResults: 'No results found',
        retry: 'Retry',
        error: 'Error loading profiles',
        loading: 'Loading...',
        browse: 'Browse',
        post: 'Post',
        messages: 'Messages',
        account: 'Account'
      },
      am: {
        shop: 'ሱቅ',
        agents: 'ሴለሮች',
        wholesalers: 'ጅምላ አከፋፋይ',
        search: 'ፈልግ',
        searchPlaceholder: 'በስም፣ አካባቢ...',
        rating: 'ደረጃ',
        distance: 'ርቀት',
        experience: 'ልምድ',
        clearAll: 'ሁሉንም አጽዳ',
        yourProfile: 'ፕሮፋይል',
        editProfile: 'አስተካክል',
        tapToView: 'ፕሮፋይል ለማየት ይንኩ',
        noResults: 'ምንም ውጤት አልተገኘም',
        retry: 'እንደገና ሞክር',
        error: 'መገለጫዎችን ማግኘት አልተቻለም',
        loading: 'በመጫን ላይ...',
        browse: 'አስስ',
        post: 'ፖስት',
        messages: 'መልዕክቶች',
        account: 'አካውንት'
      }
    };
    return translations[language]?.[key] || defaultValue || key;
  }, [language]);
  
  // ==================== APPLY ALL FILTERS ====================
  const applyFilters = useCallback((profiles, search, filters, tab) => {
    let result = [...profiles];
    
    if (search && search.trim()) {
      const searchLower = search.toLowerCase().trim();
      result = result.filter(profile => 
        profile.business_name?.toLowerCase().includes(searchLower) ||
        profile.location?.toLowerCase().includes(searchLower) ||
        (tab === 'agents' && profile.specialization?.toLowerCase().includes(searchLower)) ||
        (tab === 'wholesalers' && profile.category?.toLowerCase().includes(searchLower))
      );
    }
    
    if (filters.rating && tab === 'agents') {
      const minRating = filters.rating;
      result = result.filter(profile => {
        const rating = profile.avg_rating || 0;
        return rating >= minRating;
      });
    }
    
    if (filters.experience && tab === 'agents') {
      const minExp = filters.experience;
      result = result.filter(profile => {
        const exp = profile.experience || 0;
        return exp >= minExp;
      });
    }
    
    if (filters.distance) {
      // Placeholder for distance filter
    }
    
    return result;
  }, []);
  
  // ==================== FETCH PROFILES ====================
  const fetchProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const profileType = activeTab === 'agents' ? 'agent' : 'wholesaler';
      let url = `https://berariw.negattech.com/api/get-shop-profiles.php?type=${profileType}&include_ratings=1`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success) {
        const profilesData = data.data || [];
        setAllProfiles(profilesData);
        const filtered = applyFilters(profilesData, searchTerm, activeFilters, activeTab);
        setFilteredProfiles(filtered);
      } else {
        setError(data.message || t('error'));
      }
    } catch (err) {
      console.error('Error fetching profiles:', err);
      setError(t('error'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, t, applyFilters, searchTerm, activeFilters]);
  
  // ==================== RE-FETCH ON TAB CHANGE ====================
  useEffect(() => {
    fetchProfiles();
  }, [activeTab, fetchProfiles]);
  
  // ==================== APPLY FILTERS WHEN SEARCH OR FILTERS CHANGE ====================
  useEffect(() => {
    if (allProfiles.length > 0) {
      const filtered = applyFilters(allProfiles, searchTerm, activeFilters, activeTab);
      setFilteredProfiles(filtered);
    }
  }, [searchTerm, activeFilters, activeTab, allProfiles, applyFilters]);
  
  // ==================== DEBOUNCED SEARCH ====================
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      if (allProfiles.length > 0) {
        const filtered = applyFilters(allProfiles, searchTerm, activeFilters, activeTab);
        setFilteredProfiles(filtered);
      }
    }, 300);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [searchTerm, allProfiles, activeFilters, activeTab, applyFilters]);
  
  // ==================== HANDLERS ====================
  const handleCardClick = useCallback((userId) => {
    navigate(`/shop/profile/${userId}`);
  }, [navigate]);
  
  const handleViewYourProfile = useCallback(() => {
    if (user?.id) navigate(`/shop/profile/${user.id}`);
  }, [navigate, user?.id]);
  
  const handleFilterChange = useCallback((filters) => {
    setActiveFilters(filters);
  }, []);
  
  const handleFooterNavClick = useCallback((tabId) => {
    if (tabId === 'browse') {
      navigate('/dashboard');
    } else if (tabId === 'post') {
      navigate('/post');
    } else if (tabId === 'messages') {
      navigate('/messages');
    } else if (tabId === 'account') {
      navigate('/account');
    } else if (tabId === 'shop') {
      setFooterActiveTab('shop');
    }
  }, [navigate]);
  
  // Get user's shop profile image for header
  const getUserProfileImage = useCallback(() => {
    if (shopProfile?.logo_url) {
      if (shopProfile.logo_url.startsWith('http')) return shopProfile.logo_url;
      return `https://berariw.negattech.com/${shopProfile.logo_url}`;
    }
    return null;
  }, [shopProfile]);
  
  // Get display name for header - Show the user's own shop name or username
  const getHeaderDisplayName = useCallback(() => {
    if (shopProfile?.business_name) {
      return shopProfile.business_name;
    }
    if (user?.username) {
      return user.username;
    }
    return 'User';
  }, [shopProfile, user]);
  
  // Footer nav items
  const navItems = useMemo(() => [
    { id: 'browse', label: t('browse', 'Browse'), icon: '🔍' },
    { id: 'post', label: t('post', 'Post'), icon: '➕' },
    { id: 'shop', label: t('shop', 'Shop'), icon: '🛒' },
    { id: 'messages', label: t('messages', 'Messages'), icon: '💬' },
    { id: 'account', label: t('account', 'Account'), icon: '👤' }
  ], [t]);
  
  // ==================== RENDER ====================
  if (user && !hasShopProfile) {
    return <CreateShopProfile />;
  }
  
  const userProfileImage = getUserProfileImage();
  const headerDisplayName = getHeaderDisplayName();
  const displayProfiles = filteredProfiles;
  
  return (
    <div className="sho-page-container">
      <div className="sho-page">
        {/* Compact Header with User's Shop Profile Image AND NAME */}
        <div className="sho-header-compact">
          <div className="sho-header-left">
            <h1 className="sho-shop-title">{t('shop')}</h1>
          </div>
          
          <div className="sho-header-right">
            <button className="sho-user-profile-btn" onClick={handleViewYourProfile}>
              <div className="sho-user-avatar">
                {userProfileImage ? (
                  <img src={userProfileImage} alt={headerDisplayName} />
                ) : (
                  <span>{headerDisplayName.charAt(0)?.toUpperCase() || 'U'}</span>
                )}
              </div>
              <div className="sho-user-info-compact">
                <span className="sho-user-name">{headerDisplayName}</span>
                <span className="sho-user-action">{t('yourProfile')}</span>
              </div>
            </button>
          </div>
        </div>
        
        {/* Tabs */}
        <div className="sho-shop-tabs">
          <button 
            className={`sho-shop-tab ${activeTab === 'agents' ? 'active' : ''}`}
            onClick={() => setActiveTab('agents')}
          >
            🤝 {t('agents')}
          </button>
          <button 
            className={`sho-shop-tab ${activeTab === 'wholesalers' ? 'active' : ''}`}
            onClick={() => setActiveTab('wholesalers')}
          >
            🏪 {t('wholesalers')}
          </button>
        </div>
        
        {/* Search Bar */}
        <div className="sho-shop-search-bar">
          <div className="sho-search-icon">🔍</div>
          <input
            type="text"
            placeholder={t('searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="sho-shop-search-input-compact"
          />
          {searchTerm && (
            <button className="sho-clear-search-btn" onClick={() => setSearchTerm('')}>
              ✕
            </button>
          )}
        </div>
        
        {/* Filter Chips */}
        <FilterChips 
          filters={activeFilters}
          onFilterChange={handleFilterChange}
          t={t}
          activeTab={activeTab}
        />
        
        {/* Content Area */}
        <div className="sho-shop-content">
          {loading ? (
            <LoadingSkeleton />
          ) : error ? (
            <div className="sho-shop-error">
              <p>{error}</p>
              <button onClick={fetchProfiles} className="sho-retry-btn">
                🔄 {t('retry')}
              </button>
            </div>
          ) : displayProfiles.length === 0 ? (
            <div className="sho-shop-empty">
              <div className="sho-shop-empty-icon">
                {activeTab === 'agents' ? '🤝' : '🏪'}
              </div>
              <p>{activeTab === 'agents' ? 'No agents found' : 'No wholesalers found'}</p>
              {(searchTerm || activeFilters.rating || activeFilters.distance || activeFilters.experience) && (
                <>
                  <p className="sho-shop-empty-subtitle">{t('noResults')}</p>
                  <button 
                    className="sho-shop-empty-reset-btn" 
                    onClick={() => {
                      setSearchTerm('');
                      setActiveFilters({ rating: null, distance: null, experience: null });
                    }}
                  >
                    Clear Filters
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="sho-profiles-grid">
              {displayProfiles.map(profile => (
                <ShopProfileCard
                  key={profile.id}
                  profile={profile}
                  type={activeTab === 'agents' ? 'agent' : 'wholesaler'}
                  onCardClick={handleCardClick}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      
      {/* Footer Navigation */}
      <DashboardFooter
        navItems={navItems}
        activeTab={footerActiveTab}
        onNavClick={handleFooterNavClick}
      />
    </div>
  );
};

export default Shop;