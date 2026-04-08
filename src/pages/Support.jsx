import React, { useEffect, useState, useContext, useRef, useCallback } from "react";
import { AuthContext } from "../context/AuthContext";
import "./support.css";

const API = "https://berariw.negattech.com/api/support_chat_api.php";

const Support = ({ updateUnreadBadge }) => {
  const { user } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const bottomRef = useRef(null);
  const mountedRef = useRef(true);

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    return date.toLocaleDateString();
  };

  // ================= Load Messages =================
  const loadMessages = useCallback(async () => {
    if (!user?.id || !mountedRef.current) return;
    try {
      const res = await fetch(`${API}?action=get_messages&user_id=${user.id}`);
      if (!mountedRef.current) return;

      const data = await res.json();
      if (data.success) {
        setMessages((data.messages || []).filter(Boolean));
        setError(null);
        // Mark admin messages as read immediately after loading
        markAsRead();
      }
    } catch (err) {
      console.error("Failed to load messages:", err);
      if (mountedRef.current) setError("Connection error");
    }
  }, [user?.id]);

  // ================= Send Message =================
  const sendMessage = useCallback(async () => {
    if (!text.trim() || sending || !user?.id) return;

    const tempId = Date.now();
    const tempMessage = {
      id: tempId,
      message: text,
      sender_role: "user",
      created_at: new Date().toISOString(),
      temp: true,
    };

    setMessages(prev => [...prev, tempMessage]);
    const messageText = text;
    setText("");
    setSending(true);

    const formData = new URLSearchParams();
    formData.append("action", "send_message");
    formData.append("user_id", user.id);
    formData.append("message", messageText);
    formData.append("sender_role", "user");

    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
      });
      const data = await res.json();
      if (!mountedRef.current) return;

      if (!data.success) {
        setMessages(prev => prev.filter(msg => msg.id !== tempId));
        setError(data.message || "Failed to send message");
        setText(messageText);
      } else {
        setMessages(prev => prev.map(msg => msg.id === tempId ? { ...msg, temp: false } : msg));
        // Optional: reload messages to get any new admin replies
        loadMessages();
      }
    } catch (err) {
      console.error(err);
      if (mountedRef.current) {
        setMessages(prev => prev.filter(msg => msg.id !== tempId));
        setError("Network error");
        setText(messageText);
      }
    } finally {
      if (mountedRef.current) setSending(false);
    }
  }, [text, sending, user?.id, loadMessages]);

  // ================= Mark Admin Messages as Read =================
  const markAsRead = useCallback(async () => {
    if (!user?.id) return;
    try {
      await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ action: "mark_as_read", user_id: user.id }),
      });
      if (updateUnreadBadge) updateUnreadBadge(0);
    } catch (err) {
      console.error("Failed to mark as read:", err);
    }
  }, [user?.id, updateUnreadBadge]);

  // ================= Scroll to bottom =================
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ================= Load messages once on mount =================
  useEffect(() => {
    mountedRef.current = true;
    if (user?.id) loadMessages();

    return () => {
      mountedRef.current = false;
    };
  }, [user?.id, loadMessages]);

  const handleKeyPress = useCallback(
    e => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    },
    [sendMessage]
  );

  return (
    <div className="support-page">
      <header className="support-header">
        <span>🆘 Customer Support</span>
        <div className="support-contacts">
          <a href="https://t.me/berariwsupport" target="_blank" rel="noopener noreferrer" className="support-btn telegram">📱 Telegram</a>
          <a href="tel:0928651590" className="support-btn phone">📞 Call</a>
        </div>
      </header>

      {error && (
        <div className="support-error">
          {error} <button onClick={loadMessages}>Retry</button>
        </div>
      )}

      <div className="support-chat">
        {messages.length === 0 ? (
          <div className="no-messages">No messages yet. Start the conversation!</div>
        ) : (
          messages.map(m => (
            <div
              key={m.id}
              className={`chat-bubble ${m.sender_role === "admin" ? "admin" : "user"} ${m.temp ? "temp" : ""}`}
            >
              <div className="message-text">{m.message}</div>
              <div className="message-time">{formatTime(m.created_at)}</div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <footer className="support-input">
        <input
          placeholder="Type your message..."
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyPress}
          disabled={sending}
        />
        <button onClick={sendMessage} disabled={sending || !text.trim()}>
          {sending ? "..." : "Send"}
        </button>
      </footer>
    </div>
  );
};

export default Support;