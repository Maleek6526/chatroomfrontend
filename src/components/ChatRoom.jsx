import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import EmojiPicker from 'emoji-picker-react';
import { Menu, ArrowDown, Smile } from 'lucide-react';
import io from 'socket.io-client';

const socket = io(process.env.VITE_BACKEND_URL || 'https://your-backend.onrender.com'); // Use env var for deployment
const notificationSound = new Audio('/notification.mp3'); // Optional: Place in frontend/public/

function ChatRoom({ user }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [notificationPermission, setNotificationPermission] = useState(Notification.permission);
  const [users, setUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showUserList, setShowUserList] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);

  // Auto-scroll to latest message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setIsAtBottom(true);
  };

  // Check if scrolled to bottom
  const handleScroll = () => {
    if (chatContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
      setIsAtBottom(scrollTop + clientHeight >= scrollHeight - 10);
    }
  };

  useEffect(() => {
    // Request notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        setNotificationPermission(permission);
      });
    }

    socket.emit('join', { userId: user._id });

    socket.on('loadMessages', (loadedMessages) => {
      setMessages(loadedMessages);
      scrollToBottom();
    });

    socket.on('adminBroadcast', (message) => {
      handleNewMessage(message);
    });

    socket.on('userMessage', (message) => {
      handleNewMessage(message);
    });

    socket.on('userList', (userList) => {
      setUsers(userList);
    });

    socket.on('typing', ({ userId, username }) => {
      if (userId !== user._id) {
        setTypingUsers((prev) => [...new Set([...prev, username])]);
      }
    });

    socket.on('stopTyping', ({ userId, username }) => {
      if (userId !== user._id) {
        setTypingUsers((prev) => prev.filter((name) => name !== username));
      }
    });

    return () => {
      socket.off('loadMessages');
      socket.off('adminBroadcast');
      socket.off('userMessage');
      socket.off('userList');
      socket.off('typing');
      socket.off('stopTyping');
    };
  }, [user._id]);

  const handleNewMessage = (message) => {
    setMessages((prev) => [...prev, message]);
    if (notificationPermission === 'granted' && message.user._id !== user._id) {
      new Notification(`New message from ${message.user.username}`, {
        body: message.text,
        icon: '/icon.png', // Optional: Place in frontend/public/
      });
      notificationSound.play().catch((err) => console.log('Audio error:', err));
    }
    scrollToBottom();
  };

  const sendMessage = () => {
    if (!text) return;
    socket.emit('newMessage', { userId: user._id, text });
    socket.emit('stopTyping', { userId: user._id, username: user.username });
    setText('');
    setShowEmojiPicker(false);
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    if (e.target.value) {
      socket.emit('typing', { userId: user._id, username: user.username });
    } else {
      socket.emit('stopTyping', { userId: user._id, username: user.username });
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  const handleEmojiClick = (emojiObject) => {
    setText((prev) => prev + emojiObject.emoji);
    socket.emit('typing', { userId: user._id, username: user.username });
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`; // Simplified for messaging app feel
  };

  // Generate avatar initials
  const getInitials = (username) => {
    return username ? username.slice(0, 2).toUpperCase() : '??';
  };

  return (
    <div className="w-full h-screen bg-gray-100 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-blue-600 text-white p-4 flex items-center justify-between shadow-md">
        <div className="flex items-center">
          <button
            className="md:hidden mr-2"
            onClick={() => setShowUserList(!showUserList)}
          >
            <Menu size={24} />
          </button>
          <h1 className="text-xl font-semibold">ChatApp</h1>
        </div>
        <div className="text-sm">
          {user.username} {user.isAdmin ? <span className="bg-red-500 text-white px-2 py-1 rounded text-xs">Admin</span> : ''}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* User List (Collapsible on Mobile) */}
        <AnimatePresence>
          {(showUserList || window.innerWidth >= 768) && (
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.3 }}
              className="w-full md:w-1/4 bg-white border-r border-gray-200 p-4 overflow-y-auto"
            >
              <h3 className="text-lg font-semibold mb-3 text-gray-800">Users</h3>
              {users.map((u) => (
                <div
                  key={u._id}
                  className="flex items-center mb-3 p-2 rounded-lg hover:bg-gray-100 transition"
                >
                  <div className="w-10 h-10 bg-blue-500 text-white rounded-full flex items-center justify-center mr-3">
                    {getInitials(u.username)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-800">
                      {u.username} {u.isAdmin ? <span className="bg-red-500 text-white text-xs px-1 rounded">Admin</span> : ''}
                    </div>
                    <div className="text-xs text-gray-500">Online</div>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${u.isOnline ? 'bg-green-500' : 'bg-red-500'}`} />
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col bg-white">
          <div
            className="flex-1 overflow-y-auto p-4"
            ref={chatContainerRef}
            onScroll={handleScroll}
          >
            <AnimatePresence>
              {messages.map((msg) => (
                <motion.div
                  key={msg._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`mb-4 flex ${msg.user._id === user._id ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] sm:max-w-[60%] p-3 rounded-2xl shadow-sm ${
                      msg.user._id === user._id
                        ? 'bg-blue-500 text-white'
                        : msg.user.isAdmin
                        ? 'bg-red-500 text-white'
                        : 'bg-gray-200 text-gray-800'
                    }`}
                  >
                    <div className="text-xs opacity-75 mb-1">
                      {msg.user.username} • {formatTimestamp(msg.timestamp)}
                    </div>
                    <div className="text-sm">{msg.text}</div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>

          {/* Typing Indicator */}
          {typingUsers.length > 0 && (
            <div className="text-sm text-gray-500 italic px-4 mb-2">
              {typingUsers.join(', ')} {typingUsers.length > 1 ? 'are' : 'is'} typing...
            </div>
          )}

          {/* Scroll to Bottom Button */}
          {!isAtBottom && (
            <button
              onClick={scrollToBottom}
              className="fixed bottom-20 right-4 bg-blue-500 text-white p-2 rounded-full shadow-lg hover:bg-blue-600 transition"
            >
              <ArrowDown size={20} />
            </button>
          )}

          {/* Message Input */}
          <div className="p-4 bg-gray-50 border-t border-gray-200">
            {showEmojiPicker && (
              <div className="absolute bottom-16 left-4 sm:left-auto sm:right-4 z-10">
                <EmojiPicker onEmojiClick={handleEmojiClick} />
              </div>
            )}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-2 text-gray-600 hover:text-blue-500 transition"
              >
                <Smile size={24} />
              </button>
              <input
                type="text"
                value={text}
                onChange={handleTyping}
                onKeyPress={handleKeyPress}
                className="flex-1 p-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Type a message"
              />
              <button
                onClick={sendMessage}
                className="bg-blue-500 text-white p-2 rounded-lg hover:bg-blue-600 transition"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChatRoom;