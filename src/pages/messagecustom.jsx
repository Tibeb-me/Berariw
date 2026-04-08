// messagecustom.jsx - UPDATED with bilingual notifications and shop profile support

import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  API_BASE_URL, MESSAGES_ENDPOINT, NOTIFICATIONS_ENDPOINT,
  normalizeConversation, getReceiverId, createTempMessage, 
  createAdminTempMessage, logDebug, sortConversationsByTime,
  getListingIcon, getListingTitle, getNotificationIcon,
  formatNotificationMessage, getNotificationTypeName, msgCSSProtection
} from "./messageutils";

// ==================== msg CSS Protection Hook ====================
export const useMsgCSSProtection = (elementId, className) => {
  useEffect(() => {
    if (elementId && className) {
      msgCSSProtection.sendProtectionRequest(elementId, className);
      
      const unsubscribe = msgCSSProtection.onMessage((msg) => {
        if (msg.msg_type === 'css_protection_confirm' && msg.className === className) {
          logDebug('CSS protection confirmed for:', className);
        } else if (msg.msg_type === 'css_violation_report') {
          console.warn('[CSS Protection] Violation:', msg);
        }
      });
      
      return unsubscribe;
    }
  }, [elementId, className]);
};

// ==================== API Hook ====================
export const useApiRequest = () => {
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
      } catch (jsonError) {
        console.error('Failed to parse JSON:', responseText.substring(0, 500));
        throw new Error(`Server returned non-JSON response. Status: ${response.status}`);
      }
      
      return data;
    } catch (error) {
      console.error(`API Error (${endpoint}):`, error);
      throw error;
    }
  }, []);

  return apiRequest;
};

// ==================== Translation Hook ====================
export const useTranslations = () => {
  const [language, setLanguage] = useState('en');
  const [translations, setTranslations] = useState({});
  const [loadingTranslations, setLoadingTranslations] = useState(false);

  const loadTranslations = useCallback(async (lang) => {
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
      } catch {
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
  }, []);

  const t = useCallback((key, defaultValue = '') => {
    if (loadingTranslations) {
      return defaultValue || key;
    }
    
    if (translations[key]) {
      return translations[key];
    }
    
    return defaultValue || key;
  }, [translations, loadingTranslations]);

  useEffect(() => {
    const savedLanguage = localStorage.getItem('preferredLanguage') || 'en';
    setLanguage(savedLanguage);
    loadTranslations(savedLanguage);
  }, [loadTranslations]);

  return { language, t, loadingTranslations, loadTranslations };
};

// ==================== Unread Counts Hook ====================
export const useUnreadCounts = (user, apiRequest, t) => {
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [unreadSupportCount, setUnreadSupportCount] = useState(0);
  const [isLoadingUnreadCount, setIsLoadingUnreadCount] = useState(false);

  const fetchAllUnreadCounts = useCallback(async () => {
    if (!user) {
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
        messagesData.status === 'fulfilled' && messagesData.value.success 
          ? (messagesData.value.unread_count || 0) 
          : 0
      );

      setUnreadNotificationsCount(
        notificationsData.status === 'fulfilled' && notificationsData.value.success 
          ? (notificationsData.value.unread_count || 0) 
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
      setUnreadNotificationsCount(0);
      setUnreadSupportCount(0);
    } finally {
      setIsLoadingUnreadCount(false);
    }
  }, [user, apiRequest]);

  return {
    unreadMessagesCount,
    unreadNotificationsCount,
    unreadSupportCount,
    isLoadingUnreadCount,
    fetchAllUnreadCounts
  };
};

// ==================== Conversations Hook ====================
export const useConversations = (user, apiRequest, t) => {
  const [conversations, setConversations] = useState([]);
  const [adminConversations, setAdminConversations] = useState([]);
  const [adminUnreadCount, setAdminUnreadCount] = useState(0);
  const navigate = useNavigate();

  const fetchConversations = useCallback(async () => {
    if (!user) {
      navigate('/login');
      return [];
    }

    try {
      const data = await apiRequest(`${MESSAGES_ENDPOINT}?user_id=${user.id}`);

      if (data.success) {
        const conversationsData = (data.conversations || []).map(conv => normalizeConversation(conv, t));
        setConversations(conversationsData);
        return conversationsData;
      } else {
        setConversations([]);
        return [];
      }
    } catch (err) {
      console.error("Error fetching conversations:", err);
      setConversations([]);
      return [];
    }
  }, [user, apiRequest, t, navigate]);

  const fetchAdminConversations = useCallback(async () => {
    if (!user) return;
    
    try {
      const data = await apiRequest(`${NOTIFICATIONS_ENDPOINT}?action=get_notifications&user_id=${user.id}`);
      
      if (data && data.success && data.notifications) {
        const formattedConversations = data.notifications.map(notification => {
          const icon = getNotificationIcon(notification.type);
          const rawMessage = notification.message;
          
          return {
            id: `admin_${notification.id}`,
            notification_id: notification.id,
            listing_id: null,
            buyer_id: user.id,
            seller_id: 0,
            listing_title: notification.title || getNotificationTypeName(notification.type, 'en'),
            listing_price: null,
            seller_name: 'ADMIN',
            buyer_name: user.username || user.name || 'User',
            last_message: rawMessage,
            last_message_time: notification.created_at,
            updated_at: notification.created_at,
            created_at: notification.created_at,
            status: 'active',
            conversation_with: 'ADMIN',
            conversation_with_type: 'admin',
            conversation_with_id: 0,
            unread_count: notification.is_read ? 0 : 1,
            category: 'admin',
            listing_photo: null,
            is_admin_conversation: true,
            notification_type: notification.type,
            notification_title: notification.title,
            notification_icon: icon,
            sender_name: notification.sender_name || 'ADMIN',
            sort_timestamp: new Date(notification.created_at).getTime(),
            raw_message: rawMessage
          };
        });
        
        setAdminConversations(formattedConversations);
        
        const unread = formattedConversations.reduce((total, conv) => total + (conv.unread_count || 0), 0);
        setAdminUnreadCount(unread);
      }
    } catch (error) {
      console.error('Error fetching admin conversations:', error);
    }
  }, [user, apiRequest, t]);

  const markAdminNotificationAsRead = useCallback(async (notificationId) => {
    try {
      const data = await apiRequest(`${NOTIFICATIONS_ENDPOINT}?action=mark_as_read&notification_id=${notificationId}&user_id=${user.id}`);
      
      if (data.success) {
        setAdminConversations(prev => 
          prev.map(conv => 
            conv.notification_id === notificationId 
              ? { ...conv, unread_count: 0 } 
              : conv
          )
        );
        
        setAdminUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking admin notification as read:', error);
    }
  }, [user, apiRequest]);

  return {
    conversations,
    setConversations,
    adminConversations,
    setAdminConversations,
    adminUnreadCount,
    setAdminUnreadCount,
    fetchConversations,
    fetchAdminConversations,
    markAdminNotificationAsRead
  };
};

// ==================== Messages Hook ====================
export const useMessages = (user, apiRequest, t) => {
  const [messages, setMessages] = useState([]);
  const [adminMessages, setAdminMessages] = useState([]);
  const messageCacheRef = useRef({});
  const messagesEndRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchMessages = useCallback(async (conversationId) => {
    if (!conversationId || !user) {
      logDebug('Cannot fetch messages - missing conversationId or user:', { conversationId, user });
      return;
    }
    
    const now = Date.now();
    const cacheKey = `messages_${conversationId}`;
    const cached = messageCacheRef.current[cacheKey];
    
    if (cached && (now - cached.timestamp < 5000)) {
      logDebug('Using cached messages for conversation:', conversationId);
      return;
    }
    
    try {
      logDebug(`Fetching messages for conversation ID: ${conversationId}`);
      
      const data = await apiRequest(`${MESSAGES_ENDPOINT}?user_id=${user.id}&car_request_id=${conversationId}`);
      
      if (!mountedRef.current) return;
      
      if (data.success) {
        const messagesData = data.messages || [];
        
        const fixedMessages = messagesData.map(msg => ({
          ...msg,
          is_current_user: parseInt(msg.sender_id) === parseInt(user.id)
        }));
        
        setMessages(fixedMessages);
        
        messageCacheRef.current[cacheKey] = {
          messages: fixedMessages,
          timestamp: now
        };
        
        scrollToBottom();
        return fixedMessages;
      } else {
        logDebug('No messages or API error:', data.message);
        setMessages([]);
        return [];
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
      if (mountedRef.current) {
        setMessages([]);
      }
      return [];
    }
  }, [user, apiRequest]);

  const fetchAdminMessages = useCallback(async (conversationId) => {
    if (!user || !conversationId) return;
    
    try {
      const data = await apiRequest(`${NOTIFICATIONS_ENDPOINT}?action=get_notifications&user_id=${user.id}`);
      
      if (!mountedRef.current) return;
      
      if (data && data.success && data.notifications) {
        const notificationId = conversationId.replace('admin_', '');
        const notification = data.notifications.find(n => 
          `admin_${n.id}` === conversationId || n.id.toString() === notificationId
        );
        
        if (notification) {
          const icon = getNotificationIcon(notification.type);
          
          const formattedMessages = [
            {
              id: notification.id,
              conversation_id: conversationId,
              sender_id: 0,
              message: notification.message,
              is_read: notification.is_read,
              created_at: notification.created_at,
              sender_name: notification.sender_name || 'ADMIN',
              is_current_user: false,
              notification_type: notification.type,
              notification_title: notification.title,
              notification_icon: icon,
              raw_message: notification.message
            }
          ];
          
          setAdminMessages(formattedMessages);
          scrollToBottom();
          return formattedMessages;
        }
      }
    } catch (error) {
      console.error('Error fetching admin messages:', error);
    }
  }, [user, apiRequest]);

  const markMessagesAsRead = useCallback(async (conversationId) => {
    if (!conversationId || !user) return;
    
    try {
      const data = await apiRequest(MESSAGES_ENDPOINT, {
        method: "POST",
        body: JSON.stringify({
          action: "mark_conversation_as_read",
          car_request_id: conversationId,
          user_id: user.id
        })
      });
      
      if (data.success) {
        logDebug(`Marked messages as read for conversation ${conversationId}`);
      }
    } catch (err) {
      console.error("Error marking messages as read:", err);
    }
  }, [user, apiRequest]);

  const sendMessage = useCallback(async (selectedConversation, messageText) => {
    if (!messageText.trim() || !selectedConversation || !user) {
      logDebug('Cannot send message - validation failed');
      return { success: false, error: 'validation_failed' };
    }

    try {
      const userId = parseInt(user.id);
      const buyerId = parseInt(selectedConversation.buyer_id);
      const sellerId = parseInt(selectedConversation.seller_id);
      
      let receiverId;
      if (userId === buyerId) {
        receiverId = sellerId;
      } else if (userId === sellerId) {
        receiverId = buyerId;
      } else {
        return { success: false, error: 'not_part_of_conversation' };
      }
      
      if (userId === receiverId) {
        return { success: false, error: 'self_message' };
      }

      const messageData = {
        action: "send_message",
        sender_id: userId,
        receiver_id: receiverId,
        car_request_id: parseInt(selectedConversation.id),
        message: messageText.trim()
      };

      const data = await apiRequest(MESSAGES_ENDPOINT, {
        method: "POST",
        body: JSON.stringify(messageData)
      });

      if (data.success) {
        logDebug('Message sent successfully:', data);
        
        const tempMessage = createTempMessage(
          user.id, 
          selectedConversation.id, 
          messageText.trim(), 
          receiverId
        );
        
        if (data.created_at) {
          tempMessage.created_at = data.created_at;
        }
        if (data.message_id) {
          tempMessage.id = data.message_id;
        }
        
        const cacheKey = `messages_${selectedConversation.id}`;
        delete messageCacheRef.current[cacheKey];
        
        return { 
          success: true, 
          message: tempMessage,
          data 
        };
      } else {
        return { 
          success: false, 
          error: data.message || data.error || 'failed_to_send' 
        };
      }
    } catch (err) {
      console.error("Error sending message:", err);
      return { success: false, error: err.message };
    }
  }, [user, apiRequest]);

  const sendAdminReply = useCallback(async (notificationId, messageText) => {
    if (!user || !notificationId || !messageText.trim()) {
      return { success: false, error: 'validation_failed' };
    }
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const tempMessage = createAdminTempMessage(
        user.id,
        `admin_${notificationId}`,
        messageText.trim(),
        user.username || user.name || 'You'
      );
      
      return { 
        success: true, 
        message: tempMessage 
      };
    } catch (error) {
      console.error('Error sending admin reply:', error);
      return { success: false, error: error.message };
    }
  }, [user]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  }, []);

  const clearMessageCache = useCallback((conversationId) => {
    if (conversationId) {
      const cacheKey = `messages_${conversationId}`;
      delete messageCacheRef.current[cacheKey];
    } else {
      messageCacheRef.current = {};
    }
  }, []);

  return {
    messages,
    setMessages,
    adminMessages,
    setAdminMessages,
    messagesEndRef,
    fetchMessages,
    fetchAdminMessages,
    markMessagesAsRead,
    sendMessage,
    sendAdminReply,
    scrollToBottom,
    clearMessageCache
  };
};

// ==================== Request Status Hook ====================
export const useRequestStatus = (user, apiRequest, t) => {
  const updateRequestStatus = useCallback(async (selectedConversation, status) => {
    if (!selectedConversation || !user || selectedConversation.is_admin_conversation) {
      return { success: false, error: 'invalid_conversation' };
    }

    try {
      logDebug(`Updating request status to: ${status}`);
      
      const updateData = {
        action: "update_request_status",
        car_request_id: selectedConversation.id,
        status: status,
        user_id: user.id
      };

      const data = await apiRequest(MESSAGES_ENDPOINT, {
        method: "PUT",
        body: JSON.stringify(updateData)
      });

      if (data.success) {
        return { success: true, status };
      } else {
        return { 
          success: false, 
          error: data.message || data.error || 'failed_to_update' 
        };
      }
    } catch (err) {
      console.error("Error updating request status:", err);
      return { success: false, error: err.message };
    }
  }, [user, apiRequest]);

  return { updateRequestStatus };
};

// ==================== New Conversation Hook (UPDATED with Shop Profile Support) ====================
export const useNewConversation = (user, apiRequest, t) => {
  const createNewConversation = useCallback(async (listingId, ownerId, messageText, category, listingInfo) => {
    if (!user || !listingId || !messageText.trim()) {
      return { success: false, error: 'validation_failed' };
    }

    // Determine the actual receiver based on whether this is a claimed listing
    let actualReceiverId = ownerId;
    let isClaimedListing = false;
    let shopProfileId = null;
    
    // Check if this is a claimed listing (agent sale)
    if (listingInfo && (listingInfo.is_claimed === true || listingInfo.ad_type === 'agent-sale')) {
      isClaimedListing = true;
      // For claimed listings, the receiver should be the agent, not the listing owner
      if (listingInfo.agent_id) {
        actualReceiverId = listingInfo.agent_id;
      }
      // Get the shop_profile_id if available (this is the agent's profile ID)
      if (listingInfo.shop_profile_id) {
        shopProfileId = listingInfo.shop_profile_id;
      }
    }
    
    // Check if user is trying to message themselves
    if (user.id === parseInt(actualReceiverId)) {
      return { success: false, error: 'self_message' };
    }

    try {
      // Prepare the message data based on category
      const messageData = {
        action: "create_request",
        buyer_id: user.id,
        message: messageText.trim()
      };

      // Handle claimed listings (shop profile) differently
      if (isClaimedListing) {
        // For claimed listings, we need to create a request with the agent
        // Use seller_id to specify the agent directly
        messageData.seller_id = parseInt(actualReceiverId);
        
        // If we have a shop_profile_id, include it
        if (shopProfileId) {
          messageData.shop_profile_id = shopProfileId;
        }
        
        // Also include the original listing info
        if (category === 'cars') {
          messageData.car_id = parseInt(listingId);
        } else if (category === 'houses') {
          messageData.house_id = parseInt(listingId);
        } else if (category === 'others') {
          messageData.others_id = parseInt(listingId);
        }
      } else {
        // Regular listing (not claimed)
        if (category === 'houses') {
          messageData.house_id = parseInt(listingId);
        } else if (category === 'others') {
          messageData.others_id = parseInt(listingId);
        } else {
          messageData.car_id = parseInt(listingId);
        }
      }

      const data = await apiRequest(MESSAGES_ENDPOINT, {
        method: "POST",
        body: JSON.stringify(messageData)
      });

      if (data.success) {
        logDebug('New conversation created:', data);
        
        // Determine the correct seller name for display
        let sellerName = data.seller_name;
        if (isClaimedListing && listingInfo?.agent_name) {
          sellerName = listingInfo.agent_name;
        } else if (!sellerName) {
          sellerName = t('seller', 'Seller');
        }
        
        const newConversation = normalizeConversation({
          id: data.car_request_id,
          car_id: category === 'cars' ? parseInt(listingId) : null,
          house_id: category === 'houses' ? parseInt(listingId) : null,
          others_id: category === 'others' ? parseInt(listingId) : null,
          shop_profile_id: shopProfileId || null,
          buyer_id: user.id,
          seller_id: data.seller_id || parseInt(actualReceiverId),
          price: listingInfo?.price,
          seller_name: sellerName,
          buyer_name: user.name || user.username || t('buyer', 'Buyer'),
          last_message: messageText.trim(),
          last_message_time: data.created_at || new Date().toISOString(),
          created_at: data.created_at || new Date().toISOString(),
          updated_at: data.created_at || new Date().toISOString(),
          status: 'pending',
          conversation_with: sellerName,
          conversation_with_type: isClaimedListing ? 'agent' : 'seller',
          conversation_with_id: data.seller_id || parseInt(actualReceiverId),
          listing_photo: data.listing_photo || listingInfo?.photos?.[0] || listingInfo?.profile_image || null,
          category: isClaimedListing ? 'shop_profile' : category,
          make_or_type: isClaimedListing ? (listingInfo?.business_name || listingInfo?.agent_name || 'Agent') : (listingInfo?.make_or_type || listingInfo?.title),
          model: listingInfo?.model || '',
          year: listingInfo?.year || '',
          location: listingInfo?.location || '',
          title: listingInfo?.title || '',
          main_category: listingInfo?.main_category || '',
          sub_category: listingInfo?.sub_category || '',
          is_shop_profile: isClaimedListing,
          is_claimed: isClaimedListing
        }, t);
        
        return { 
          success: true, 
          conversation: newConversation,
          car_request_id: data.car_request_id
        };
      } else {
        return { 
          success: false, 
          error: data.message || data.error || 'failed_to_send' 
        };
      }
    } catch (err) {
      console.error("Error creating conversation:", err);
      return { success: false, error: err.message };
    }
  }, [user, apiRequest, t]);

  return { createNewConversation };
};

// ==================== Listing Details Hook ====================
export const useListingDetails = (user, apiRequest, t) => {
  const [selectedListingDetails, setSelectedListingDetails] = useState(null);
  const [counterpartyInfo, setCounterpartyInfo] = useState(null);
  const [loadingPhone, setLoadingPhone] = useState(false);

  const fetchCounterpartyInfo = useCallback(async (conversation) => {
    if (!conversation || !user || conversation.is_admin_conversation) {
      return null;
    }
    
    try {
      setLoadingPhone(true);
      
      const counterpartyId = user.id === conversation.buyer_id 
        ? conversation.seller_id 
        : conversation.buyer_id;
      
      const data = await apiRequest(`users_api.php?action=get_user&user_id=${counterpartyId}`);
      
      if (data.success && data.user) {
        const userInfo = data.user;
        const info = {
          id: userInfo.id,
          name: userInfo.username || userInfo.name || conversation.conversation_with,
          email: userInfo.email || 'Not available',
          phone: userInfo.phone || userInfo.mobile || null
        };
        setCounterpartyInfo(info);
        return info;
      } else {
        const info = {
          id: counterpartyId,
          name: conversation.conversation_with || 'User',
          email: 'Not available',
          phone: null
        };
        setCounterpartyInfo(info);
        return info;
      }
    } catch (err) {
      console.error('Error fetching counterparty info:', err);
      setCounterpartyInfo(null);
      return null;
    } finally {
      setLoadingPhone(false);
    }
  }, [user, apiRequest]);

  const fetchListingDetails = useCallback(async (conversation) => {
    if (!conversation || conversation.is_admin_conversation) {
      return null;
    }
    
    if (conversation.detailedInfoLoaded) {
      return conversation;
    }
    
    try {
      let endpoint;
      let listingId = null;
      
      if (conversation.category === 'houses') {
        listingId = conversation.house_id || conversation.car_id;
        endpoint = `houses_api.php?action=get_house&house_id=${listingId}`;
      } else if (conversation.category === 'others') {
        listingId = conversation.others_id || conversation.car_id;
        endpoint = `others.php?action=get_by_id&id=${listingId}`;
      } else {
        listingId = conversation.car_id;
        endpoint = `cars.php?id=${listingId}`;
      }
      
      if (!listingId) return conversation;
      
      const data = await apiRequest(endpoint);
      
      if (data.success) {
        let listingData;
        if (conversation.category === 'houses') {
          listingData = data.house || data.houses?.[0];
        } else if (conversation.category === 'others') {
          listingData = data.item || data.others?.[0];
        } else {
          listingData = data.cars?.[0];
        }
        
        if (listingData) {
          return {
            ...conversation,
            detailedInfoLoaded: true,
            description: listingData.description || conversation.description,
            features: listingData.features || listingData.amenities || conversation.features,
            bedrooms: listingData.bedrooms || conversation.bedrooms,
            bathrooms: listingData.bathrooms || conversation.bathrooms,
            area: listingData.area || conversation.area,
            make_or_type: listingData.make || listingData.type || listingData.house_type || conversation.make_or_type,
            model: listingData.model || conversation.model,
            year: listingData.year || conversation.year,
            location: listingData.location || conversation.location,
            listing_photo: listingData.photos?.[0] || listingData.photo || conversation.listing_photo,
            listing_price: listingData.price || conversation.listing_price,
            title: listingData.title || conversation.title,
            main_category: listingData.main_category || conversation.main_category,
            sub_category: listingData.sub_category || conversation.sub_category
          };
        }
      }
      return conversation;
    } catch (err) {
      console.error('Error fetching listing details:', err);
      return conversation;
    }
  }, [apiRequest]);

  return {
    selectedListingDetails,
    setSelectedListingDetails,
    counterpartyInfo,
    setCounterpartyInfo,
    loadingPhone,
    fetchCounterpartyInfo,
    fetchListingDetails
  };
};

// ==================== URL Parameters Hook (UPDATED) ====================
export const useUrlParameters = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  
  return {
    listingIdParam: searchParams.get('listing_id') || searchParams.get('car_id'),
    ownerIdParam: searchParams.get('owner_id'),
    requestIdParam: searchParams.get('car_request_id') || searchParams.get('request_id'),
    fromRequest: searchParams.get('from_request'),
    listingTypeParam: searchParams.get('type') || searchParams.get('category') || 'cars',
    // New parameters for claimed listings
    isClaimed: searchParams.get('claimed') === 'true' || searchParams.get('agent_id') !== null,
    agentId: searchParams.get('agent_id') || null
  };
};

// ==================== Listing Info Hook (UPDATED with Claimed Listing Support) ====================
export const useListingInfo = (apiRequest, t) => {
  const [listingInfo, setListingInfo] = useState(null);

  const fetchListingInfo = useCallback(async (listingId, listingType, isClaimed = false, agentId = null) => {
    if (!listingId) return null;
    
    try {
      let endpoint;
      let listingData;
      
      if (listingType === 'houses') {
        endpoint = `houses_api.php?action=get_house&house_id=${listingId}`;
      } else if (listingType === 'others') {
        endpoint = `others.php?action=get_by_id&id=${listingId}`;
      } else {
        endpoint = `cars.php?id=${listingId}`;
      }
      
      listingData = await apiRequest(endpoint);
      
      if (listingData.success) {
        let listing;
        if (listingType === 'houses') {
          listing = listingData.house || listingData.houses?.[0];
        } else if (listingType === 'others') {
          listing = listingData.item || listingData.others?.[0];
        } else {
          listing = listingData.cars?.find(c => c.id == listingId);
        }
        
        // If this is a claimed listing, fetch agent info
        let agentInfo = null;
        if (isClaimed && agentId) {
          try {
            const agentData = await apiRequest(`users_api.php?action=get_user&user_id=${agentId}`);
            if (agentData.success && agentData.user) {
              agentInfo = agentData.user;
            }
            
            const shopProfileData = await apiRequest(`get-shop-profiles.php?user_id=${agentId}`);
            if (shopProfileData.success && shopProfileData.data && shopProfileData.data.length > 0) {
              const shopProfile = shopProfileData.data[0];
              agentInfo = {
                ...agentInfo,
                business_name: shopProfile.business_name,
                profile_image: shopProfile.profile_image,
                shop_profile_id: shopProfile.id,
                agency_name: shopProfile.business_name,
                agent_name: shopProfile.business_name
              };
            }
          } catch (err) {
            console.error('Error fetching agent info:', err);
          }
        }
        
        const minimalListingInfo = {
          id: listingId,
          category: listingType,
          title: listing?.title || (listingType === 'houses' ? t('house', 'House') : listingType === 'others' ? t('item', 'Item') : t('car', 'Car')),
          price: listing?.price || 0,
          photos: listing?.photos || [],
          make_or_type: listing?.make || listing?.type || listing?.house_type || (listingType === 'houses' ? t('house', 'House') : listingType === 'others' ? t('item', 'Item') : t('car', 'Car')),
          model: listing?.model || '',
          year: listing?.year || new Date().getFullYear(),
          location: listing?.location || '',
          main_category: listing?.main_category || '',
          sub_category: listing?.sub_category || '',
          is_claimed: isClaimed,
          agent_id: agentId,
          agent_name: agentInfo?.business_name || agentInfo?.username || (isClaimed ? t('agent', 'Agent') : null),
          agent_profile_image: agentInfo?.profile_image || null,
          shop_profile_id: agentInfo?.shop_profile_id || null,
          agency_name: agentInfo?.agency_name || null,
          business_name: agentInfo?.business_name || null
        };
        
        setListingInfo(minimalListingInfo);
        return minimalListingInfo;
      }
    } catch (err) {
      console.error("Error fetching listing info:", err);
    }
    
    // Fallback minimal info
    const fallbackInfo = {
      id: listingId,
      category: listingType,
      title: listingType === 'houses' ? t('house', 'House') : listingType === 'others' ? t('item', 'Item') : t('car', 'Car'),
      price: 0,
      photos: [],
      make_or_type: listingType === 'houses' ? t('house', 'House') : listingType === 'others' ? t('item', 'Item') : t('car', 'Car'),
      model: '',
      year: new Date().getFullYear(),
      location: '',
      main_category: '',
      sub_category: '',
      is_claimed: isClaimed || false,
      agent_id: agentId || null,
      agent_name: isClaimed ? t('agent', 'Agent') : null,
      agent_profile_image: null,
      shop_profile_id: null,
      agency_name: null,
      business_name: null
    };
    setListingInfo(fallbackInfo);
    return fallbackInfo;
  }, [apiRequest, t]);

  return { listingInfo, setListingInfo, fetchListingInfo };
};

// ==================== Responsive Hook ====================
export const useResponsive = () => {
  const [isMobileView, setIsMobileView] = useState(false);
  const [showChatView, setShowChatView] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobileView(window.innerWidth <= 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return { isMobileView, showChatView, setShowChatView };
};

// ==================== Polling Hook ====================
export const usePolling = (user) => {
  const pollingIntervalRef = useRef(null);
  const adminPollingRef = useRef(null);
  const mountedRef = useRef(true);
  const activeConversationIdRef = useRef(null);
  const pollCountRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      if (adminPollingRef.current) {
        clearInterval(adminPollingRef.current);
        adminPollingRef.current = null;
      }
    };
  }, []);

  const setupPolling = useCallback((conversationId, fetchMessages, intervalTime = 10000) => {
    if (!conversationId || !user?.id || !mountedRef.current) {
      logDebug('Cannot setup polling - missing requirements');
      return;
    }

    if (activeConversationIdRef.current === conversationId && pollingIntervalRef.current) {
      logDebug('Polling already active for this conversation');
      return;
    }

    logDebug(`Setting up polling for conversation: ${conversationId} every ${intervalTime}ms`);
    
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    
    activeConversationIdRef.current = conversationId;
    pollCountRef.current = 0;

    const doFetch = async () => {
      if (!mountedRef.current || activeConversationIdRef.current !== conversationId) {
        logDebug('Polling cancelled - conversation changed or unmounted');
        return;
      }

      if (document.hidden) {
        logDebug('Tab hidden, skipping poll');
        return;
      }

      pollCountRef.current++;
      logDebug(`Poll #${pollCountRef.current} for conversation: ${conversationId}`);
      
      try {
        await fetchMessages(conversationId);
      } catch (error) {
        console.error('Polling fetch failed:', error);
        if (pollCountRef.current > 3) {
          logDebug('Multiple polling errors detected, cleaning up');
          cleanupPolling();
        }
      }
    };

    doFetch();
    pollingIntervalRef.current = setInterval(doFetch, intervalTime);

  }, [user]);

  const setupAdminPolling = useCallback((fetchAdminConversations, fetchAdminMessages, showAdminConversation, selectedConversation, intervalTime = 15000) => {
    if (!user?.id || !mountedRef.current) {
      return;
    }

    logDebug('Setting up admin polling every', intervalTime, 'ms');
    
    if (adminPollingRef.current) {
      clearInterval(adminPollingRef.current);
      adminPollingRef.current = null;
    }

    const doAdminFetch = async () => {
      if (!mountedRef.current || document.hidden) return;
      
      logDebug('Admin polling tick');
      
      try {
        await fetchAdminConversations();
        
        if (showAdminConversation && selectedConversation?.is_admin_conversation && mountedRef.current) {
          await fetchAdminMessages(selectedConversation.id);
        }
      } catch (error) {
        console.error('Admin polling failed:', error);
      }
    };

    doAdminFetch();
    adminPollingRef.current = setInterval(doAdminFetch, intervalTime);

  }, [user]);

  const cleanupPolling = useCallback(() => {
    logDebug('Cleaning up message polling');
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    activeConversationIdRef.current = null;
    pollCountRef.current = 0;
  }, []);

  const cleanupAdminPolling = useCallback(() => {
    logDebug('Cleaning up admin polling');
    if (adminPollingRef.current) {
      clearInterval(adminPollingRef.current);
      adminPollingRef.current = null;
    }
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        logDebug('Tab hidden, pausing polling');
      } else {
        logDebug('Tab visible, polling active');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return {
    pollingIntervalRef,
    adminPollingRef,
    setupPolling,
    setupAdminPolling,
    cleanupPolling,
    cleanupAdminPolling
  };
};

// ==================== Navigation Hook ====================
export const useNavigation = (t) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('messages');

  const handleNavClick = useCallback((tabId, e) => {
    if (e) e.preventDefault();
    switch(tabId) {
      case 'post': navigate('/post'); break;
      case 'messages': setActiveTab('messages'); window.scrollTo(0, 0); break;
      case 'account': navigate('/account'); break;
      case 'support': navigate('/support'); break;
      case 'browse': navigate('/dashboard'); break;
      default: break;
    }
  }, [navigate]);

  const navItems = useCallback((unreadMessagesCount, unreadNotificationsCount, adminUnreadCount, unreadSupportCount) => [
    { id: 'browse', label: t('browse'), icon: '🔍' },
    { id: 'post', label: t('post'), icon: '➕' },
    { 
      id: 'messages', 
      label: t('messages'), 
      icon: '💬', 
      showCount: true, 
      count: unreadMessagesCount + unreadNotificationsCount + adminUnreadCount
    },
    { id: 'account', label: t('account'), icon: '👤' },
    { 
      id: 'support', 
      label: t('support'), 
      icon: '🆘', 
      showCount: true, 
      count: unreadSupportCount 
    }
  ], [t]);

  const handleViewListingDetail = useCallback((conversation) => {
    if (!conversation || conversation.is_admin_conversation) return;
    
    let listingId = conversation.car_id || conversation.house_id || conversation.others_id;
    if (!listingId) return;
    
    if (conversation.category === 'cars') {
      navigate(`/car-detail/${listingId}`);
    } else if (conversation.category === 'houses') {
      navigate(`/house-detail/${listingId}`);
    } else if (conversation.category === 'others') {
      navigate(`/item-detail/${listingId}`);
    }
  }, [navigate]);

  return {
    activeTab,
    setActiveTab,
    handleNavClick,
    navItems,
    handleViewListingDetail
  };
};