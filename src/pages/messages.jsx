// messages.jsx - Updated with DashboardFooter and Shop Profile support
// Added msg prefix for CSS protection

import React, { useContext, useEffect, useState, useRef, useCallback, useMemo, lazy, Suspense } from "react";
import { AuthContext } from "../context/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import "./messages.css";

// Import custom hooks
import { 
  useApiRequest, useTranslations, useUnreadCounts, useConversations,
  useMessages, useRequestStatus, useNewConversation, useListingDetails,
  useUrlParameters, useListingInfo, useResponsive, usePolling, useNavigation
} from "./messagecustom";

// Import utils
import { 
  normalizeConversation, getListingImage, getNotificationIcon, 
  getStatusBadge, formatTime, formatDate, getCounterpartyName,
  isUserSeller, getReceiverId, sortConversationsByTime, logDebug,
  formatNotificationMessage, msgCSSProtection
} from "./messageutils";

// Import DashboardFooter
import DashboardFooter from "./dashboardFooter.jsx";

// Lazy load components
const LoadingMessages = lazy(() => import("./messagecomponent").then(module => ({ default: module.LoadingMessages })));
const ConversationList = lazy(() => import("./messagecomponent").then(module => ({ default: module.ConversationList })));
const ChatHeader = lazy(() => import("./messagecomponent").then(module => ({ default: module.ChatHeader })));
const MessagesList = lazy(() => import("./messagecomponent").then(module => ({ default: module.MessagesList })));
const MessageFooter = lazy(() => import("./messagecomponent").then(module => ({ default: module.MessageFooter })));
const NoConversationSelected = lazy(() => import("./messagecomponent").then(module => ({ default: module.NoConversationSelected })));
const MobileChatView = lazy(() => import("./messagecomponent").then(module => ({ default: module.MobileChatView })));
const NewConversationModal = lazy(() => import("./messagecomponent").then(module => ({ default: module.NewConversationModal })));
const ListingDetailModal = lazy(() => import("./messagecomponent").then(module => ({ default: module.ListingDetailModal })));
const DesktopLayout = lazy(() => import("./messagecomponent").then(module => ({ default: module.DesktopLayout })));

// ==================== Loading Components ====================
const TelegramSpinner = () => (
  <div className="telegram-spinner">
    <div className="spinner-circle"></div>
  </div>
);

const PageLoader = () => (
  <div className="messages-page-loader">
    <TelegramSpinner />
  </div>
);

const ConversationsSkeleton = () => (
  <div className="conversations-skeleton">
    {[1, 2, 3, 4, 5].map(i => (
      <div key={i} className="skeleton-item">
        <div className="skeleton-avatar">
          <div className="skeleton-avatar-spinner"></div>
        </div>
        <div className="skeleton-content">
          <div className="skeleton-line"></div>
          <div className="skeleton-line short"></div>
        </div>
      </div>
    ))}
  </div>
);

const ModalLoader = () => (
  <div className="modal-loader">
    <TelegramSpinner />
  </div>
);

// ==================== Fixed Header Component ====================
const MessagesHeader = ({ t, unreadMessagesCount, onNewChatClick }) => (
  <header className="messages-header">
    <div className="header-left">
      {onNewChatClick && (
        <button onClick={onNewChatClick} className="icon-btn" aria-label="New chat">
          ✏️
        </button>
      )}
    </div>
    
    <h1>{t('messages', 'Messages')}</h1>
    
    <div className="header-right">
      {!onNewChatClick && unreadMessagesCount > 0 && (
        <span className="badge">
          {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
        </span>
      )}
    </div>
  </header>
);

const Messages = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  
  // ==================== Custom Hooks ====================
  const apiRequest = useApiRequest();
  const { language, t, loadingTranslations } = useTranslations();
  const { 
    unreadMessagesCount, unreadNotificationsCount, unreadSupportCount,
    fetchAllUnreadCounts 
  } = useUnreadCounts(user, apiRequest, t);
  
  const {
    conversations, setConversations,
    adminConversations, setAdminConversations,
    adminUnreadCount, setAdminUnreadCount,
    fetchConversations, fetchAdminConversations,
    markAdminNotificationAsRead
  } = useConversations(user, apiRequest, t);
  
  const {
    messages, setMessages,
    adminMessages, setAdminMessages,
    messagesEndRef,
    fetchMessages, fetchAdminMessages,
    markMessagesAsRead,
    sendMessage, sendAdminReply,
    scrollToBottom, clearMessageCache
  } = useMessages(user, apiRequest, t);
  
  const { updateRequestStatus } = useRequestStatus(user, apiRequest, t);
  const { createNewConversation } = useNewConversation(user, apiRequest, t);
  
  const {
    selectedListingDetails, setSelectedListingDetails,
    counterpartyInfo, setCounterpartyInfo,
    loadingPhone,
    fetchCounterpartyInfo, fetchListingDetails
  } = useListingDetails(user, apiRequest, t);
  
  const {
    listingIdParam, ownerIdParam, requestIdParam,
    fromRequest, listingTypeParam
  } = useUrlParameters();
  
  const { listingInfo, setListingInfo, fetchListingInfo } = useListingInfo(apiRequest, t);
  const { isMobileView, showChatView, setShowChatView } = useResponsive();
  
  const {
    setupPolling, setupAdminPolling,
    cleanupPolling, cleanupAdminPolling
  } = usePolling(user);
  
  const {
    activeTab, setActiveTab,
    handleNavClick: originalHandleNavClick, handleViewListingDetail
  } = useNavigation(t);
  
  // ==================== Local State ====================
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [error, setError] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showNewConversationModal, setShowNewConversationModal] = useState(false);
  const [initialMessageText, setInitialMessageText] = useState("");
  const [showListingDetailModal, setShowListingDetailModal] = useState(false);
  const [showAdminConversation, setShowAdminConversation] = useState(false);
  const [displayLanguage, setDisplayLanguage] = useState('en');
  
  // Refs
  const textareaRef = useRef(null);
  const hasSetInitialConversationRef = useRef(false);
  const mountedRef = useRef(true);
  const unreadIntervalRef = useRef(null);
  const containerRef = useRef(null);
  
  // ==================== Computed Properties ====================
  const isAdminView = useMemo(() => 
    showAdminConversation && selectedConversation?.is_admin_conversation,
    [showAdminConversation, selectedConversation?.is_admin_conversation]
  );
  
  const allConversations = useMemo(() => 
    sortConversationsByTime([...conversations, ...adminConversations]),
    [conversations, adminConversations]
  );
  
  const hasSelectedConversation = useMemo(() => selectedConversation !== null, [selectedConversation]);
  
  // ==================== CSS Protection with msg prefix ====================
  useEffect(() => {
    // Send protection request for main container
    if (containerRef.current) {
      msgCSSProtection.sendProtectionRequest('messages-container', 'messages-container');
    }
    
    // Listen for CSS protection messages
    const unsubscribe = msgCSSProtection.onMessage((msg) => {
      if (msg.msg_type === 'css_protection_confirm') {
        logDebug('CSS protection confirmed for:', msg.className);
      } else if (msg.msg_type === 'css_violation_report') {
        console.warn('[CSS Protection] Violation detected:', msg);
      }
    });
    
    return unsubscribe;
  }, []);
  
  // ==================== Dashboard Footer Navigation ====================
  const navItems = useMemo(() => [
    { id: 'browse', label: t('browse', 'Browse'), icon: '🔍' },
    { id: 'post', label: t('post', 'Post'), icon: '➕' },
    { id: 'shop', label: t('shop', 'Shop'), icon: '🛒' },
    { 
      id: 'messages', 
      label: t('messages', 'Messages'), 
      icon: '💬', 
      showCount: true, 
      count: unreadMessagesCount
    },
    { id: 'account', label: t('account', 'Account'), icon: '👤' }
  ], [t, unreadMessagesCount]);

  const handleNavClick = useCallback((tabId) => {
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
    } else if (tabId === 'browse') {
      navigate('/');
    } else {
      setActiveTab(tabId);
    }
  }, [navigate, user, setActiveTab]);

  // ==================== Helper Functions for Notifications ====================
  const formatNotificationForDisplay = useCallback((message) => {
    if (!message) return '';
    if (message.includes('--------------------------------')) {
      const parts = message.split('--------------------------------');
      if (parts.length >= 2) {
        const englishPart = parts[0].trim();
        const amharicPart = parts[1].trim();
        return displayLanguage === 'am' ? amharicPart : englishPart;
      }
    }
    if (message.includes('\n\n') && (message.includes('ብር') || message.includes('ሰላም'))) {
      const parts = message.split('\n\n');
      if (parts.length >= 2) {
        const englishPart = parts[0];
        const amharicPart = parts[1];
        return displayLanguage === 'am' ? amharicPart : englishPart;
      }
    }
    return message;
  }, [displayLanguage]);
  
  const getNotificationTypeIcon = useCallback((type) => {
    const iconMap = {
      'car_removed': '🚗❌',
      'house_removed': '🏠❌',
      'other_removed': '📦❌',
      'car_deleted': '🚗🗑️',
      'house_deleted': '🏠🗑️',
      'other_deleted': '📦🗑️',
      'payment_verified': '✅💰',
      'car_extended': '🚗⏱️',
      'house_extended': '🏠⏱️',
      'other_extended': '📦⏱️',
      'car_expired': '🚗⏰',
      'house_expired': '🏠⏰',
      'other_expired': '📦⏰',
      'refund_processed': '💸'
    };
    return iconMap[type] || '🔔';
  }, []);
  
  const toggleDisplayLanguage = useCallback(() => {
    setDisplayLanguage(prev => prev === 'en' ? 'am' : 'en');
  }, []);
  
  // ==================== Event Handlers ====================
  const handleSelectConversation = useCallback(async (conversation, fromUrl = false) => {
    if (!conversation?.id || !mountedRef.current) return;
    logDebug('Selecting conversation:', conversation);
    cleanupPolling();
    if (!conversation.is_admin_conversation) setShowAdminConversation(false);
    const normalizedConv = normalizeConversation(conversation, t);
    setSelectedConversation(normalizedConv);
    setMessages([]);
    setAdminMessages([]);
    setTimeout(() => {
      if (!mountedRef.current) return;
      if (!normalizedConv.is_admin_conversation) {
        fetchMessages(normalizedConv.id);
      } else {
        fetchAdminMessages(normalizedConv.id);
      }
      if (normalizedConv.is_admin_conversation) {
        setAdminConversations(prev => prev.map(conv => 
          conv.id === normalizedConv.id ? { ...conv, unread_count: 0 } : conv
        ));
      } else {
        setConversations(prev => prev.map(conv => 
          conv.id === normalizedConv.id ? { ...conv, unread_count: 0 } : conv
        ));
      }
    }, 0);
    if (isMobileView && !fromUrl && mountedRef.current) setShowChatView(true);
  }, [t, isMobileView, cleanupPolling, fetchMessages, fetchAdminMessages, setAdminConversations, setConversations]);

  const handleSelectAdminConversation = useCallback((conversation) => {
    if (!conversation?.id || !mountedRef.current) return;
    logDebug('Selecting admin conversation:', conversation);
    cleanupPolling();
    setShowAdminConversation(true);
    const normalizedConv = normalizeConversation(conversation, t);
    setSelectedConversation(normalizedConv);
    setMessages([]);
    setTimeout(() => {
      if (mountedRef.current) {
        fetchAdminMessages(normalizedConv.id);
        if (normalizedConv.unread_count > 0) {
          markAdminNotificationAsRead(normalizedConv.notification_id || normalizedConv.id.replace('admin_', ''));
        }
      }
    }, 0);
    if (isMobileView && mountedRef.current) setShowChatView(true);
  }, [t, isMobileView, cleanupPolling, fetchAdminMessages, markAdminNotificationAsRead]);

  const handleSendMessage = useCallback(async () => {
    if (!newMessage.trim() || sendingMessage || !user || !mountedRef.current) return;
    const messageText = newMessage;
    setSendingMessage(true);
    try {
      if (showAdminConversation && selectedConversation?.is_admin_conversation) {
        const notificationId = selectedConversation.id.replace('admin_', '');
        const result = await sendAdminReply(notificationId, messageText);
        if (result?.success && mountedRef.current) {
          setAdminMessages(prev => [...prev, result.message]);
          setNewMessage("");
          scrollToBottom();
          if (textareaRef.current) textareaRef.current.style.height = 'auto';
        } else if (mountedRef.current) {
          alert(t('failedToSendMessage', 'Failed to send message. Please try again.'));
        }
        return;
      }
      const result = await sendMessage(selectedConversation, messageText);
      if (result?.success && mountedRef.current) {
        setMessages(prev => [...prev, result.message]);
        setNewMessage("");
        clearMessageCache(selectedConversation.id);
        setTimeout(() => { if (mountedRef.current) fetchConversations(); }, 500);
        scrollToBottom();
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
      } else if (mountedRef.current) {
        let errorMessage = t('failedToSendMessage', 'Failed to send message. Please try again.');
        if (result?.error === 'self_message') errorMessage = t('cannotMessageYourself', 'Cannot send message to yourself.');
        else if (result?.error === 'not_part_of_conversation') errorMessage = t('notPartOfConversation', 'You are not part of this conversation.');
        alert(errorMessage);
      }
    } finally {
      if (mountedRef.current) setSendingMessage(false);
    }
  }, [newMessage, sendingMessage, user, showAdminConversation, selectedConversation, sendAdminReply, sendMessage, clearMessageCache, fetchConversations, scrollToBottom, t]);

  const handleUpdateRequestStatus = useCallback(async (status) => {
    if (!selectedConversation || !mountedRef.current) return;
    const result = await updateRequestStatus(selectedConversation, status);
    if (result?.success && mountedRef.current) {
      setSelectedConversation(prev => prev ? { ...prev, status } : prev);
      setConversations(prev => prev.map(conv => conv.id === selectedConversation.id ? { ...conv, status } : conv));
      setTimeout(() => { if (mountedRef.current) fetchMessages(selectedConversation.id); }, 500);
      alert(t(`request${status.charAt(0).toUpperCase() + status.slice(1)}`, `Request ${status} successfully`));
    } else if (mountedRef.current) {
      alert(t('failedToUpdateRequest', "Failed to update request. Please try again."));
    }
  }, [updateRequestStatus, selectedConversation, fetchMessages, t]);

  const handleCreateNewConversation = useCallback(async () => {
    if (!mountedRef.current) return;
    const result = await createNewConversation(
      listingIdParam, ownerIdParam, initialMessageText, listingTypeParam, listingInfo
    );
    if (result?.success && mountedRef.current) {
      setShowNewConversationModal(false);
      setInitialMessageText("");
      if (result.conversation) {
        setSelectedConversation(result.conversation);
        setConversations(prev => [result.conversation, ...prev]);
      }
      navigate(`/messages?request_id=${result.request_id}&from_request=true`);
      if (result.request_id) {
        setTimeout(() => { if (mountedRef.current) fetchMessages(result.request_id); }, 500);
      }
      alert(t('messageSentSuccessfully', "Message sent successfully!"));
    } else if (mountedRef.current) {
      let errorMessage = t('failedToSendMessage', "Failed to send message. Please try again.");
      if (result?.error === 'self_message') errorMessage = t('cannotMessageYourself', "You cannot message yourself!");
      alert(errorMessage);
    }
  }, [createNewConversation, listingIdParam, ownerIdParam, initialMessageText, listingTypeParam, listingInfo, navigate, fetchMessages, t]);

  const handleOpenListingDetail = useCallback(async (conversation) => {
    if (!conversation || conversation.is_admin_conversation || !mountedRef.current) return;
    setSelectedListingDetails(conversation);
    setShowListingDetailModal(true);
    setTimeout(async () => {
      if (!mountedRef.current) return;
      await fetchCounterpartyInfo(conversation);
      if (!conversation.detailedInfoLoaded) {
        const detailedListing = await fetchListingDetails(conversation);
        if (detailedListing && mountedRef.current) setSelectedListingDetails(detailedListing);
      }
    }, 0);
  }, [fetchCounterpartyInfo, fetchListingDetails]);

  const handleBackToList = useCallback(() => {
    if (!mountedRef.current) return;
    setShowChatView(false);
    cleanupPolling();
    setShowAdminConversation(false);
    setSelectedConversation(null);
  }, [setShowChatView, cleanupPolling]);

  const handleCloseNewConversation = useCallback(() => {
    if (!mountedRef.current) return;
    setShowNewConversationModal(false);
    setInitialMessageText("");
    navigate('/messages', { replace: true });
  }, [navigate]);

  const handleCloseListingDetail = useCallback(() => {
    if (!mountedRef.current) return;
    setShowListingDetailModal(false);
    setSelectedListingDetails(null);
    setCounterpartyInfo(null);
  }, []);

  const handleKeyPress = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  const handleNewChatClick = useCallback(() => {
    console.log('New chat clicked');
  }, []);

  // ==================== URL Parameters Handler with Shop Profile Support ====================
  const handleUrlParameters = useCallback(async (conversationsData) => {
    if (!user || !conversationsData || !mountedRef.current) return;
    setTimeout(async () => {
      if (!mountedRef.current) return;
      if (requestIdParam && fromRequest) {
        const newConversation = conversationsData.find(conv => conv.id == requestIdParam);
        if (newConversation) {
          await handleSelectConversation(newConversation, true);
          navigate('/messages', { replace: true });
        }
        return;
      }
      if (listingIdParam && ownerIdParam) {
        if (user.id === parseInt(ownerIdParam)) {
          alert(t('cannotMessageYourself', 'You cannot message yourself!'));
          navigate('/messages', { replace: true });
          return;
        }
        
        // Check for existing conversation
        const existingConv = conversationsData.find(conv => {
          if (listingTypeParam === 'car' && conv.car_id == listingIdParam) return true;
          if (listingTypeParam === 'house' && conv.house_id == listingIdParam) return true;
          if (listingTypeParam === 'other' && conv.others_id == listingIdParam) return true;
          if (listingTypeParam === 'shop_profile' && conv.shop_profile_id == listingIdParam) return true;
          return ((conv.seller_id == ownerIdParam && conv.buyer_id == user.id) ||
                  (conv.buyer_id == ownerIdParam && conv.seller_id == user.id));
        });
        
        if (existingConv) {
          await handleSelectConversation(existingConv, true);
          navigate('/messages', { replace: true });
        } else {
          // Fetch listing info - this should handle shop profiles too
          const info = await fetchListingInfo(listingIdParam, listingTypeParam);
          if (mountedRef.current) {
            setListingInfo(info);
            setShowNewConversationModal(true);
          }
        }
      }
    }, 0);
  }, [requestIdParam, fromRequest, listingIdParam, ownerIdParam, user, listingTypeParam, handleSelectConversation, navigate, t, fetchListingInfo]);

  // ==================== Polling Effects ====================
  useEffect(() => {
    if (!selectedConversation?.id || selectedConversation.is_admin_conversation || !mountedRef.current) return;
    logDebug(`🎯 Setting up message polling for conversation: ${selectedConversation.id}`);
    cleanupPolling();
    setupPolling(selectedConversation.id, fetchMessages, 10000);
    return () => { logDebug(`🧹 Cleaning up polling for conversation: ${selectedConversation.id}`); cleanupPolling(); };
  }, [selectedConversation?.id]);

  useEffect(() => {
    if (!mountedRef.current) return;
    logDebug('🎯 Setting up admin polling');
    setupAdminPolling(fetchAdminConversations, fetchAdminMessages, showAdminConversation, selectedConversation, 15000);
    return () => { logDebug('🧹 Cleaning up admin polling'); cleanupAdminPolling(); };
  }, [showAdminConversation, selectedConversation?.id]);

  // ==================== Main Initialization Effect ====================
  useEffect(() => {
    mountedRef.current = true;
    logDebug('Component mounted, user:', user);
    if (user) {
      const loadInitialData = async () => {
        try {
          setLoading(true);
          const conversationsData = await fetchConversations();
          if (!mountedRef.current) return;
          if (conversationsData.length > 0 && !hasSetInitialConversationRef.current) {
            await handleSelectConversation(conversationsData[0], false);
            hasSetInitialConversationRef.current = true;
          }
          setInitialLoadComplete(true);
          setLoading(false);
          Promise.all([fetchAdminConversations(), fetchAllUnreadCounts()]).catch(console.error);
          handleUrlParameters(conversationsData).catch(console.error);
        } catch (error) {
          console.error('Error loading messages:', error);
          if (mountedRef.current) {
            setError(error.message);
            setLoading(false);
            setInitialLoadComplete(true);
          }
        }
      };
      loadInitialData();
      unreadIntervalRef.current = setInterval(() => {
        if (mountedRef.current && !document.hidden) fetchAllUnreadCounts();
      }, 30000);
      return () => {
        logDebug('🧹 Cleaning up all polling and intervals');
        mountedRef.current = false;
        cleanupPolling();
        cleanupAdminPolling();
        if (unreadIntervalRef.current) clearInterval(unreadIntervalRef.current);
      };
    } else {
      navigate('/login');
    }
  }, [user]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!mountedRef.current) return;
      if (document.hidden) {
        logDebug('📱 Tab hidden - polling will skip');
      } else {
        logDebug('📱 Tab visible - polling active');
        if (selectedConversation?.id && !selectedConversation.is_admin_conversation) {
          fetchMessages(selectedConversation.id);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [selectedConversation?.id, fetchMessages]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const resizeTextarea = () => {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    };
    requestAnimationFrame(resizeTextarea);
  }, [newMessage, initialMessageText]);

  // ==================== Render Logic ====================
  if (loading && !initialLoadComplete && !showNewConversationModal) {
    return (
      <div ref={containerRef} className="messages-container">
        <MessagesHeader t={t} unreadMessagesCount={unreadMessagesCount} />
        <div className="messages-content">
          <PageLoader />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div ref={containerRef} className="messages-container">
        <MessagesHeader t={t} unreadMessagesCount={unreadMessagesCount} />
        <div className="messages-content">
          <div className="messages-error">
            <h3>Error loading messages</h3>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        </div>
      </div>
    );
  }

  if (showNewConversationModal && listingInfo) {
    return (
      <div ref={containerRef} className="messages-container">
        <MessagesHeader t={t} unreadMessagesCount={unreadMessagesCount} />
        <div className="messages-content">
          <Suspense fallback={<ModalLoader />}>
            <NewConversationModal 
              listingInfo={listingInfo}
              listingId={listingIdParam}
              listingType={listingTypeParam}
              language={language}
              initialMessageText={initialMessageText}
              sendingMessage={sendingMessage}
              textareaRef={textareaRef}
              onMessageChange={(e) => setInitialMessageText(e.target.value)}
              onSend={handleCreateNewConversation}
              onCancel={handleCloseNewConversation}
              onViewListing={navigate}
              t={t}
            />
          </Suspense>
        </div>
      </div>
    );
  }

  // Mobile view
  if (isMobileView) {
    if (showChatView && selectedConversation) {
      return (
        <div ref={containerRef} className="messages-container">
          <MessagesHeader t={t} unreadMessagesCount={unreadMessagesCount} />
          <div className="messages-content">
            <Suspense fallback={<PageLoader />}>
              <MobileChatView 
                selectedConversation={selectedConversation}
                onBack={handleBackToList}
                onOpenListingDetail={handleOpenListingDetail}
                messages={messages}
                adminMessages={adminMessages}
                isAdminView={isAdminView}
                t={t}
                language={language}
                newMessage={newMessage}
                sendingMessage={sendingMessage}
                onMessageChange={(e) => setNewMessage(e.target.value)}
                onSendMessage={handleSendMessage}
                onKeyPress={handleKeyPress}
                textareaRef={textareaRef}
                messagesEndRef={messagesEndRef}
                formatNotification={formatNotificationForDisplay}
                getNotificationIcon={getNotificationTypeIcon}
                displayLanguage={displayLanguage}
                onToggleLanguage={toggleDisplayLanguage}
              />
            </Suspense>
          </div>
          <Suspense fallback={<ModalLoader />}>
            <ListingDetailModal 
              show={showListingDetailModal}
              listingDetails={selectedListingDetails}
              counterpartyInfo={counterpartyInfo}
              loadingPhone={loadingPhone}
              user={user}
              isSeller={user?.id === selectedListingDetails?.seller_id}
              counterpartyType={user?.id === selectedListingDetails?.seller_id ? t('buyer', 'Buyer') : t('seller', 'Seller')}
              counterpartyName={counterpartyInfo?.name || selectedListingDetails?.other_party?.name || selectedListingDetails?.conversation_with}
              onClose={handleCloseListingDetail}
              onViewFullListing={() => handleViewListingDetail(selectedListingDetails)}
              t={t}
            />
          </Suspense>
        </div>
      );
    } else {
      return (
        <div ref={containerRef} className="messages-container">
          <MessagesHeader t={t} unreadMessagesCount={unreadMessagesCount} onNewChatClick={handleNewChatClick} />
          <div className="messages-content">
            <div className="messages-container mobile">
              <div className="conversations-list mobile-list">
                <Suspense fallback={<ConversationsSkeleton />}>
                  <ConversationList 
                    conversations={conversations}
                    adminConversations={adminConversations}
                    selectedConversation={selectedConversation}
                    user={user}
                    onSelectConversation={handleSelectConversation}
                    onSelectAdminConversation={handleSelectAdminConversation}
                    onOpenListingDetail={handleOpenListingDetail}
                    t={t}
                    formatNotification={formatNotificationForDisplay}
                    getNotificationIcon={getNotificationTypeIcon}
                    displayLanguage={displayLanguage}
                  />
                </Suspense>
              </div>
            </div>
          </div>
          <Suspense fallback={<ModalLoader />}>
            <ListingDetailModal 
              show={showListingDetailModal}
              listingDetails={selectedListingDetails}
              counterpartyInfo={counterpartyInfo}
              loadingPhone={loadingPhone}
              user={user}
              isSeller={user?.id === selectedListingDetails?.seller_id}
              counterpartyType={user?.id === selectedListingDetails?.seller_id ? t('buyer', 'Buyer') : t('seller', 'Seller')}
              counterpartyName={counterpartyInfo?.name || selectedListingDetails?.other_party?.name || selectedListingDetails?.conversation_with}
              onClose={handleCloseListingDetail}
              onViewFullListing={() => handleViewListingDetail(selectedListingDetails)}
              t={t}
            />
          </Suspense>
          
          {/* Dashboard Footer for mobile */}
          <DashboardFooter
            navItems={navItems}
            activeTab="messages"
            onNavClick={handleNavClick}
          />
        </div>
      );
    }
  }

  // Desktop view
  return (
    <div ref={containerRef} className="messages-container desktop">
      <MessagesHeader t={t} unreadMessagesCount={unreadMessagesCount} onNewChatClick={handleNewChatClick} />
      <div className="messages-content">
        <Suspense fallback={<ConversationsSkeleton />}>
          <DesktopLayout 
            user={user}
            conversations={conversations}
            adminConversations={adminConversations}
            selectedConversation={selectedConversation}
            onSelectConversation={handleSelectConversation}
            onSelectAdminConversation={handleSelectAdminConversation}
            onOpenListingDetail={handleOpenListingDetail}
            messages={messages}
            adminMessages={adminMessages}
            isAdminView={isAdminView}
            t={t}
            language={language}
            newMessage={newMessage}
            sendingMessage={sendingMessage}
            onMessageChange={(e) => setNewMessage(e.target.value)}
            onSendMessage={handleSendMessage}
            onKeyPress={handleKeyPress}
            textareaRef={textareaRef}
            messagesEndRef={messagesEndRef}
            onUpdateStatus={handleUpdateRequestStatus}
            tFunction={t}
            formatNotification={formatNotificationForDisplay}
            getNotificationIcon={getNotificationTypeIcon}
            displayLanguage={displayLanguage}
            onToggleLanguage={toggleDisplayLanguage}
          />
        </Suspense>
      </div>
      <Suspense fallback={<ModalLoader />}>
        <ListingDetailModal 
          show={showListingDetailModal}
          listingDetails={selectedListingDetails}
          counterpartyInfo={counterpartyInfo}
          loadingPhone={loadingPhone}
          user={user}
          isSeller={user?.id === selectedListingDetails?.seller_id}
          counterpartyType={user?.id === selectedListingDetails?.seller_id ? t('buyer', 'Buyer') : t('seller', 'Seller')}
          counterpartyName={counterpartyInfo?.name || selectedListingDetails?.other_party?.name || selectedListingDetails?.conversation_with}
          onClose={handleCloseListingDetail}
          onViewFullListing={() => handleViewListingDetail(selectedListingDetails)}
          t={t}
        />
      </Suspense>
      
      {/* Dashboard Footer for desktop - only when no conversation selected */}
      {!hasSelectedConversation && (
        <DashboardFooter
          navItems={navItems}
          activeTab="messages"
          onNavClick={handleNavClick}
        />
      )}
    </div>
  );
};

export default Messages;