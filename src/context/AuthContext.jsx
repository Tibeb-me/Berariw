import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState('en');
  const [translations, setTranslations] = useState({});
  
  // Shop profile state
  const [hasShopProfile, setHasShopProfile] = useState(false);
  const [userType, setUserType] = useState(null); // 'agent' or 'wholesaler'
  const [shopProfile, setShopProfile] = useState(null); // Full shop profile data

  useEffect(() => {
    // Check if user is logged in from localStorage
    const storedUser = localStorage.getItem('user');
    const storedLanguage = localStorage.getItem('language') || 'en';
    
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      
      // Set shop profile info from stored user data
      setHasShopProfile(parsedUser.has_shop_profile || false);
      setUserType(parsedUser.user_type || null);
      
      // If user has shop profile, fetch full profile data
      if (parsedUser.has_shop_profile && parsedUser.id) {
        fetchShopProfile(parsedUser.id);
      }
    }
    
    setLanguage(storedLanguage);
    setLoading(false);
    
    // Load initial translations
    loadTranslations(storedLanguage);
  }, []);

  // Function to fetch shop profile data
  const fetchShopProfile = async (userId) => {
    try {
      const response = await fetch(`https://berariw.negattech.com/api/get-shop-profiles.php?user_id=${userId}`);
      const data = await response.json();
      
      if (data.success && data.data.length > 0) {
        setShopProfile(data.data[0]);
      }
    } catch (err) {
      console.error('Error fetching shop profile:', err);
    }
  };

  // Function to load translations
  const loadTranslations = async (lang) => {
    try {
      const response = await fetch(`https://berariw.negattech.com/language/lang-${lang}.php`);
      const data = await response.json();
      setTranslations(data);
    } catch (err) {
      console.error('Error loading translations:', err);
      if (lang !== 'en') {
        try {
          const response = await fetch('https://berariw.negattech.com/language/lang-en.php');
          const data = await response.json();
          setTranslations(data);
        } catch (fallbackErr) {
          console.error('Error loading fallback translations:', fallbackErr);
        }
      }
    }
  };

  const updateLanguage = async (newLanguage) => {
    setLanguage(newLanguage);
    localStorage.setItem('language', newLanguage);
    await loadTranslations(newLanguage);
  };

  // ============================================================================
  // Login function - Store ALL user data including shop profile info
  // ============================================================================
  const login = (userData) => {
    // Ensure all numeric fields are properly parsed
    const userWithStats = {
      ...userData,
      id: parseInt(userData.id) || 0,
      ad_count: parseInt(userData.ad_count) || 0,
      balance: parseFloat(userData.balance) || 0,
      subscription_end_date: userData.subscription_end_date || null,
      has_active_subscription: userData.has_active_subscription || false,
      has_shop_profile: userData.has_shop_profile || false,
      user_type: userData.user_type || null
    };
    
    console.log('📊 Login - User data stored:', {
      id: userWithStats.id,
      ad_count: userWithStats.ad_count,
      balance: userWithStats.balance,
      has_subscription: userWithStats.has_active_subscription,
      has_shop_profile: userWithStats.has_shop_profile,
      user_type: userWithStats.user_type
    });
    
    setUser(userWithStats);
    setHasShopProfile(userWithStats.has_shop_profile || false);
    setUserType(userWithStats.user_type || null);
    localStorage.setItem('user', JSON.stringify(userWithStats));
    
    // Fetch shop profile if user has one
    if (userWithStats.has_shop_profile && userWithStats.id) {
      fetchShopProfile(userWithStats.id);
    }
  };

  // ============================================================================
  // Refresh user data from database
  // ============================================================================
  const refreshUserData = async () => {
    if (!user || !user.id) return null;
    
    try {
      const response = await fetch(`https://berariw.negattech.com/api/get_user_stats.php?user_id=${user.id}`);
      const data = await response.json();
      
      if (data.success) {
        const updatedUser = {
          ...user,
          ad_count: parseInt(data.ad_count) || 0,
          balance: parseFloat(data.balance) || 0,
          subscription_end_date: data.subscription_end_date || null,
          has_active_subscription: data.has_active_subscription || false
        };
        
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        console.log('📊 User data refreshed:', {
          ad_count: updatedUser.ad_count,
          balance: updatedUser.balance,
          has_subscription: updatedUser.has_active_subscription
        });
        
        return updatedUser;
      }
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
    return null;
  };

  // ============================================================================
  // Refresh shop profile data
  // ============================================================================
  const refreshShopProfile = async () => {
    if (!user || !user.id) return null;
    
    try {
      const response = await fetch(`https://berariw.negattech.com/api/get-shop-profiles.php?user_id=${user.id}`);
      const data = await response.json();
      
      if (data.success && data.data.length > 0) {
        setShopProfile(data.data[0]);
        return data.data[0];
      }
    } catch (error) {
      console.error('Error refreshing shop profile:', error);
    }
    return null;
  };

  // ============================================================================
  // Create shop profile
  // ============================================================================
  const createShopProfile = async (profileData) => {
    try {
      const formData = new FormData();
      formData.append('user_id', user.id);
      formData.append('profile_type', profileData.profile_type);
      formData.append('business_name', profileData.business_name);
      formData.append('location', profileData.location || '');
      formData.append('specialization', profileData.specialization || '');
      formData.append('category', profileData.category || '');
      formData.append('contact_phone', profileData.contact_phone || '');
      formData.append('contact_email', profileData.contact_email || '');
      formData.append('description', profileData.description || '');
      
      if (profileData.profile_image) {
        formData.append('profile_image', profileData.profile_image);
      }
      
      const response = await fetch('https://berariw.negattech.com/api/create-shop-profile.php', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      
      if (data.success) {
        // Update user state
        const updatedUser = {
          ...user,
          has_shop_profile: true,
          user_type: profileData.profile_type
        };
        
        setUser(updatedUser);
        setHasShopProfile(true);
        setUserType(profileData.profile_type);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // Fetch the new shop profile
        await refreshShopProfile();
        
        return { success: true, profile_id: data.profile_id };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Error creating shop profile:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  // ============================================================================
  // Update shop profile
  // ============================================================================
  const updateShopProfile = async (profileData) => {
    try {
      const response = await fetch('https://berariw.negattech.com/api/update-shop-profile.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user.id,
          ...profileData
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        await refreshShopProfile();
        return { success: true };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Error updating shop profile:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  // ============================================================================
  // Delete shop profile
  // ============================================================================
  const deleteShopProfile = async () => {
    try {
      const response = await fetch('https://berariw.negattech.com/api/delete-shop-profile.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user.id
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        // Update user state
        const updatedUser = {
          ...user,
          has_shop_profile: false,
          user_type: null
        };
        
        setUser(updatedUser);
        setHasShopProfile(false);
        setUserType(null);
        setShopProfile(null);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        return { success: true };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Error deleting shop profile:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const logout = () => {
    setUser(null);
    setHasShopProfile(false);
    setUserType(null);
    setShopProfile(null);
    localStorage.removeItem('user');
  };

  // Helper function to get translation with fallback
  const t = (key, fallback = key) => {
    return translations[key] || fallback;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        refreshUserData,
        loading,
        isAdmin: user?.role === 'admin',
        language,
        updateLanguage,
        translations,
        t,
        // Shop profile related values
        hasShopProfile,
        userType,
        shopProfile,
        createShopProfile,
        updateShopProfile,
        deleteShopProfile,
        refreshShopProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};