// API Helper Functions for Account

export const accountApiRequest = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`https://berariw.negattech.com/api/${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      mode: 'cors',
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }

    if (!data.success) {
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};

export const apiRequest = async (endpoint, options = {}) => {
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
      } catch (jsonError) {
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText.substring(0, 100)}`);
      }
    }
    
    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (jsonError) {
      console.error('Failed to parse JSON:', responseText.substring(0, 500));
      throw new Error(`Server returned non-JSON response. Status: ${response.status}`);
    }
    
    return data;
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};

export const getImageUrl = (photoUrl) => {
  if (!photoUrl) return null;
  
  if (photoUrl.startsWith('http')) return photoUrl;
  
  const filename = typeof photoUrl === 'string' ? photoUrl.split('/').pop() : photoUrl;
  
  return `https://berariw.negattech.com/uploads/${filename}`;
};

export const extractFilename = (url) => {
  if (!url) return '';
  if (typeof url !== 'string') return url.toString();
  return url.split('/').pop();
};

export const shouldFilterImage = (filename) => {
  if (!filename) return true;
  
  const problematicPatterns = [
    /_695ba/,
    /undefined/,
    /null/
  ];
  
  return problematicPatterns.some(pattern => pattern.test(filename));
};

// ===== CATEGORY DETECTION FUNCTIONS =====

export const isCar = (item) => {
  if (!item) return false;
  if (item.category === 'cars') return true;
  if (item.property_type === 'car') return true;
  if (item.make && item.model) return true;
  if (!item.bedrooms && !item.bathrooms && !item.title && (item.make || item.model || item.year || item.mileage)) {
    return true;
  }
  return false;
};

export const isHouse = (item) => {
  if (!item) return false;
  if (item.category === 'houses') return true;
  if (item.bedrooms || item.bathrooms || item.area || item.house_type || item.property_type === 'apartment') {
    return true;
  }
  return false;
};

export const isOthers = (item) => {
  if (!item) return false;
  if (item.category === 'others') return true;
  if (item.title || item.main_category || item.sub_category) return true;
  return !isCar(item) && !isHouse(item);
};

// NEW: Check if listing is agent sale
export const isAgentSale = (item) => {
  if (!item) return false;
  return item.ad_type === 'agent-sale' || item.is_agent_sale === 1 || item.is_agent_sale === '1';
};

// NEW: Check if listing is wanted
export const isWanted = (item) => {
  if (!item) return false;
  return item.ad_type === 'wanted' || item.is_wanted === 1 || item.is_wanted === '1';
};

export const formatPrice = (price) => {
  if (!price && price !== 0) return 'N/A';
  return new Intl.NumberFormat('en-US').format(price) + ' Birr';
};

export const formatBalance = (balance) => {
  const num = parseFloat(balance);
  if (isNaN(num)) return '0.00 Birr';
  
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num) + ' Birr';
};

export const getPropertyTypeLabel = (listing) => {
  if (isCar(listing)) {
    return 'Car';
  } else if (isHouse(listing)) {
    const type = listing.property_type || listing.house_type || 'apartment';
    switch(type.toLowerCase()) {
      case 'apartment': return 'Apartment';
      case 'villa': return 'Villa';
      case 'condominium': return 'Condominium';
      case 'townhouse': return 'Townhouse';
      case 'studio': return 'Studio';
      case 'commercial': return 'Commercial';
      case 'land': return 'Land';
      default: return 'Property';
    }
  } else if (isOthers(listing)) {
    return listing.main_category || listing.sub_category || 'Item';
  }
  return 'Property';
};

export const getAdTypeLabel = (adType) => {
  switch(adType) {
    case 'sale': return 'For Sale';
    case 'for-rent': return 'For Rent';
    case 'wanted': return 'Wanted';
    case 'agent-sale': return 'Agent Sale';
    default: return 'For Sale';
  }
};

export const loadTranslations = async (lang, setTranslations, setLoadingTranslations) => {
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

// Helper function to extract view count based on your database structure
const getViewCount = (listing) => {
  if (!listing) return 0;
  
  if (listing.views !== undefined && listing.views !== null) {
    return parseInt(listing.views) || 0;
  }
  
  if (listing.category === 'cars' && listing.view_count !== undefined) {
    return parseInt(listing.view_count) || 0;
  }
  
  return 0;
};

// Fetch user data
export const fetchUserData = async (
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
) => {
  if (!user || !user.id) {
    navigate('/login');
    return;
  }

  try {
    setLoading(true);
    setMessage({ type: '', text: '' });
    
    const response = await fetch(`https://berariw.negattech.com/api/profile.php?user_id=${user.id}`);
    const text = await response.text();
    
    let profileData;
    try {
      profileData = JSON.parse(text);
    } catch (parseError) {
      console.error('Failed to parse profile JSON:', text);
      throw new Error('Failed to load profile data');
    }
    
    if (profileData.success && profileData.profile) {
      setUserProfile(profileData.profile);
      setEditProfileForm({
        username: profileData.profile.username || '',
        email: profileData.profile.email || '',
        phone: profileData.profile.phone || '',
        location: profileData.profile.location || '',
        bio: profileData.profile.bio || ''
      });
    }
    
    const listingsData = await accountApiRequest(`user_listings.php?user_id=${user.id}`);
    
    if (listingsData.success && listingsData.listings) {
      const processedListings = listingsData.listings.map(listing => {
        let photos = [];
        
        if (Array.isArray(listing.photos)) {
          photos = listing.photos
            .map(photo => extractFilename(photo))
            .filter(filename => filename && !shouldFilterImage(filename));
        }
        
        let adType = listing.ad_type || 'sale';
        
        // Determine property type
        let propertyType = 'car';
        if (listing.title || listing.main_category || listing.sub_category) {
          propertyType = 'others';
        } else if (listing.bedrooms || listing.bathrooms || listing.area || listing.house_type) {
          propertyType = 'house';
        }
        
        const viewCount = getViewCount(listing);
        
        return {
          ...listing,
          photos: photos,
          views: viewCount,
          view_count: viewCount,
          status: listing.status || 'active',
          price: parseFloat(listing.price) || 0,
          year: listing.year || '',
          make: listing.make || '',
          model: listing.model || '',
          fuel_type: listing.fuel_type || 'petrol',
          transmission: listing.transmission || 'manual',
          mileage: listing.mileage || '',
          bedrooms: listing.bedrooms || '',
          bathrooms: listing.bathrooms || '',
          area: listing.area || listing.area_sq_m || '',
          property_type: propertyType,
          ad_type: adType,
          seller_type: listing.seller_type || 'owner',
          address: listing.address || '',
          title: listing.title || '',
          main_category: listing.main_category || '',
          sub_category: listing.sub_category || '',
          // NEW: Commission fields
          commission_type: listing.commission_type || '',
          commission_percentage: listing.commission_percentage || '',
          commission_fixed: listing.commission_fixed || '',
          agency_name: listing.agency_name || '',
          license_number: listing.license_number || '',
          is_agent_sale: listing.is_agent_sale || (adType === 'agent-sale' ? 1 : 0),
          is_wanted: listing.is_wanted || (adType === 'wanted' ? 1 : 0)
        };
      });
      
      setUserListings(processedListings);
    }
    
  } catch (error) {
    console.error('Error fetching user data:', error);
    setMessage({ 
      type: 'error', 
      text: error.message || 'Failed to load account data.' 
    });
  } finally {
    setLoading(false);
  }
};

// Fetch all unread counts
export const fetchAllUnreadCounts = async (user, apiRequest, setUnreadMessagesCount, setUnreadSupportCount, setIsLoadingUnreadCount) => {
  if (!user) {
    setUnreadMessagesCount(0);
    setUnreadSupportCount(0);
    return;
  }
  try {
    setIsLoadingUnreadCount(true);
    
    const [messagesData, supportData] = await Promise.allSettled([
      apiRequest(`messages_api.php?action=get_unread_count&user_id=${user.id}`),
      apiRequest(`support_chat_api.php?action=get_unread_count&user_id=${user.id}`)
    ]);

    setUnreadMessagesCount(
      messagesData.status === 'fulfilled' && messagesData.value.success 
        ? (messagesData.value.unread_count || 0) 
        : 0
    );

    setUnreadSupportCount(
      supportData.status === 'fulfilled' && supportData.value.success 
        ? (supportData.value.unread_count || 0) 
        : 0
    );

  } catch (error) {
    console.error('Error fetching all unread counts:', error);
    setUnreadMessagesCount(0);
    setUnreadSupportCount(0);
  } finally {
    setIsLoadingUnreadCount(false);
  }
};

// Update profile
export const handleUpdateProfile = async (
  user,
  editProfileForm,
  profileImage,
  setUploadingProfile,
  setMessage,
  setUserProfile,
  setShowEditProfileModal,
  setProfileImage,
  fetchUserData
) => {
  try {
    setUploadingProfile(true);
    setMessage({ type: '', text: '' });

    const formData = new FormData();
    formData.append('user_id', user.id);
    formData.append('username', editProfileForm.username.trim());
    formData.append('email', editProfileForm.email.trim());
    formData.append('phone', editProfileForm.phone.trim());
    formData.append('location', editProfileForm.location.trim());
    formData.append('bio', editProfileForm.bio.trim());

    if (profileImage && profileImage.file) {
      formData.append('profile_image', profileImage.file);
    }

    const response = await fetch('https://berariw.negattech.com/api/profile.php', {
      method: 'POST',
      body: formData,
      mode: 'cors',
    });

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (parseError) {
      console.error('Failed to parse response:', text);
      throw new Error('Server returned an invalid response');
    }

    if (!data.success) {
      throw new Error(data.message || 'Failed to update profile');
    }

    if (data.profile) {
      setUserProfile(data.profile);
    }

    setShowEditProfileModal(false);
    setMessage({ 
      type: 'success', 
      text: '✅ Profile updated successfully!' 
    });

    setProfileImage(null);

    setTimeout(() => {
      fetchUserData();
    }, 500);

  } catch (error) {
    console.error('Update profile error:', error);
    setMessage({ 
      type: 'error', 
      text: error.message || 'Failed to update profile. Please try again.' 
    });
  } finally {
    setUploadingProfile(false);
  }
};

// ============================================
// UPDATED: Page-based update functions with commission support
// ============================================

export const handlePageUpdateListing = async (
  listingId,
  user,
  editForm,
  navigate,
  setMessage,
  setUploadingImages,
  shouldFilterImage
) => {
  try {
    setMessage({ type: '', text: '' });
    setUploadingImages(true);
    
    if (!editForm.price || !editForm.location || !editForm.address) {
      throw new Error('Please fill in all required fields (Price, Location, Address)');
    }

    const formData = new FormData();
    
    formData.append('listing_id', listingId.toString());
    formData.append('user_id', user.id.toString());
    
    // Determine property type
    let propertyTypeToSend = '';
    
    if (editForm.property_type === 'car' || editForm.make || editForm.model) {
      propertyTypeToSend = 'car';
    } else if (editForm.property_type === 'house' || editForm.house_type || editForm.bedrooms) {
      propertyTypeToSend = editForm.house_type || editForm.property_type || 'apartment';
    } else if (editForm.property_type === 'others' || editForm.title) {
      propertyTypeToSend = 'others';
    } else {
      if (editForm.title) {
        propertyTypeToSend = 'others';
      } else if (editForm.make || editForm.model) {
        propertyTypeToSend = 'car';
      } else if (editForm.house_type || editForm.bedrooms) {
        propertyTypeToSend = editForm.house_type || 'apartment';
      } else {
        propertyTypeToSend = editForm.property_type;
      }
    }
    
    if (!propertyTypeToSend) {
      console.error('Could not determine property type from editForm:', editForm);
      throw new Error('Could not determine property type. Please check the listing data.');
    }
    
    console.log('Sending property_type:', propertyTypeToSend);
    
    formData.append('property_type', propertyTypeToSend);
    formData.append('price', editForm.price.toString().replace(/,/g, ''));
    formData.append('location', editForm.location.trim());
    formData.append('address', editForm.address.trim());
    formData.append('seller_type', editForm.seller_type || 'owner');
    formData.append('description', editForm.description?.trim() || '');
    
    // NEW: Append ad_type and commission fields
    const isAgentSaleListing = editForm.is_agent_sale === 1 || editForm.is_agent_sale === true;
    const isWantedListing = editForm.is_wanted === 1 || editForm.is_wanted === true;
    
    if (isAgentSaleListing) {
      formData.append('ad_type', 'agent-sale');
      formData.append('is_agent_sale', '1');
      
      // Commission fields
      if (editForm.commission_type) {
        formData.append('commission_type', editForm.commission_type);
      }
      
      if (editForm.commission_type === 'percentage' && editForm.commission_percentage) {
        formData.append('commission_percentage', editForm.commission_percentage.toString());
      }
      
      if (editForm.commission_type === 'fixed' && editForm.commission_fixed) {
        formData.append('commission_fixed', editForm.commission_fixed.toString().replace(/,/g, ''));
      }
      
      if (editForm.agency_name) {
        formData.append('agency_name', editForm.agency_name.trim());
      }
      
      if (editForm.license_number) {
        formData.append('license_number', editForm.license_number.trim());
      }
    } else if (isWantedListing) {
      formData.append('ad_type', 'wanted');
      formData.append('is_wanted', '1');
    } else {
      formData.append('ad_type', editForm.ad_type || 'sale');
    }
    
    // Car specific fields
    if (propertyTypeToSend === 'car' || editForm.property_type === 'car') {
      if (!editForm.make || !editForm.model || !editForm.year) {
        throw new Error('Please fill in car make, model, and year');
      }
      formData.append('make', editForm.make.trim());
      formData.append('model', editForm.model.trim());
      formData.append('year', editForm.year.toString());
      if (editForm.mileage) formData.append('mileage', editForm.mileage.toString().replace(/,/g, ''));
      formData.append('fuel_type', editForm.fuel_type || 'petrol');
      formData.append('transmission', editForm.transmission || 'manual');
    } 
    // House specific fields
    else if (propertyTypeToSend !== 'car' && propertyTypeToSend !== 'others' && propertyTypeToSend !== '') {
      formData.append('house_type', propertyTypeToSend);
      if (editForm.bedrooms) formData.append('bedrooms', editForm.bedrooms.toString());
      if (editForm.bathrooms) formData.append('bathrooms', editForm.bathrooms.toString());
      if (editForm.area) formData.append('area', editForm.area.toString().replace(/,/g, ''));
      if (editForm.furnished) formData.append('furnished', editForm.furnished);
    } 
    // Others specific fields
    else if (propertyTypeToSend === 'others') {
      if (!editForm.title) {
        throw new Error('Please enter a title');
      }
      formData.append('title', editForm.title.trim());
      formData.append('main_category', editForm.main_category || '');
      formData.append('sub_category', editForm.sub_category || '');
    }
    
    // Handle removed images
    if (editForm.removedImages && editForm.removedImages.length > 0) {
      const removedFilenames = editForm.removedImages
        .map(img => img.filename)
        .filter(filename => filename && typeof filename === 'string');
      
      if (removedFilenames.length > 0) {
        formData.append('removed_images', JSON.stringify(removedFilenames));
      }
    }
    
    // Handle new images
    if (editForm.newImages && editForm.newImages.length > 0) {
      editForm.newImages.forEach((image) => {
        if (image instanceof File) {
          formData.append('photos[]', image);
        }
      });
    }
    
    const response = await fetch('https://berariw.negattech.com/api/update_listing.php', {
      method: 'POST',
      body: formData,
      mode: 'cors',
    });
    
    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (parseError) {
      console.error('Failed to parse response:', text);
      throw new Error('Server returned an invalid response');
    }
    
    if (!data.success) {
      throw new Error(data.message || 'Failed to update listing');
    }
    
    // Clean up blob URLs
    if (editForm.existingImages) {
      editForm.existingImages.forEach(image => {
        if (image.isNew && image.preview && image.preview.startsWith('blob:')) {
          URL.revokeObjectURL(image.preview);
        }
      });
    }
    
    // Show success message and navigate back
    let successMessage = '✅ Listing updated successfully!';
    if (propertyTypeToSend === 'car') {
      successMessage = '✅ Car updated successfully!';
    } else if (propertyTypeToSend === 'others') {
      successMessage = '✅ Item updated successfully!';
    } else if (propertyTypeToSend && propertyTypeToSend !== 'car' && propertyTypeToSend !== 'others') {
      successMessage = '✅ Property updated successfully!';
    }
    
    setMessage({ type: 'success', text: successMessage });
    
    setTimeout(() => {
      navigate('/account');
    }, 1500);
    
  } catch (error) {
    console.error('Update listing error:', error);
    setMessage({ 
      type: 'error', 
      text: error.message || 'Failed to update listing. Please try again.' 
    });
    throw error;
  } finally {
    setUploadingImages(false);
  }
};

// Fetch single listing details for editing
export const fetchListingDetails = async (listingId, propertyType, accountApiRequest) => {
  try {
    let endpoint = '';
    switch(propertyType) {
      case 'car':
        endpoint = `get_car_details.php?id=${listingId}`;
        break;
      case 'house':
        endpoint = `get_house_details.php?id=${listingId}`;
        break;
      case 'others':
        endpoint = `get_others_details.php?id=${listingId}`;
        break;
      default:
        throw new Error('Invalid property type');
    }
    
    const data = await accountApiRequest(endpoint);
    
    if (data.success && data.listing) {
      return data.listing;
    } else {
      throw new Error(data.message || 'Failed to fetch listing details');
    }
  } catch (error) {
    console.error('Error fetching listing details:', error);
    throw error;
  }
};

// Process existing images for edit form
export const processExistingImages = (photos, getImageUrl, extractFilename, shouldFilterImage) => {
  if (!Array.isArray(photos)) return [];
  
  return photos
    .filter(photo => photo && !shouldFilterImage(extractFilename(photo)))
    .map((photo, index) => {
      const filename = extractFilename(photo);
      const url = getImageUrl(photo);
      return {
        url: url,
        preview: url,
        filename: filename,
        id: filename || `photo-${Date.now()}-${index}`,
        isNew: false
      };
    });
};

// ============================================
// UPDATED: Modal-based update functions with commission support
// ============================================

export const handleUpdateListing = async (
  selectedListing,
  user,
  editForm,
  setMessage,
  setUploadingImages,
  setUserListings,
  handleCloseEditModal,
  fetchUserData,
  shouldFilterImage,
  getImageUrl,
  isCar,
  isHouse,
  isOthers
) => {
  try {
    setMessage({ type: '', text: '' });
    setUploadingImages(true);
    
    if (!editForm.price || !editForm.location) {
      throw new Error('Please fill in all required fields (Price, Location)');
    }

    const formData = new FormData();
    
    formData.append('listing_id', selectedListing.id.toString());
    formData.append('user_id', user.id.toString());
    formData.append('property_type', editForm.property_type);
    formData.append('price', editForm.price.toString().replace(/,/g, ''));
    formData.append('location', editForm.location.trim());
    formData.append('seller_type', editForm.seller_type || 'owner');
    formData.append('description', editForm.description?.trim() || '');
    
    // NEW: Append ad_type and commission fields
    const isAgentSaleListing = editForm.is_agent_sale === 1 || editForm.is_agent_sale === true;
    const isWantedListing = editForm.is_wanted === 1 || editForm.is_wanted === true;
    
    if (isAgentSaleListing) {
      formData.append('ad_type', 'agent-sale');
      formData.append('is_agent_sale', '1');
      
      if (editForm.commission_type) {
        formData.append('commission_type', editForm.commission_type);
      }
      
      if (editForm.commission_type === 'percentage' && editForm.commission_percentage) {
        formData.append('commission_percentage', editForm.commission_percentage.toString());
      }
      
      if (editForm.commission_type === 'fixed' && editForm.commission_fixed) {
        formData.append('commission_fixed', editForm.commission_fixed.toString().replace(/,/g, ''));
      }
      
      if (editForm.agency_name) {
        formData.append('agency_name', editForm.agency_name.trim());
      }
      
      if (editForm.license_number) {
        formData.append('license_number', editForm.license_number.trim());
      }
    } else if (isWantedListing) {
      formData.append('ad_type', 'wanted');
      formData.append('is_wanted', '1');
    } else {
      formData.append('ad_type', editForm.ad_type || selectedListing.ad_type || 'sale');
    }
    
    // Car specific fields
    if (editForm.property_type === 'car') {
      if (!editForm.make || !editForm.model || !editForm.year) {
        throw new Error('Please fill in car make, model, and year');
      }
      formData.append('make', editForm.make.trim());
      formData.append('model', editForm.model.trim());
      formData.append('year', editForm.year.toString());
      if (editForm.mileage) formData.append('mileage', editForm.mileage.toString().replace(/,/g, ''));
      formData.append('fuel_type', editForm.fuel_type);
      formData.append('transmission', editForm.transmission);
    } 
    // House specific fields
    else if (editForm.property_type === 'house') {
      formData.append('house_type', editForm.house_type || editForm.property_type);
      if (editForm.bedrooms) formData.append('bedrooms', editForm.bedrooms.toString());
      if (editForm.bathrooms) formData.append('bathrooms', editForm.bathrooms.toString());
      if (editForm.area) formData.append('area', editForm.area.toString().replace(/,/g, ''));
      if (editForm.address) formData.append('address', editForm.address.trim());
      if (editForm.floor_number) formData.append('floor_number', editForm.floor_number);
      if (editForm.total_floors) formData.append('total_floors', editForm.total_floors);
      formData.append('furnished', editForm.furnished ? '1' : '0');
    } 
    // Others specific fields
    else if (editForm.property_type === 'others') {
      if (!editForm.title) {
        throw new Error('Please enter a title');
      }
      formData.append('title', editForm.title.trim());
      formData.append('main_category', editForm.main_category || '');
      formData.append('sub_category', editForm.sub_category || '');
    }
    
    // Handle removed images
    if (editForm.removedImages && editForm.removedImages.length > 0) {
      const removedFilenames = editForm.removedImages
        .map(img => img.filename)
        .filter(filename => filename && typeof filename === 'string');
      
      if (removedFilenames.length > 0) {
        formData.append('removed_images', JSON.stringify(removedFilenames));
      }
    }
    
    // Handle new images
    if (editForm.newImages && editForm.newImages.length > 0) {
      editForm.newImages.forEach((image) => {
        if (image instanceof File) {
          formData.append('photos[]', image);
        }
      });
    }
    
    const response = await fetch('https://berariw.negattech.com/api/update_listing.php', {
      method: 'POST',
      body: formData,
      mode: 'cors',
    });
    
    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (parseError) {
      console.error('Failed to parse response:', text);
      throw new Error('Server returned an invalid response');
    }
    
    if (!data.success) {
      throw new Error(data.message || 'Failed to update listing');
    }
    
    // Clean up blob URLs
    if (editForm.existingImages) {
      editForm.existingImages.forEach(image => {
        if (image.isNew && image.preview && image.preview.startsWith('blob:')) {
          URL.revokeObjectURL(image.preview);
        }
      });
    }
    
    // Update local state
    setUserListings(prevListings => 
      prevListings.map(listing => {
        if (listing.id === selectedListing.id) {
          const remainingImages = editForm.existingImages
            .filter(img => !editForm.removedImages.some(removed => removed.filename === img.filename))
            .filter(img => !img.isNew)
            .map(img => img.filename);
          
          const allImages = [...remainingImages];
          if (data.uploaded_images && Array.isArray(data.uploaded_images)) {
            allImages.push(...data.uploaded_images);
          }
          
          const filteredImages = allImages.filter(filename => filename && !shouldFilterImage(filename));
          
          const updatedListing = {
            ...listing,
            price: parseFloat(editForm.price),
            location: editForm.location,
            description: editForm.description || '',
            seller_type: editForm.seller_type || 'owner',
            photos: filteredImages,
            updated_at: new Date().toISOString(),
            // NEW: Commission fields
            commission_type: editForm.commission_type || '',
            commission_percentage: editForm.commission_percentage || '',
            commission_fixed: editForm.commission_fixed || '',
            agency_name: editForm.agency_name || '',
            license_number: editForm.license_number || '',
            is_agent_sale: isAgentSaleListing ? 1 : 0,
            is_wanted: isWantedListing ? 1 : 0,
            ad_type: isAgentSaleListing ? 'agent-sale' : (isWantedListing ? 'wanted' : (editForm.ad_type || listing.ad_type || 'sale'))
          };
          
          // Car specific fields
          if (editForm.property_type === 'car') {
            updatedListing.make = editForm.make;
            updatedListing.model = editForm.model;
            updatedListing.year = editForm.year;
            updatedListing.mileage = editForm.mileage || null;
            updatedListing.fuel_type = editForm.fuel_type;
            updatedListing.transmission = editForm.transmission;
          } 
          // House specific fields
          else if (editForm.property_type === 'house') {
            updatedListing.house_type = editForm.house_type || editForm.property_type;
            updatedListing.bedrooms = editForm.bedrooms || null;
            updatedListing.bathrooms = editForm.bathrooms || null;
            updatedListing.area = editForm.area || null;
            updatedListing.address = editForm.address || null;
            updatedListing.floor_number = editForm.floor_number || null;
            updatedListing.total_floors = editForm.total_floors || null;
            updatedListing.furnished = editForm.furnished || false;
          } 
          // Others specific fields
          else if (editForm.property_type === 'others') {
            updatedListing.title = editForm.title;
            updatedListing.main_category = editForm.main_category || '';
            updatedListing.sub_category = editForm.sub_category || '';
          }
          
          return updatedListing;
        }
        return listing;
      })
    );
    
    handleCloseEditModal();
    
    let successMessage = '✅ Listing updated successfully!';
    if (editForm.property_type === 'car') successMessage = '✅ Car updated successfully!';
    else if (editForm.property_type === 'house') successMessage = '✅ Property updated successfully!';
    else if (editForm.property_type === 'others') successMessage = '✅ Item updated successfully!';
    
    setMessage({ type: 'success', text: successMessage });
    
    setTimeout(() => {
      fetchUserData();
    }, 1000);
    
  } catch (error) {
    console.error('Update listing error:', error);
    setMessage({ 
      type: 'error', 
      text: error.message || 'Failed to update listing. Please try again.' 
    });
  } finally {
    setUploadingImages(false);
  }
};

// Delete listing - FIXED for 'others'
export const handleDeleteListing = async (
  selectedListing,
  accountApiRequest,
  isCar,
  isHouse,
  isOthers,
  setUserListings,
  handleCloseDeleteModal,
  setMessage
) => {
  try {
    setMessage({ type: '', text: '' });
    
    let propertyType = 'car';
    if (isHouse(selectedListing)) {
      propertyType = 'house';
    } else if (isOthers(selectedListing)) {
      propertyType = 'other'; // IMPORTANT: Use 'other' not 'others' for delete API
    }
    
    console.log('Deleting listing with property_type:', propertyType);
    
    const data = await accountApiRequest('delete_listing.php', {
      method: 'POST',
      body: JSON.stringify({
        listing_id: selectedListing.id,
        property_type: propertyType
      })
    });

    setUserListings(prevListings => prevListings.filter(listing => listing.id !== selectedListing.id));
    handleCloseDeleteModal();
    
    let successMessage = 'Listing deleted successfully!';
    if (isCar(selectedListing)) successMessage = 'Car deleted successfully!';
    else if (isHouse(selectedListing)) successMessage = 'Property deleted successfully!';
    else if (isOthers(selectedListing)) successMessage = 'Item deleted successfully!';
    
    setMessage({ type: 'success', text: successMessage });
    
  } catch (error) {
    console.error('Error deleting listing:', error);
    setMessage({ type: 'error', text: error.message });
  }
};