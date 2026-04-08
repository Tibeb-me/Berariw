// messagecomponent.jsx - Components Layer (UPDATED with bilingual notifications support)

import React, { useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  getListingImage, getNotificationIcon, getStatusBadge,
  formatTime, formatDate, getCounterpartyName,
  getListingIcon, getListingTitle, formatNotificationMessage,
  getNotificationTypeName, msgCSSProtection
} from "./messageutils";
import "./messages.css";

// ==================== msg CSS Protection Hook for Components ====================
export const useMsgComponentProtection = (elementId, className) => {
  useEffect(() => {
    if (elementId && className) {
      msgCSSProtection.sendProtectionRequest(elementId, className);
      
      const unsubscribe = msgCSSProtection.onMessage((msg) => {
        if (msg.msg_type === 'css_protection_confirm' && msg.className === className) {
          // Protection confirmed
        } else if (msg.msg_type === 'css_violation_report') {
          console.warn('[CSS Protection] Component violation:', msg);
        }
      });
      
      return unsubscribe;
    }
  }, [elementId, className]);
};

// ==================== Loading Component ====================
export const LoadingMessages = ({ t }) => {
  return (
    <div className="messages-container">
      <div className="loading-overlay">
        <div className="loading-spinner"></div>
        <p>{t('loadingMessages', 'Loading messages...')}</p>
      </div>
    </div>
  );
};

// ==================== Listing Avatar Component (UPDATED) ====================
export const ListingAvatar = ({ conversation, onOpenListingDetail, language = 'en' }) => {
  const avatarRef = useRef(null);
  
  useMsgComponentProtection('listing-avatar', 'listing-avatar');
  
  if (conversation.is_admin_conversation) {
    const icon = conversation.notification_icon || getNotificationIcon(conversation.notification_type);
    
    return (
      <div ref={avatarRef} className="conversation-avatar admin-avatar">
        <div className="car-avatar-initial admin-icon" title={getNotificationTypeName(conversation.notification_type, language)}>
          {icon}
        </div>
      </div>
    );
  }
  
  const listingImage = getListingImage(conversation);
  const category = conversation.category || 'cars';
  const icon = getListingIcon(category);
  
  const getTypeLabel = () => {
    switch(category) {
      case 'houses': return 'property';
      case 'others': return 'item';
      default: return 'car';
    }
  };
  
  return (
    <div 
      ref={avatarRef}
      className="conversation-avatar clickable"
      onClick={(e) => {
        e.stopPropagation();
        onOpenListingDetail(conversation);
      }}
      title={`View ${getTypeLabel()} details`}
    >
      {listingImage ? (
        <img 
          src={listingImage} 
          alt={conversation.car_name || conversation.listing_title}
          className="car-avatar-image"
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.parentNode.innerHTML = `<div class="car-avatar-initial">${icon}</div>`;
          }}
        />
      ) : (
        <div className="car-avatar-initial">{icon}</div>
      )}
    </div>
  );
};

// ==================== Listing Image Small Component (UPDATED) ====================
export const ListingImageSmall = ({ conversation, onOpenListingDetail, language = 'en' }) => {
  const imageRef = useRef(null);
  
  useMsgComponentProtection('listing-image-small', 'listing-image-small');
  
  if (conversation.is_admin_conversation) {
    const icon = conversation.notification_icon || getNotificationIcon(conversation.notification_type);
    
    return (
      <div ref={imageRef} className="car-image-small admin-image">
        <div className="car-placeholder admin-placeholder" title={getNotificationTypeName(conversation.notification_type, language)}>
          {icon}
        </div>
      </div>
    );
  }
  
  const listingImage = getListingImage(conversation);
  const category = conversation.category || 'cars';
  const icon = getListingIcon(category);
  
  const getTypeLabel = () => {
    switch(category) {
      case 'houses': return 'property';
      case 'others': return 'item';
      default: return 'car';
    }
  };
  
  return (
    <div 
      ref={imageRef}
      className="car-image-small clickable"
      onClick={() => onOpenListingDetail(conversation)}
      title={`View ${getTypeLabel()} details`}
    >
      {listingImage ? (
        <img 
          src={listingImage} 
          alt={conversation.car_name || conversation.listing_title}
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.parentNode.innerHTML = `<div class="car-placeholder">${icon}</div>`;
          }}
        />
      ) : (
        <div className="car-placeholder">{icon}</div>
      )}
    </div>
  );
};

// ==================== Conversation Item Component (UPDATED) ====================
export const ConversationItem = ({ conversation, selectedConversation, user, onSelect, onOpenListingDetail, t, language = 'en' }) => {
  const isSelected = selectedConversation?.id === conversation.id;
  const itemRef = useRef(null);
  
  useMsgComponentProtection(`conv-item-${conversation.id}`, 'conversation-item');
  
  // Format the last message for display
  const displayMessage = useMemo(() => {
    if (conversation.is_admin_conversation) {
      return formatNotificationMessage(conversation.raw_message || conversation.last_message, language);
    }
    return conversation.last_message || t('newConversation', 'New conversation');
  }, [conversation, language, t]);
  
  const truncatedMessage = displayMessage.length > 50 
    ? displayMessage.substring(0, 50) + '...' 
    : displayMessage;
  
  return (
    <div
      ref={itemRef}
      className={`conversation-item ${isSelected ? 'active' : ''}`}
      onClick={() => onSelect(conversation)}
    >
      <ListingAvatar conversation={conversation} onOpenListingDetail={onOpenListingDetail} language={language} />
      <div className="conversation-info">
        <div className="conversation-header">
          <h4>{conversation.car_name || conversation.listing_title}</h4>
          <span className="conversation-time">
            {formatTime(conversation.last_message_time)}
          </span>
        </div>
        <div className="conversation-preview">
          <span className="counterparty">
            {conversation.is_admin_conversation 
              ? (conversation.sender_name || t('admin', 'Admin'))
              : getCounterpartyName(conversation, user?.id)}
          </span>
          {conversation.unread_count > 0 && (
            <span className="unread-badge">{conversation.unread_count}</span>
          )}
          {!conversation.is_admin_conversation && conversation.status !== 'pending' && (
            <span className={`status-badge ${getStatusBadge(conversation.status)}`}>
              {conversation.status}
            </span>
          )}
        </div>
        <p className="last-message">
          {truncatedMessage}
        </p>
      </div>
    </div>
  );
};

// ==================== Admin Conversation Item Component (UPDATED) ====================
export const AdminConversationItem = ({ conversation, selectedConversation, onSelect, onOpenListingDetail, t, language = 'en' }) => {
  const isSelected = selectedConversation?.id === conversation.id;
  const adminItemRef = useRef(null);
  
  useMsgComponentProtection(`admin-conv-${conversation.id}`, 'admin-conversation');
  
  // Format the message for display
  const displayMessage = useMemo(() => {
    return formatNotificationMessage(conversation.raw_message || conversation.last_message, language);
  }, [conversation, language]);
  
  const truncatedMessage = displayMessage.length > 50 
    ? displayMessage.substring(0, 50) + '...' 
    : displayMessage;
  
  // Get notification type name
  const typeName = getNotificationTypeName(conversation.notification_type, language);
  
  return (
    <div
      ref={adminItemRef}
      key={conversation.id}
      className={`conversation-item admin-conversation ${isSelected ? 'active' : ''}`}
      onClick={() => onSelect(conversation)}
    >
      <ListingAvatar conversation={conversation} onOpenListingDetail={onOpenListingDetail} language={language} />
      <div className="conversation-info">
        <div className="conversation-header">
          <h4 title={typeName}>{conversation.car_name || conversation.listing_title}</h4>
          <span className="conversation-time">
            {formatTime(conversation.last_message_time)}
          </span>
        </div>
        <div className="conversation-preview">
          <span className="counterparty">
            {conversation.sender_name || t('admin', 'Admin')}
          </span>
          {conversation.unread_count > 0 && (
            <span className="unread-badge admin-unread-badge">{conversation.unread_count}</span>
          )}
          {conversation.notification_type && (
            <span className="notification-type-badge">
              {getNotificationIcon(conversation.notification_type)}
            </span>
          )}
        </div>
        <p className="last-message">
          {truncatedMessage}
        </p>
      </div>
    </div>
  );
};

// ==================== Admin Message Component (FIXED - extracted from map) ====================
const AdminMessage = ({ msg, index, language, t, prevMessageDate, messagesLength }) => {
  const messageDate = formatDate(msg.created_at, language);
  const isAdminMessage = msg.sender_id === 0 || msg.sender_name === 'ADMIN' || !msg.is_current_user;
  
  // Now useMemo is at the top level of this component - FIXED!
  const displayMessage = useMemo(() => {
    return formatNotificationMessage(msg.raw_message || msg.message, language);
  }, [msg, language]);

  return (
    <React.Fragment key={msg.id || `admin-msg-${index}`}>
      {messageDate !== prevMessageDate && (
        <DateSeparator date={messageDate} />
      )}
      
      <div className={`message-bubble-container ${isAdminMessage ? 'admin-user' : 'current-user'}`}>
        <div className="message-bubble-wrapper">
          <div className={`message-bubble ${isAdminMessage ? 'received admin-message' : 'sent'} ${msg.is_reply ? 'reply-message' : 'notification-message'}`}>
            {isAdminMessage && msg.notification_type && (
              <div className="notification-header">
                <span className="notification-badge" title={getNotificationTypeName(msg.notification_type, language)}>
                  {msg.notification_icon || getNotificationIcon(msg.notification_type)}
                </span>
                {msg.notification_title && (
                  <strong className="notification-title">{msg.notification_title}</strong>
                )}
              </div>
            )}
            <div className="message-content">
              <p>{displayMessage}</p>
              <span className="message-time">
                {formatTime(msg.created_at)}
                {!msg.is_read && isAdminMessage && (
                  <span className="unread-indicator"> • {t('unread', 'Unread')}</span>
                )}
                {msg.is_reply && (
                  <span className="reply-indicator"> • {t('yourReply', 'Your reply')}</span>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );
};

// ==================== Regular Message Component (extracted for consistency) ====================
const RegularMessage = ({ msg, index, language, t, prevMessageDate }) => {
  const messageDate = formatDate(msg.created_at, language);
  const isCurrentUser = msg.is_current_user;

  return (
    <React.Fragment key={msg.id || `msg-${index}`}>
      {messageDate !== prevMessageDate && (
        <DateSeparator date={messageDate} />
      )}
      
      <div className={`message-bubble-container ${isCurrentUser ? 'current-user' : 'other-user'}`}>
        <div className="message-bubble-wrapper">
          <div className={`message-bubble ${isCurrentUser ? 'sent' : 'received'} ${msg.message_type === 'offer' ? 'offer-message' : ''} ${msg.message_type === 'system' ? 'system-message' : ''}`}>
            {msg.message_type === 'offer' && (
              <div className="offer-badge">{t('offer', 'Offer')}</div>
            )}
            {msg.message_type === 'system' && (
              <div className="system-badge">📢</div>
            )}
            <div className="message-content">
              <p>{msg.message}</p>
              {msg.amount && (
                <div className="offer-amount">
                  <strong>${msg.amount}</strong>
                </div>
              )}
              <span className="message-time">
                {formatTime(msg.created_at)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );
};

// ==================== Messages List Component (UPDATED - FIXED) ====================
export const MessagesList = ({ messages, adminMessages, isAdminView, t, language, messagesEndRef }) => {
  const messagesRef = useRef(null);
  
  useMsgComponentProtection('messages-list', 'messages-list');
  
  if (isAdminView) {
    return (
      <div ref={messagesRef} className="messages-area mobile-messages">
        {adminMessages.length === 0 ? (
          <EmptyMessages 
            icon="🔔" 
            title={t('loadingNotification', 'Loading notification...')}
            message={t('pleaseWait', 'Please wait')}
          />
        ) : (
          <div className="messages-list admin-messages-list">
            {adminMessages.map((msg, index) => {
              const prevMessageDate = index > 0 ? formatDate(adminMessages[index-1].created_at, language) : null;
              return (
                <AdminMessage
                  key={msg.id || `admin-msg-${index}`}
                  msg={msg}
                  index={index}
                  language={language}
                  t={t}
                  prevMessageDate={prevMessageDate}
                  messagesLength={adminMessages.length}
                />
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={messagesRef} className="messages-area mobile-messages">
      {messages.length === 0 ? (
        <EmptyMessages 
          icon="💬" 
          title={t('noMessagesYet', 'No messages yet')}
          message={t('startBySending', 'Start the conversation by sending a message')}
        />
      ) : (
        <div className="messages-list">
          {messages.map((msg, index) => {
            const prevMessageDate = index > 0 ? formatDate(messages[index-1].created_at, language) : null;
            return (
              <RegularMessage
                key={msg.id || `msg-${index}`}
                msg={msg}
                index={index}
                language={language}
                t={t}
                prevMessageDate={prevMessageDate}
              />
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      )}
    </div>
  );
};

// ==================== Date Separator Component ====================
export const DateSeparator = ({ date }) => (
  <div className="date-separator">
    <span>{date}</span>
  </div>
);

// ==================== Empty Messages Component ====================
export const EmptyMessages = ({ icon, title, message }) => (
  <div className="empty-messages">
    <div className="empty-chat-icon">{icon}</div>
    <h3>{title}</h3>
    <p>{message}</p>
  </div>
);

// ==================== Message Footer Component (UPDATED) ====================
export const MessageFooter = ({ 
  selectedConversation, isAdminView, newMessage, sendingMessage,
  onMessageChange, onSendMessage, onKeyPress, textareaRef, t, language = 'en'
}) => {
  const footerRef = useRef(null);
  
  useMsgComponentProtection('message-footer', 'message-footer');
  
  if (isAdminView && selectedConversation?.is_admin_conversation) {
    const typeName = getNotificationTypeName(selectedConversation.notification_type, language);
    
    return (
      <div ref={footerRef} className="message-footer">
        <div className="footer-input-container">
          <div className="footer-input-wrapper">
            <textarea
              ref={textareaRef}
              value={newMessage}
              onChange={onMessageChange}
              onKeyPress={onKeyPress}
              placeholder={t('replyToAdminPlaceholder', 'Reply to this notification...')}
              rows="1"
              disabled={sendingMessage}
              className="footer-textarea"
            />
            <button
              onClick={onSendMessage}
              disabled={!newMessage.trim() || sendingMessage}
              className="footer-send-btn"
              aria-label="Send reply"
            >
              {sendingMessage ? '...' : t('reply', 'Reply')}
            </button>
          </div>
          <div className="footer-hint">
            {t('adminReplyHint', 'Your reply will be sent to the admin team.')}
          </div>
        </div>
      </div>
    );
  }

  if (!selectedConversation) return null;

  const canSend = selectedConversation.status === 'pending' || 
                 selectedConversation.status === 'accepted';
  
  return (
    <div ref={footerRef} className="message-footer">
      <div className="footer-input-container">
        <div className="footer-input-wrapper">
          <textarea
            ref={textareaRef}
            value={newMessage}
            onChange={onMessageChange}
            onKeyPress={onKeyPress}
            placeholder={
              !canSend 
                ? t('conversationClosed', 'This conversation is closed')
                : selectedConversation.conversation_with 
                  ? t('messagePlaceholder', 'Message {name}...').replace('{name}', selectedConversation.conversation_with)
                  : t('typeMessage', 'Type your message...')
            }
            rows="1"
            disabled={sendingMessage || !canSend}
            className="footer-textarea"
          />
          <button
            onClick={onSendMessage}
            disabled={!newMessage.trim() || sendingMessage || !canSend}
            className="footer-send-btn"
            aria-label="Send message"
          >
            {sendingMessage ? '...' : t('send', 'Send')}
          </button>
        </div>
        {!canSend && (
          <div className="footer-hint">
            {t('cannotSendHint', 'You cannot send messages in a closed conversation.')}
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== Conversation List Component (UPDATED) ====================
export const ConversationList = ({ 
  conversations, adminConversations, selectedConversation, user,
  onSelectConversation, onSelectAdminConversation, onOpenListingDetail, t, language = 'en'
}) => {
  const listRef = useRef(null);
  
  useMsgComponentProtection('conversation-list', 'conversation-list');
  
  const allConversations = useMemo(() => {
    const combined = [...conversations, ...adminConversations];
    return combined.sort((a, b) => {
      const timeA = a.last_message_time || a.created_at || a.updated_at;
      const timeB = b.last_message_time || b.created_at || b.updated_at;
      
      if (!timeA && !timeB) return 0;
      if (!timeA) return 1;
      if (!timeB) return -1;
      
      const timestampA = new Date(timeA).getTime();
      const timestampB = new Date(timeB).getTime();
      
      return timestampB - timestampA;
    });
  }, [conversations, adminConversations]);

  if (allConversations.length === 0) {
    return (
      <div ref={listRef} className="empty-conversations">
        <div className="empty-icon">💬</div>
        <p>{t('noConversationsYet', 'No conversations yet')}</p>
        <div className="empty-actions">
          {user?.user_type === 'buyer' && (
            <button
              className="btn-browse"
              onClick={() => window.location.href = '/dashboard'}
            >
              {t('browseListings', 'Browse Listings')}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={listRef}>
      {allConversations.map((conversation) => 
        conversation.is_admin_conversation ? (
          <AdminConversationItem
            key={conversation.id}
            conversation={conversation}
            selectedConversation={selectedConversation}
            onSelect={onSelectAdminConversation}
            onOpenListingDetail={onOpenListingDetail}
            t={t}
            language={language}
          />
        ) : (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            selectedConversation={selectedConversation}
            user={user}
            onSelect={onSelectConversation}
            onOpenListingDetail={onOpenListingDetail}
            t={t}
            language={language}
          />
        )
      )}
    </div>
  );
};

// ==================== No Conversation Selected Component ====================
export const NoConversationSelected = ({ user, conversations, t }) => (
  <div className="no-conversation-selected">
    <div className="welcome-screen">
      <div className="welcome-icon">💬</div>
      <h2>{t('welcomeToMessages', 'Welcome to Messages')}</h2>
      <p>
        {user?.user_type === 'buyer' 
          ? t('selectConversation', 'Select a conversation or start a new one from a listing')
          : t('sellerSelectConversation', 'Select a conversation to view and reply to messages')}
      </p>
      <div className="welcome-actions">
        {conversations.length === 0 && user?.user_type === 'buyer' && (
          <button
            className="btn-browse"
            onClick={() => window.location.href = '/dashboard'}
          >
            {t('browseListings', 'Browse Listings')}
          </button>
        )}
      </div>
    </div>
  </div>
);

// ==================== Mobile Chat View Component (UPDATED) ====================
export const MobileChatView = ({ 
  selectedConversation, onBack, onOpenListingDetail,
  messages, adminMessages, isAdminView, t, language,
  newMessage, sendingMessage, onMessageChange, onSendMessage,
  onKeyPress, textareaRef, messagesEndRef
}) => {
  const mobileViewRef = useRef(null);
  const category = selectedConversation.category || 'cars';
  const icon = getListingIcon(category);
  
  useMsgComponentProtection('mobile-chat-view', 'mobile-chat-view');
  
  return (
    <div ref={mobileViewRef} className="messages-container mobile chat-view">
      <div className="mobile-chat-header">
        <button className="back-button" onClick={onBack}>
          ←
        </button>
        <ListingImageSmall 
          conversation={selectedConversation} 
          onOpenListingDetail={onOpenListingDetail}
          language={language}
        />
        <div className="chat-header-info">
          <h3>{selectedConversation.car_name || selectedConversation.listing_title}</h3>
          <p className="counterparty-info">
            {selectedConversation.is_admin_conversation ? (
              <>{t('from', 'From')}: <strong>{selectedConversation.sender_name || 'ADMIN'}</strong></>
            ) : selectedConversation.conversation_with_type === 'seller' ? (
              <>{t('seller', 'Seller')}: <strong>{selectedConversation.conversation_with}</strong></>
            ) : (
              <>{t('buyer', 'Buyer')}: <strong>{selectedConversation.conversation_with}</strong></>
            )}
          </p>
          {!selectedConversation.is_admin_conversation && selectedConversation.status !== 'pending' && (
            <span className={`status-badge ${getStatusBadge(selectedConversation.status)}`}>
              {selectedConversation.status}
            </span>
          )}
        </div>
      </div>

      <div className="chat-main-area mobile-chat-main">
        <MessagesList 
          messages={messages}
          adminMessages={adminMessages}
          isAdminView={isAdminView}
          t={t}
          language={language}
          messagesEndRef={messagesEndRef}
        />
        <MessageFooter 
          selectedConversation={selectedConversation}
          isAdminView={isAdminView}
          newMessage={newMessage}
          sendingMessage={sendingMessage}
          onMessageChange={onMessageChange}
          onSendMessage={onSendMessage}
          onKeyPress={onKeyPress}
          textareaRef={textareaRef}
          t={t}
          language={language}
        />
      </div>
    </div>
  );
};

// ==================== New Conversation Modal Component ====================
export const NewConversationModal = ({ 
  listingInfo, listingId, listingType, language,
  initialMessageText, sendingMessage, textareaRef,
  onMessageChange, onSend, onCancel, onViewListing, t 
}) => {
  const modalRef = useRef(null);
  
  useMsgComponentProtection('new-conversation-modal', 'new-conversation-modal');
  
  if (!listingInfo) return null;
  
  const type = listingType || listingInfo.category || 'cars';
  const isHouse = type === 'houses';
  const isOthers = type === 'others';
  const icon = getListingIcon(type);
  
  let detailPage = '/car-detail/';
  if (isHouse) detailPage = '/house-detail/';
  if (isOthers) detailPage = '/item-detail/';
  
  const listingUrl = `${detailPage}${listingId}`;
  
  return (
    <div ref={modalRef} className="messages-container new-conversation-modal">
      <div className="modal-overlay" onClick={onCancel}></div>
      <div className="message-modal-content">
        <div className="message-modal-car-info">
          <div 
            className="modal-car-image clickable"
            onClick={() => onViewListing(listingUrl)}
            title={`View ${isHouse ? 'property' : isOthers ? 'item' : 'car'} details`}
          >
            {listingInfo.photos && listingInfo.photos[0] ? (
              <img 
                src={listingInfo.photos[0].startsWith('http') 
                  ? listingInfo.photos[0] 
                  : `https://berariw.negattech.com/uploads/${listingInfo.photos[0]}`} 
                alt={listingInfo.title}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentNode.innerHTML = `<div class="modal-car-placeholder">${icon}</div>`;
                }}
              />
            ) : (
              <div className="modal-car-placeholder">{icon}</div>
            )}
          </div>
          <div className="modal-car-text">
            <div className="modal-car-title">
              {listingInfo.title}
            </div>
            <div className="modal-car-price">
              ${listingInfo.price?.toLocaleString() || t('priceNotSet', 'Price not set')}
            </div>
            {listingInfo.location && (
              <div className="modal-car-location">
                📍 {listingInfo.location}
              </div>
            )}
          </div>
        </div>

        <div className="message-modal-date">
          {new Date().toLocaleDateString(language === 'am' ? 'am-ET' : 'en-US', { 
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          })}
        </div>

        <div className="message-modal-messages">
          <div className="empty-message-state">
            <div className="message-bubble received">
              <div className="message-content">
                <p>{t('startConversation', 'Start the conversation')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="message-modal-input-area">
          <div className="modal-input-container">
            <textarea
              ref={textareaRef}
              value={initialMessageText}
              onChange={onMessageChange}
              placeholder={
                isHouse 
                  ? t('typeYourMessageHouse', 'Type your message here... For example: Hi, I\'m interested in this property. Is it still available?')
                  : isOthers
                    ? t('typeYourMessageItem', 'Type your message here... For example: Hi, I\'m interested in this item. Is it still available?')
                    : t('typeYourMessageCar', 'Type your message here... For example: Hi, I\'m interested in this car. Is it still available?')
              }
              rows="3"
              className="modal-message-input"
              autoFocus
            />
            <div className="modal-actions">
              <button
                onClick={onCancel}
                className="modal-cancel-btn"
                disabled={sendingMessage}
              >
                {t('cancel', 'Cancel')}
              </button>
              <button
                onClick={onSend}
                disabled={!initialMessageText.trim() || sendingMessage}
                className="modal-send-btn"
              >
                {sendingMessage ? t('sending', 'Sending...') : t('sendMessage', 'Send Message')}
              </button>
            </div>
          </div>
          <div className="modal-hint">
            {isHouse 
              ? t('newConversationHintHouse', 'Your message will start a new conversation about this property.')
              : isOthers
                ? t('newConversationHintItem', 'Your message will start a new conversation about this item.')
                : t('newConversationHintCar', 'Your message will start a new conversation about this car.')
            }
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== Listing Detail Modal Component ====================
export const ListingDetailModal = ({ 
  show, listingDetails, counterpartyInfo, loadingPhone, user,
  isSeller, counterpartyType, counterpartyName,
  onClose, onViewFullListing, t, language = 'en'
}) => {
  const modalRef = useRef(null);
  
  useMsgComponentProtection('listing-detail-modal', 'listing-detail-modal');
  
  if (!show || !listingDetails || listingDetails.is_admin_conversation) return null;

  const listingImage = getListingImage(listingDetails);
  const category = listingDetails.category || 'cars';
  const isHouse = category === 'houses';
  const isOthers = category === 'others';
  const icon = getListingIcon(category);

  return (
    <div ref={modalRef} className="modal-overlay active" onClick={onClose}>
      <div className="listing-detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('listingDetails', 'Listing Details')}</h2>
          <button className="modal-close-btn" onClick={onClose}>
            &times;
          </button>
        </div>
        
        <div className="modal-content">
          <div className="listing-image-container">
            {listingImage ? (
              <img 
                src={listingImage} 
                alt={listingDetails.car_name || listingDetails.listing_title}
                className="listing-main-image"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentNode.innerHTML = `<div class="listing-image-placeholder">${icon}</div>`;
                }}
              />
            ) : (
              <div className="listing-image-placeholder">{icon}</div>
            )}
          </div>
          
          <div className="listing-info">
            <h3 className="listing-title">{listingDetails.car_name || listingDetails.listing_title}</h3>
            
            <div className="listing-meta">
              <span className="listing-category-badge">
                {isHouse ? t('house', 'House') : isOthers ? t('item', 'Item') : t('car', 'Car')}
              </span>
              <span className={`listing-status-badge ${getStatusBadge(listingDetails.status)}`}>
                {listingDetails.status}
              </span>
            </div>
            
            <div className="listing-price">
              <span className="price-label">{t('price', 'Price')}:</span>
              <span className="price-value">
                ${listingDetails.car_price || listingDetails.listing_price?.toLocaleString() || t('priceNotSet', 'Price not set')}
              </span>
            </div>
            
            <div className="listing-details-grid">
              {/* Car/House common fields */}
              {listingDetails.make_or_type && !isOthers && (
                <div className="detail-item">
                  <span className="detail-label">{isHouse ? t('type', 'Type') : t('make', 'Make')}:</span>
                  <span className="detail-value">{listingDetails.make_or_type}</span>
                </div>
              )}
              
              {listingDetails.model && !isOthers && (
                <div className="detail-item">
                  <span className="detail-label">{t('model', 'Model')}:</span>
                  <span className="detail-value">{listingDetails.model}</span>
                </div>
              )}
              
              {listingDetails.year && !isOthers && (
                <div className="detail-item">
                  <span className="detail-label">{t('year', 'Year')}:</span>
                  <span className="detail-value">{listingDetails.year}</span>
                </div>
              )}
              
              {listingDetails.location && (
                <div className="detail-item">
                  <span className="detail-label">{t('location', 'Location')}:</span>
                  <span className="detail-value">{listingDetails.location}</span>
                </div>
              )}
              
              {/* House specific fields */}
              {isHouse && listingDetails.bedrooms && (
                <div className="detail-item">
                  <span className="detail-label">{t('bedrooms', 'Bedrooms')}:</span>
                  <span className="detail-value">{listingDetails.bedrooms}</span>
                </div>
              )}
              
              {isHouse && listingDetails.bathrooms && (
                <div className="detail-item">
                  <span className="detail-label">{t('bathrooms', 'Bathrooms')}:</span>
                  <span className="detail-value">{listingDetails.bathrooms}</span>
                </div>
              )}
              
              {isHouse && listingDetails.area && (
                <div className="detail-item">
                  <span className="detail-label">{t('area', 'Area')}:</span>
                  <span className="detail-value">{listingDetails.area} {t('sqft', 'sq ft')}</span>
                </div>
              )}
              
              {/* Others specific fields */}
              {isOthers && listingDetails.title && (
                <div className="detail-item">
                  <span className="detail-label">{t('title', 'Title')}:</span>
                  <span className="detail-value">{listingDetails.title}</span>
                </div>
              )}
              
              {isOthers && listingDetails.main_category && (
                <div className="detail-item">
                  <span className="detail-label">{t('category', 'Category')}:</span>
                  <span className="detail-value">{listingDetails.main_category}</span>
                </div>
              )}
              
              {isOthers && listingDetails.sub_category && (
                <div className="detail-item">
                  <span className="detail-label">{t('subCategory', 'Sub Category')}:</span>
                  <span className="detail-value">{listingDetails.sub_category}</span>
                </div>
              )}
            </div>
            
            {listingDetails.description && (
              <div className="listing-description">
                <h4>{t('description', 'Description')}</h4>
                <p>{listingDetails.description}</p>
              </div>
            )}
            
            <div className="contact-section">
              <h4>{t('contactInfo', 'Contact Information')}</h4>
              <div className="contact-info">
                <div className="contact-field">
                  <span className="contact-label">{counterpartyType}:</span>
                  <span className="contact-value">{counterpartyName}</span>
                </div>
                
                {counterpartyInfo?.email && (
                  <div className="contact-field">
                    <span className="contact-label">{t('email', 'Email')}:</span>
                    <span className="contact-value">{counterpartyInfo.email}</span>
                  </div>
                )}
                
                <div className="contact-field">
                  <span className="contact-label">{t('phone', 'Phone')}:</span>
                  {loadingPhone ? (
                    <span className="contact-value loading">{t('loading', 'Loading...')}</span>
                  ) : counterpartyInfo?.phone ? (
                    <a href={`tel:${counterpartyInfo.phone}`} className="contact-value phone-link">
                      {counterpartyInfo.phone}
                    </a>
                  ) : (
                    <span className="contact-value unavailable">{t('notAvailable', 'Not available')}</span>
                  )}
                </div>
              </div>
            </div>
            
            <div className="view-full-listing">
              <button 
                onClick={onViewFullListing}
                className="view-full-btn"
              >
                {t('viewFullListing', 'View Full Listing')} →
              </button>
            </div>
          </div>
        </div>
        
        <div className="modal-footer">
          <button 
            className="btn-close-modal" 
            onClick={onClose}
          >
            {t('close', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== Footer Navigation Component ====================
export const FooterNavigation = ({ navItems, activeTab, onNavClick }) => {
  const footerRef = useRef(null);
  
  useMsgComponentProtection('footer-navigation', 'footer-navigation');
  
  return (
    <footer ref={footerRef} className="dash-dashboard-footer">
      <div className="dash-nav-tabs">
        {navItems.map(item => (
          <button
            key={item.id}
            type="button"
            className={`dash-nav-tab ${activeTab === item.id ? 'dash-active' : ''}`}
            onClick={(e) => onNavClick(item.id, e)}
          >
            <span className="dash-nav-icon">{item.icon}</span>
            <span className="dash-nav-label">{item.label}</span>
            {item.showCount && item.count > 0 && (
              <span className="dash-unread-messages-badge">{item.count}</span>
            )}
          </button>
        ))}
      </div>
    </footer>
  );
};

// ==================== Desktop Layout Component (UPDATED) ====================
export const DesktopLayout = ({ 
  user, conversations, adminConversations, selectedConversation,
  onSelectConversation, onSelectAdminConversation, onOpenListingDetail,
  messages, adminMessages, isAdminView, t, language, newMessage,
  sendingMessage, onMessageChange, onSendMessage, onKeyPress,
  textareaRef, messagesEndRef, onUpdateStatus, tFunction
}) => {
  const desktopRef = useRef(null);
  
  useMsgComponentProtection('desktop-layout', 'desktop-layout');
  
  return (
    <div ref={desktopRef} className="messages-container desktop">
      <div className="messages-sidebar">
        <div className="sidebar-header">
          <h2>{t('messages', 'Messages')}</h2>
        </div>
        
        <div className="conversations-list">
          <ConversationList 
            conversations={conversations}
            adminConversations={adminConversations}
            selectedConversation={selectedConversation}
            user={user}
            onSelectConversation={onSelectConversation}
            onSelectAdminConversation={onSelectAdminConversation}
            onOpenListingDetail={onOpenListingDetail}
            t={t}
            language={language}
          />
        </div>
      </div>

      <div className="chat-main-area">
        {selectedConversation ? (
          <>
            <ChatHeader 
              selectedConversation={selectedConversation}
              user={user}
              isAdminView={isAdminView}
              onUpdateStatus={onUpdateStatus}
              onOpenListingDetail={onOpenListingDetail}
              t={t}
              language={language}
            />
            <MessagesList 
              messages={messages}
              adminMessages={adminMessages}
              isAdminView={isAdminView}
              t={t}
              language={language}
              messagesEndRef={messagesEndRef}
            />
            <MessageFooter 
              selectedConversation={selectedConversation}
              isAdminView={isAdminView}
              newMessage={newMessage}
              sendingMessage={sendingMessage}
              onMessageChange={onMessageChange}
              onSendMessage={onSendMessage}
              onKeyPress={onKeyPress}
              textareaRef={textareaRef}
              t={t}
              language={language}
            />
          </>
        ) : (
          <NoConversationSelected 
            user={user}
            conversations={conversations}
            t={t}
          />
        )}
      </div>
    </div>
  );
};