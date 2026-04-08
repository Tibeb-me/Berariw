import React, { useEffect, useState, useRef } from "react";
import "./AdminSupport.css";

const API = "https://berariw.negattech.com/api/admin_chat_api.php";

const AdminSupport = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [unreadCounts, setUnreadCounts] = useState({});
  const [showNotifications, setShowNotifications] = useState(false);
  const [newMessages, setNewMessages] = useState([]);
  const [lastCheckTime, setLastCheckTime] = useState(null);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const notificationRef = useRef(null);

  // Load all users with their unread counts
  const loadUsers = async () => {
    try {
      const res = await fetch(`${API}?action=get_users`);
      const data = await res.json();
      if (data.success) {
        setUsers(data.users);
        // Get unread counts from the response
        const counts = {};
        data.users.forEach(user => {
          counts[user.id] = user.unread_count || 0;
        });
        setUnreadCounts(counts);
        
        // Also collect any messages with unread count > 0 for notifications
        const unreadMessages = [];
        data.users.forEach(user => {
          if (user.unread_count > 0 && user.last_message) {
            unreadMessages.push({
              id: user.last_message_id || Date.now(),
              user_id: user.id,
              username: user.username,
              message: user.last_message,
              created_at: user.last_message_time || new Date().toISOString(),
              sender_role: 'user'
            });
          }
        });
        setNewMessages(unreadMessages);
      } else {
        setStatus("Failed to load users");
      }
    } catch (err) {
      console.error(err);
      setStatus("Error fetching users");
    }
  };

  // Load messages for a selected user and mark them as read
  const loadMessages = async (userId) => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}?action=get_messages&user_id=${userId}`);
      const data = await res.json();
      if (data.success) {
        setMessages(data.messages);
        
        // Update unread count for this user to 0
        setUnreadCounts(prev => ({
          ...prev,
          [userId]: 0
        }));
        
        // Remove from new messages list
        setNewMessages(prev => prev.filter(msg => msg.user_id !== userId));
        
        // Refresh users list to update unread counts
        loadUsers();
      } else {
        setStatus("Failed to load messages");
      }
    } catch (err) {
      console.error(err);
      setStatus("Error fetching messages");
    } finally {
      setLoading(false);
    }
  };

  // Check for new messages from all users
  const checkNewMessages = async () => {
    try {
      const timestamp = lastCheckTime || new Date(Date.now() - 60000).toISOString();
      const res = await fetch(`${API}?action=get_new_messages&last_check=${encodeURIComponent(timestamp)}`);
      const data = await res.json();
      
      if (data.success && data.new_messages && data.new_messages.length > 0) {
        // Update unread counts
        const newCounts = { ...unreadCounts };
        data.new_messages.forEach(msg => {
          newCounts[msg.user_id] = (newCounts[msg.user_id] || 0) + 1;
        });
        setUnreadCounts(newCounts);
        
        // Add to new messages list for notification
        setNewMessages(prev => {
          const existingIds = new Set(prev.map(m => `${m.user_id}_${m.id}`));
          const uniqueNew = data.new_messages.filter(
            msg => !existingIds.has(`${msg.user_id}_${msg.id}`)
          );
          return [...uniqueNew, ...prev];
        });
        
        // Show browser notification
        if (data.new_messages.length > 0 && Notification.permission === 'granted') {
          const lastMessage = data.new_messages[0];
          new Notification(`New message from ${lastMessage.username || 'User'}`, {
            body: lastMessage.message.length > 100 ? lastMessage.message.substring(0, 100) + '...' : lastMessage.message,
            icon: '/favicon.ico'
          });
        }
        
        // Refresh users list
        loadUsers();
      }
      
      setLastCheckTime(new Date().toISOString());
    } catch (err) {
      console.error("Error checking new messages:", err);
    }
  };

  // Auto-refresh messages every 4 seconds for selected user
  useEffect(() => {
    if (!selectedUser) return;
    loadMessages(selectedUser.id);
    const interval = setInterval(() => loadMessages(selectedUser.id), 4000);
    return () => clearInterval(interval);
  }, [selectedUser]);

  // Check for new messages every 10 seconds
  useEffect(() => {
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    
    checkNewMessages();
    const interval = setInterval(checkNewMessages, 10000);
    return () => clearInterval(interval);
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Click outside to close notifications dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Send message to single user or broadcast
  const sendMessage = async (toAll = false) => {
    if (!text.trim()) return;

    const targetUserIds = toAll
      ? users.map((u) => u.id)
      : selectedUser
      ? [selectedUser.id]
      : [];

    if (targetUserIds.length === 0) {
      setStatus("No user selected or no users available");
      setTimeout(() => setStatus(""), 3000);
      return;
    }

    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_message",
          user_ids: targetUserIds,
          message: text,
          sender_role: "admin",
        }),
      });

      const data = await res.json();
      if (data.success) {
        setStatus(toAll ? "✓ Message broadcasted to all users" : "✓ Message sent");
        setText("");
        if (!toAll && selectedUser) loadMessages(selectedUser.id);
        setTimeout(() => setStatus(""), 3000);
      } else {
        setStatus(data.message || "Failed to send message");
        setTimeout(() => setStatus(""), 3000);
      }
    } catch (err) {
      console.error(err);
      setStatus("Error sending message");
      setTimeout(() => setStatus(""), 3000);
    }
  };

  // Handle user selection
  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setShowNotifications(false);
  };

  // Calculate total unread messages
  const totalUnread = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);

  // Load users on mount
  useEffect(() => {
    loadUsers();
  }, []);

  // Debug: Log state changes
  useEffect(() => {
    console.log('newMessages updated:', newMessages);
    console.log('totalUnread:', totalUnread);
    console.log('showNotifications:', showNotifications);
  }, [newMessages, totalUnread, showNotifications]);

  return (
    <div className="admin-support-page">
      <header className="admin-support-header">
        <span>🛠 Admin Support Chat</span>
        
        {/* Notification Bell */}
        <div className="notification-bell-container" ref={notificationRef}>
          <button 
            className={`notification-bell ${totalUnread > 0 ? 'has-notifications' : ''}`}
            onClick={() => {
              console.log('Bell clicked, toggling showNotifications');
              setShowNotifications(!showNotifications);
            }}
          >
            🔔
            {totalUnread > 0 && (
              <span className="notification-badge">{totalUnread > 99 ? '99+' : totalUnread}</span>
            )}
          </button>
          
          {/* Notifications Dropdown - Always render with visibility control */}
          {showNotifications && (
            <div className="notifications-dropdown">
              <div className="notifications-header">
                <h4>🔔 New Messages</h4>
                {newMessages.length > 0 && (
                  <button 
                    className="mark-all-read"
                    onClick={() => {
                      newMessages.forEach(msg => {
                        fetch(API, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "mark_as_read",
                            user_id: msg.user_id,
                          }),
                        });
                      });
                      setNewMessages([]);
                      setUnreadCounts({});
                      loadUsers();
                    }}
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              
              <div className="notifications-list">
                {newMessages.length === 0 ? (
                  <div className="no-notifications">
                    <span>📭</span>
                    <p>No new messages</p>
                  </div>
                ) : (
                  newMessages.slice(0, 10).map((msg, index) => (
                    <div 
                      key={`${msg.user_id}_${msg.id}_${index}`}
                      className="notification-item"
                      onClick={() => {
                        const user = users.find(u => u.id === msg.user_id);
                        if (user) {
                          handleUserSelect(user);
                        }
                        setShowNotifications(false);
                      }}
                    >
                      <div className="notification-icon">
                        👤
                      </div>
                      <div className="notification-content">
                        <div className="notification-title">
                          {msg.username || `User ${msg.user_id}`}
                        </div>
                        <div className="notification-message">
                          {msg.message && msg.message.length > 60 ? msg.message.substring(0, 60) + '...' : msg.message || 'New message received'}
                        </div>
                        <div className="notification-time">
                          {msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                        </div>
                      </div>
                      {unreadCounts[msg.user_id] > 0 && (
                        <div className="notification-unread-badge">
                          {unreadCounts[msg.user_id]}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
              
              {newMessages.length > 10 && (
                <div className="notifications-footer">
                  <button onClick={() => {
                    setShowNotifications(false);
                  }}>
                    View all {newMessages.length} messages
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="admin-support-chat-container">
        {/* Users list with unread badges */}
        <div className="admin-users-list">
          <h3>Users ({users.length})</h3>
          {users.length === 0 ? (
            <div className="no-users">
              <p>No conversations yet</p>
            </div>
          ) : (
            users.map((u) => (
              <div
                key={u.id}
                className={`admin-user-item ${
                  selectedUser?.id === u.id ? "active" : ""
                }`}
                onClick={() => handleUserSelect(u)}
              >
                <div className="user-info">
                  <span className="user-name">{u.username || u.email || `User ${u.id}`}</span>
                  {unreadCounts[u.id] > 0 && (
                    <span className="user-unread-badge">{unreadCounts[u.id]}</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Chat area */}
        <div className="admin-chat-area">
          {selectedUser ? (
            <>
              <div className="chat-header">
                <h4>Chat with {selectedUser.username || selectedUser.email || `User ${selectedUser.id}`}</h4>
                {unreadCounts[selectedUser.id] > 0 && (
                  <span className="chat-unread-badge">{unreadCounts[selectedUser.id]} unread</span>
                )}
              </div>
              <div className="chat-messages">
                {loading && messages.length === 0 ? (
                  <div className="loading-messages">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="no-messages">
                    <span>💬</span>
                    <p>No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className={`chat-message ${m.sender_role}`}>
                      <div className="message-content">{m.message}</div>
                      <div className="message-time">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>
            </>
          ) : (
            <div className="no-user-selected">
              <span>💬</span>
              <p>Select a user to see messages</p>
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="admin-message-input">
        <input
          placeholder={
            selectedUser
              ? `Message to ${selectedUser.username || selectedUser.email}`
              : "Message to all users (broadcast)"
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) =>
            e.key === "Enter" && !e.shiftKey &&
            sendMessage(selectedUser ? false : true)
          }
        />
        {selectedUser && (
          <button onClick={() => sendMessage(false)} disabled={!text.trim()}>
            Send
          </button>
        )}
        <button onClick={() => sendMessage(true)} disabled={!text.trim()}>
          Broadcast to All
        </button>
      </div>

      {/* Status message */}
      {status && <div className="admin-status">{status}</div>}
    </div>
  );
};

export default AdminSupport;