import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import './Chat.css';

const Chat = ({ socket, user, onClose }) => {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const [typingUser, setTypingUser] = useState(null);
    const [view, setView] = useState('list'); // 'list' or 'chat'
    const [activeChat, setActiveChat] = useState(null); // null = global, object = user
    const [users, setUsers] = useState([]);
    const [onlineUserIds, setOnlineUserIds] = useState(new Set());

    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    // Initial load
    useEffect(() => {
        fetchUsers();
    }, []);

    // Socket listeners
    useEffect(() => {
        if (socket) {
            socket.on('newMessage', (message) => {
                // If in global chat, add message
                if (!activeChat) {
                    setMessages(prev => {
                        // Prevent duplicates
                        if (prev.some(m => m._id === message._id)) return prev;
                        return [...prev, message];
                    });
                }
            });

            socket.on('privateMessage', (message) => {
                const getUserId = (u) => (u && typeof u === 'object') ? (u._id || u.id) : u;
                const safeId = (id) => id ? String(id) : null;
                const activeId = safeId(activeChat?._id || activeChat?.id);
                const senderId = safeId(getUserId(message.sender));
                const recipientId = safeId(getUserId(message.recipient));
                const currentUserId = safeId(user?._id || user?.id);

                // If in private chat with this person:
                // 1. They sent it to me: Sender matches active chat
                // 2. I sent it to them: Recipient matches active chat AND sender is me
                const isRelevantMessage = activeChat && (
                    (senderId === activeId) ||
                    (recipientId === activeId && senderId === currentUserId)
                );

                if (isRelevantMessage) {
                    setMessages(prev => {
                        if (prev.some(m => m._id === message._id)) return prev;
                        return [...prev, message];
                    });
                }
            });

            socket.on('userTyping', (data) => {
                const currentUserId = user?._id || user?.id;
                if (data.userId !== currentUserId) {
                    // Only show if relevant to current chat
                    // Complex logic omitted for simplicity, just show global typing
                    if (!activeChat) setTypingUser(data.userName);
                }
            });

            socket.on('userStopTyping', () => {
                setTypingUser(null);
            });

            socket.on('messageDeleted', (messageId) => {
                setMessages(prev => prev.filter(m => m._id !== messageId));
            });

            socket.on('onlineUsers', (data) => {
                const ids = new Set(data.users.map(u => u.id));
                setOnlineUserIds(ids);
            });
        }

        return () => {
            if (socket) {
                socket.off('newMessage');
                socket.off('privateMessage');
                socket.off('userTyping');
                socket.off('userStopTyping');
                socket.off('messageDeleted');
                socket.off('onlineUsers');
            }
        };
    }, [socket, user, activeChat]);

    // Fetch messages when switching chat
    useEffect(() => {
        if (view === 'chat') {
            fetchMessages();
        }
    }, [view, activeChat]);

    // Auto-scroll
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            // Filter out self
            const currentUserId = user?._id || user?.id;
            setUsers(res.data.filter(u => (u._id || u.id) !== currentUserId));
        } catch (err) {
            console.error('Failed to fetch users', err);
        }
    };

    const fetchMessages = async () => {
        setLoading(true);
        try {
            let url = '/messages';
            if (activeChat) {
                url += `?recipient=${activeChat._id}`;
            }
            const res = await api.get(url);
            setMessages(res.data);
        } catch (err) {
            console.error('Failed to fetch messages', err);
        } finally {
            setLoading(false);
        }
    };

    const handleTyping = () => {
        if (socket && user) {
            socket.emit('typing', {
                userId: user._id || user.id,
                userName: user.name,
                isPrivate: !!activeChat,
                recipientId: activeChat?._id || activeChat?.id
            });

            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

            typingTimeoutRef.current = setTimeout(() => {
                socket.emit('stopTyping', {
                    userId: user._id || user.id,
                    recipientId: activeChat?._id || activeChat?.id
                });
            }, 2000);
        }
    };

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        try {
            const payload = { content: newMessage };
            if (activeChat) {
                payload.recipient = activeChat._id;
            }

            await api.post('/messages', payload);
            setNewMessage('');
        } catch (err) {
            console.error('Failed to send message', err);
        }
    };

    const deleteMessage = async (messageId) => {
        if (!window.confirm("Delete this message?")) return;
        try {
            await api.delete(`/messages/${messageId}`);
        } catch (err) {
            console.error('Failed to delete message', err);
        }
    };

    const selectChat = (chatUser) => {
        setActiveChat(chatUser); // null for Global
        setView('chat');
    };

    const formatTime = (date) => {
        return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // Render User List
    if (view === 'list') {
        return (
            <div className="chat-panel">
                <div className="chat-header">
                    <div className="chat-title">
                        <span className="chat-icon">💬</span>
                        Messages
                    </div>
                    <button className="chat-close" onClick={onClose}>×</button>
                </div>
                <div className="chat-user-list">
                    <div
                        className="chat-user-item global"
                        onClick={() => selectChat(null)}
                    >
                        <div className="chat-user-avatar">🌐</div>
                        <div className="chat-user-info">
                            <div className="chat-user-name">Global Chat</div>
                            <div className="chat-user-status">Everyone</div>
                        </div>
                    </div>

                    <div className="chat-list-divider">Direct Messages</div>

                    {users.map(u => (
                        <div
                            key={u._id}
                            className="chat-user-item"
                            onClick={() => selectChat(u)}
                        >
                            <div className="chat-user-avatar">
                                {getInitials(u.name)}
                                {onlineUserIds.has(u._id) && <span className="online-badge"></span>}
                            </div>
                            <div className="chat-user-info">
                                <div className="chat-user-name">{u.name}</div>
                                <div className="chat-user-email">{u.email}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Render Chat Room
    return (
        <div className="chat-panel">
            <div className="chat-header">
                <div className="chat-back-btn" onClick={() => setView('list')}>
                    ←
                </div>
                <div className="chat-title">
                    {activeChat ? activeChat.name : 'Global Chat'}
                </div>
                <button className="chat-close" onClick={onClose}>×</button>
            </div>

            <div className="chat-messages">
                {loading ? (
                    <div className="chat-loading">Loading...</div>
                ) : messages.length === 0 ? (
                    <div className="chat-empty">
                        <div className="chat-empty-icon">👋</div>
                        <p>No messages yet.</p>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <div
                            key={msg._id}
                            className={`chat-message ${(msg.sender?._id || msg.sender) === (user?._id || user?.id) ? 'own' : ''}`}
                        >
                            <div className="message-avatar">
                                {getInitials(msg.sender?.name)}
                            </div>
                            <div className="message-content">
                                <div className="message-header">
                                    <span className="message-author">{msg.sender?.name || 'Unknown'}</span>
                                    <span className="message-time">{formatTime(msg.createdAt)}</span>
                                </div>
                                <div className="message-text">{msg.content}</div>
                                {(msg.sender?._id || msg.sender) === (user?._id || user?.id) && (
                                    <button
                                        className="message-delete"
                                        onClick={() => deleteMessage(msg._id)}
                                        title="Delete message"
                                    >
                                        🗑️
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
                {typingUser && (
                    <div className="typing-indicator">
                        <span className="typing-dots">
                            <span>.</span><span>.</span><span>.</span>
                        </span>
                        {typingUser} is typing
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <form className="chat-input-form" onSubmit={sendMessage}>
                <input
                    type="text"
                    className="chat-input"
                    placeholder={`Message ${activeChat ? activeChat.name : 'everyone'}...`}
                    value={newMessage}
                    onChange={(e) => {
                        setNewMessage(e.target.value);
                        handleTyping();
                    }}
                />
                <button type="submit" className="chat-send" disabled={!newMessage.trim()}>
                    ➤
                </button>
            </form>
        </div>
    );
};

export default Chat;
