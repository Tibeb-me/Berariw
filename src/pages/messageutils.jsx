// messageutils.jsx - Utils & Constants Layer (Pure Functions)
// UPDATED with Shop Profile, Claimed Listings, and bilingual notifications support

export const API_BASE_URL = "https://berariw.negattech.com/api";
export const MESSAGES_ENDPOINT = "messages_api.php";
export const NOTIFICATIONS_ENDPOINT = "notifications_api.php";

// ==================== msg CSS Protection Utilities ====================
export const msgCSSProtection = {
  sendProtectionRequest: (elementId, className) => {
    if (typeof window !== 'undefined') {
      window.postMessage({
        msg_type: 'css_protection_request',
        elementId,
        className,
        timestamp: Date.now()
      }, window.location.origin);
    }
  },
  
  sendProtectionConfirm: (elementId, className) => {
    if (typeof window !== 'undefined') {
      window.postMessage({
        msg_type: 'css_protection_confirm',
        elementId,
        className,
        timestamp: Date.now()
      }, window.location.origin);
    }
  },
  
  sendViolationReport: (element, className, property) => {
    if (typeof window !== 'undefined') {
      window.postMessage({
        msg_type: 'css_violation_report',
        element: element?.className || className,
        className,
        property,
        timestamp: Date.now()
      }, window.location.origin);
    }
  },
  
  onMessage: (callback) => {
    const handler = (event) => {
      if (event.data && event.data.msg_type && event.data.msg_type.startsWith('css_')) {
        callback(event.data);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }
};

// ==================== Formatting Functions ====================
export const formatTime = (dateString) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

export const formatDate = (dateString, language = 'en') => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return language === 'am' ? 'ዛሬ' : 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return language === 'am' ? 'ትናንት' : 'Yesterday';
    } else {
      return date.toLocaleDateString(language === 'am' ? 'am-ET' : 'en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
  } catch {
    return '';
  }
};

export const getStatusBadge = (status) => {
  switch(status) {
    case 'accepted': return 'status-accepted';
    case 'rejected': return 'status-rejected';
    case 'cancelled': return 'status-cancelled';
    case 'pending': return 'status-pending';
    default: return 'status-pending';
  }
};

// ==================== Notification Icons ====================
export const getNotificationIcon = (type) => {
  const iconMap = {
    // Removal notifications
    'car_removed': '🚗❌',
    'house_removed': '🏠❌',
    'other_removed': '📦❌',
    
    // Permanent deletion notifications
    'car_deleted': '🚗🗑️',
    'house_deleted': '🏠🗑️',
    'other_deleted': '📦🗑️',
    
    // Payment notifications
    'payment_verified': '✅💰',
    
    // Extension notifications
    'car_extended': '🚗⏱️',
    'house_extended': '🏠⏱️',
    'other_extended': '📦⏱️',
    
    // Expiration notifications
    'car_expired': '🚗⏰',
    'house_expired': '🏠⏰',
    'other_expired': '📦⏰',
    
    // Refund notifications
    'refund_processed': '💸',
    
    // Generic fallbacks
    'removed': '🚫',
    'warning': '⚠️',
    'info': 'ℹ️',
    'message': '💬',
    'request_accepted': '✅',
    'request_rejected': '❌',
    'new_request': '📩',
    
    // Default
    'default': '🔔'
  };
  
  return iconMap[type] || iconMap['default'];
};

// ==================== Format Bilingual Notification ====================
export const formatNotificationMessage = (message, language = 'en') => {
  if (!message) return '';
  
  // If message contains English and Amharic parts separated by "--------------------------------"
  if (message.includes('--------------------------------')) {
    const parts = message.split('--------------------------------');
    
    if (parts.length >= 2) {
      const englishPart = parts[0].trim();
      const amharicPart = parts[1].trim();
      
      return language === 'am' ? amharicPart : englishPart;
    }
  }
  
  // Check if message has both English and Amharic with double newlines
  if (message.includes('\n\n') && (message.includes('ብር') || message.includes('ሰላም') || message.includes('እቃ') || message.includes('ቤት') || message.includes('መኪና'))) {
    const parts = message.split('\n\n');
    
    if (parts.length >= 2) {
      const englishPart = parts[0];
      const amharicPart = parts[1];
      
      return language === 'am' ? amharicPart : englishPart;
    }
  }
  
  // Check if message contains Amharic script
  const amharicPattern = /[\u1200-\u137F]/;
  if (amharicPattern.test(message)) {
    if (language === 'am') {
      return message;
    } else {
      // Try to extract English part (before Amharic starts)
      const match = message.match(/^([\s\S]*?)(?=\u1200)/);
      if (match && match[1].trim()) {
        return match[1].trim();
      }
    }
  }
  
  return message;
};

// ==================== Get Notification Type Display Name ====================
export const getNotificationTypeName = (type, language = 'en') => {
  const typeMap = {
    'car_removed': { en: 'Car Removed', am: 'መኪና ተወስዷል' },
    'house_removed': { en: 'House Removed', am: 'ቤት ተወስዷል' },
    'other_removed': { en: 'Item Removed', am: 'እቃ ተወስዷል' },
    'car_deleted': { en: 'Car Deleted', am: 'መኪና ተሰርዟል' },
    'house_deleted': { en: 'House Deleted', am: 'ቤት ተሰርዟል' },
    'other_deleted': { en: 'Item Deleted', am: 'እቃ ተሰርዟል' },
    'payment_verified': { en: 'Payment Verified', am: 'ክፍያ ተረጋግጧል' },
    'car_extended': { en: 'Car Extended', am: 'መኪና ተራዝሟል' },
    'house_extended': { en: 'House Extended', am: 'ቤት ተራዝሟል' },
    'other_extended': { en: 'Item Extended', am: 'እቃ ተራዝሟል' },
    'car_expired': { en: 'Car Expired', am: 'መኪና ጊዜው አልፎበታል' },
    'house_expired': { en: 'House Expired', am: 'ቤት ጊዜው አልፎበታል' },
    'other_expired': { en: 'Item Expired', am: 'እቃ ጊዜው አልፎበታል' },
    'refund_processed': { en: 'Refund Processed', am: 'ገንዘብ ተመልሷል' }
  };
  
  if (typeMap[type]) {
    return typeMap[type][language] || typeMap[type]['en'];
  }
  
  return type?.replace(/_/g, ' ') || 'Notification';
};

// ==================== Get Listing Icon ====================
export const getListingIcon = (category) => {
  switch(category) {
    case 'cars': return '🚗';
    case 'houses': return '🏠';
    case 'others': return '📦';
    case 'shop_profile': return '🏢';
    default: return '📋';
  }
};

// ==================== Get Listing Title ====================
export const getListingTitle = (listing) => {
  if (!listing) return '';
  
  // Handle shop profile (claimed listing)
  if (listing.is_shop_profile || listing.category === 'shop_profile') {
    return listing.business_name || listing.agent_name || 'Agent Profile';
  }
  
  if (listing.category === 'houses') {
    return `${listing.make_or_type || listing.house_type || 'Property'} ${listing.bedrooms ? `(${listing.bedrooms} BR)` : ''}`;
  } else if (listing.category === 'cars') {
    return `${listing.make_or_type || ''} ${listing.model || ''} ${listing.year ? `(${listing.year})` : ''}`.trim();
  } else if (listing.category === 'others') {
    return listing.title || listing.sub_category || 'Item';
  }
  return 'Listing';
};

// ==================== Normalize Conversation (UPDATED with Shop Profile Support) ====================
export const normalizeConversation = (conversation, t = (key) => key) => {
  if (!conversation) return null;
  
  // Determine category - support shop_profile
  let category = conversation.category || 'cars';
  if (conversation.shop_profile_id || conversation.is_shop_profile === true || conversation.is_claimed === true) {
    category = 'shop_profile';
  } else if (conversation.house_id || conversation.house_type) {
    category = 'houses';
  } else if (conversation.others_id || conversation.title) {
    category = 'others';
  }
  
  // Format notification message if present
  let notificationMessage = conversation.message || conversation.last_message;
  let notificationTitle = conversation.notification_title || '';
  
  // For shop profiles, ensure we have the correct display name
  let displayName = conversation.listing_title || '';
  let conversationWith = conversation.conversation_with || '';
  
  if (category === 'shop_profile') {
    displayName = conversation.business_name || conversation.agent_name || conversation.make_or_type || 'Agent';
    conversationWith = conversation.agent_name || conversation.business_name || conversation.conversation_with || 'Agent';
  }
  
  return {
    id: conversation.id,
    car_request_id: conversation.id,
    car_id: conversation.car_id,
    house_id: conversation.house_id,
    others_id: conversation.others_id,
    shop_profile_id: conversation.shop_profile_id,
    buyer_id: conversation.buyer_id,
    seller_id: conversation.seller_id,
    listing_title: displayName || getListingDisplayName(conversation, t),
    listing_price: conversation.price,
    seller_name: conversation.seller_name,
    buyer_name: conversation.buyer_name,
    last_message: conversation.last_message || conversation.message,
    last_message_time: conversation.last_message_time || conversation.updated_at || conversation.created_at,
    updated_at: conversation.updated_at,
    created_at: conversation.created_at,
    initial_message: conversation.message,
    status: conversation.status,
    conversation_with: conversationWith || conversation.conversation_with,
    conversation_with_type: conversation.conversation_with_type || (category === 'shop_profile' ? 'agent' : 'seller'),
    conversation_with_id: conversation.conversation_with_id,
    unread_count: conversation.unread_count || 0,
    listing_photo: conversation.listing_photo || conversation.car_photo || conversation.profile_image,
    category: category,
    make_or_type: conversation.make_or_type || conversation.house_type || conversation.business_name,
    model: conversation.model,
    year: conversation.year,
    location: conversation.location,
    description: conversation.description,
    features: conversation.features,
    detailedInfoLoaded: conversation.detailedInfoLoaded || false,
    
    // Shop profile specific fields
    is_shop_profile: category === 'shop_profile',
    is_claimed: conversation.is_claimed || false,
    agent_id: conversation.agent_id,
    agent_name: conversation.agent_name || conversation.seller_name,
    business_name: conversation.business_name,
    profile_image: conversation.profile_image,
    
    // Admin/Notification specific fields
    is_admin_conversation: conversation.is_admin_conversation || false,
    notification_type: conversation.notification_type,
    notification_title: conversation.notification_title,
    notification_icon: conversation.notification_type ? getNotificationIcon(conversation.notification_type) : null,
    sender_name: conversation.sender_name,
    sort_timestamp: new Date(conversation.last_message_time || conversation.updated_at || conversation.created_at).getTime(),
    
    // Store raw message for bilingual formatting
    raw_message: notificationMessage,
    
    // Others specific fields
    title: conversation.title,
    main_category: conversation.main_category,
    sub_category: conversation.sub_category
  };
};

// ==================== Get Listing Display Name (UPDATED) ====================
export const getListingDisplayName = (conversation, t = (key) => key) => {
  if (!conversation) return t('listing', 'Listing');
  
  if (conversation.is_admin_conversation) {
    if (conversation.notification_title) {
      return conversation.notification_title;
    }
    if (conversation.notification_type) {
      return getNotificationTypeName(conversation.notification_type, 'en');
    }
    return conversation.listing_title || t('adminNotification', 'Admin Notification');
  }
  
  // Handle shop profile
  if (conversation.shop_profile_id || conversation.is_shop_profile || conversation.is_claimed) {
    return conversation.business_name || conversation.agent_name || conversation.make_or_type || t('agent', 'Agent');
  }
  
  // Determine category
  let category = conversation.category || 'cars';
  if (conversation.house_id || conversation.house_type) {
    category = 'houses';
  } else if (conversation.others_id || conversation.title) {
    category = 'others';
  }
  
  if (category === 'houses') {
    const houseType = conversation.make_or_type || conversation.house_type || t('house', 'House');
    const location = conversation.location ? ` in ${conversation.location}` : '';
    return `${houseType}${location}`;
  } else if (category === 'others') {
    return conversation.title || conversation.sub_category || t('item', 'Item');
  } else {
    // Cars
    const make = conversation.make_or_type || t('car', 'Car');
    const model = conversation.model ? ` ${conversation.model}` : '';
    const year = conversation.year ? ` (${conversation.year})` : '';
    return `${make}${model}${year}`;
  }
};

// ==================== Get Listing Image (UPDATED) ====================
export const getListingImage = (conversation) => {
  if (!conversation || conversation.is_admin_conversation) return null;
  
  let photoUrl = conversation.listing_photo || conversation.car_photo;
  
  // For shop profiles, use profile image if available
  if (conversation.is_shop_profile && !photoUrl) {
    photoUrl = conversation.profile_image;
  }
  
  if (!photoUrl) return null;
  
  if (photoUrl.startsWith('http')) return photoUrl;
  
  const cleanUrl = photoUrl.startsWith('/') ? photoUrl.substring(1) : photoUrl;
  
  if (cleanUrl.includes('uploads/')) {
    return `https://berariw.negattech.com/${cleanUrl}`;
  }
  
  return `https://berariw.negattech.com/uploads/${cleanUrl}`;
};

// ==================== User/Conversation Helpers ====================
export const shouldUserSendMessage = (userId, conversation) => {
  if (!userId || !conversation) return false;
  
  const userIdNum = parseInt(userId);
  const buyerId = parseInt(conversation.buyer_id);
  const sellerId = parseInt(conversation.seller_id);
  
  return userIdNum === buyerId || userIdNum === sellerId;
};

export const getReceiverId = (userId, conversation) => {
  if (!userId || !conversation) return null;
  
  const userIdNum = parseInt(userId);
  const buyerId = parseInt(conversation.buyer_id);
  const sellerId = parseInt(conversation.seller_id);
  
  if (userIdNum === buyerId) return sellerId;
  if (userIdNum === sellerId) return buyerId;
  return null;
};

export const getCounterpartyName = (conversation, userId) => {
  if (!conversation || !userId) return '';
  
  if (conversation.is_admin_conversation) {
    return conversation.sender_name || 'ADMIN';
  }
  
  // For shop profiles, show the agent name
  if (conversation.is_shop_profile) {
    return conversation.agent_name || conversation.business_name || conversation.seller_name || 'Agent';
  }
  
  const userIdNum = parseInt(userId);
  
  if (userIdNum === conversation.buyer_id) {
    return conversation.seller_name || 'Seller';
  }
  
  return conversation.buyer_name || 'Buyer';
};

export const isUserSeller = (userId, conversation) => {
  if (!conversation) return false;
  
  // For shop profiles, the seller is the agent
  if (conversation.is_shop_profile) {
    return parseInt(userId) === parseInt(conversation.seller_id);
  }
  
  return parseInt(userId) === parseInt(conversation?.seller_id);
};

export const isUserBuyer = (userId, conversation) => {
  return parseInt(userId) === parseInt(conversation?.buyer_id);
};

// ==================== Debug Helper ====================
export const logDebug = (message, data = null) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Messages Debug] ${message}`, data || '');
  }
};

// ==================== Sort Conversations ====================
export const sortConversationsByTime = (conversations) => {
  return [...conversations].sort((a, b) => {
    const timeA = a.last_message_time || a.created_at || a.updated_at;
    const timeB = b.last_message_time || b.created_at || b.updated_at;
    
    if (!timeA && !timeB) return 0;
    if (!timeA) return 1;
    if (!timeB) return -1;
    
    const timestampA = new Date(timeA).getTime();
    const timestampB = new Date(timeB).getTime();
    
    return timestampB - timestampA;
  });
};

// ==================== Create Temp Messages ====================
export const createTempMessage = (userId, conversationId, messageText, receiverId) => ({
  id: `temp_${Date.now()}`,
  sender_id: userId,
  receiver_id: receiverId,
  car_request_id: conversationId,
  message: messageText,
  message_type: 'message',
  status: 'unread',
  created_at: new Date().toISOString(),
  sender_name: 'You',
  is_current_user: true
});

export const createAdminTempMessage = (userId, conversationId, messageText, username = 'You') => ({
  id: `temp_${Date.now()}`,
  conversation_id: conversationId,
  sender_id: userId,
  message: messageText,
  is_read: true,
  created_at: new Date().toISOString(),
  sender_name: username,
  is_current_user: true,
  is_reply: true
});

// ==================== Check if Conversation is Shop Profile ====================
export const isShopProfileConversation = (conversation) => {
  if (!conversation) return false;
  return conversation.is_shop_profile === true || 
         conversation.category === 'shop_profile' || 
         conversation.shop_profile_id !== null ||
         conversation.is_claimed === true;
};

// ==================== Get Conversation Display Title ====================
export const getConversationDisplayTitle = (conversation, t = (key) => key) => {
  if (!conversation) return t('conversation', 'Conversation');
  
  if (isShopProfileConversation(conversation)) {
    return conversation.business_name || conversation.agent_name || conversation.make_or_type || t('agent', 'Agent');
  }
  
  return conversation.listing_title || getListingDisplayName(conversation, t);
};