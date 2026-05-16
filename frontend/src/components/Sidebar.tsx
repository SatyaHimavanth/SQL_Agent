import React, { useState, useEffect } from 'react';
import { X, Plus, LogOut, Settings, Moon, Sun, Archive } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import { userAPI } from '../api';
import { useNavigate } from 'react-router-dom';

interface Chat {
  thread_id: string;
  thread_name: string;
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectChat: (threadId: string) => void;
  onNewChat: () => void;
  currentThreadId: string | null;
  onSettingsClick?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  onSelectChat,
  onNewChat,
  currentThreadId,
  onSettingsClick,
}) => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const { clearChat } = useChat();
  const { logout, username } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      fetchChats();
    }
  }, [isOpen]);

  const fetchChats = async () => {
    setLoading(true);
    try {
      const response = await userAPI.getChats();
      if (response.data.data.chats) {
        setChats(response.data.data.chats);
      }
    } catch (error) {
      console.error('Failed to fetch chats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    clearChat();
    onNewChat();
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed lg:static inset-y-0 left-0 w-64 z-50 transform transition-transform duration-300 flex flex-col
          bg-light-sidebar dark:bg-dark-sidebar
          text-light-text-primary dark:text-dark-text-primary
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{ height: isOpen ? '100vh' : 'auto' }}
      >
        {/* Header */}
        <div className="p-4 border-b border-light-sidebar-active dark:border-dark-sidebar-active flex justify-between items-center flex-shrink-0">
          <h1 className="text-xl font-bold">SQL Agent</h1>
          <button
            onClick={onClose}
            className="lg:hidden text-light-text-secondary dark:text-dark-text-secondary hover:text-light-text-primary dark:hover:text-dark-text-primary"
          >
            <X size={24} />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="p-4 border-b border-light-sidebar-active dark:border-dark-sidebar-active flex-shrink-0">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            <Plus size={20} />
            New Chat
          </button>
        </div>

        {/* Chats List */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0">
          {loading ? (
            <p className="text-light-text-secondary dark:text-dark-text-secondary text-sm">Loading chats...</p>
          ) : chats.length === 0 ? (
            <p className="text-light-text-secondary dark:text-dark-text-secondary text-sm">No chats yet</p>
          ) : (
            <div className="space-y-2">
              {chats.map((chat) => (
                <button
                  key={chat.thread_id}
                  onClick={() => {
                    onSelectChat(chat.thread_id);
                    onClose();
                  }}
                  className={`w-full text-left p-3 rounded-lg transition truncate ${currentThreadId === chat.thread_id
                      ? 'bg-blue-600 text-white'
                      : 'bg-light-sidebar-hover dark:bg-dark-sidebar-hover text-light-text-secondary dark:text-dark-text-secondary hover:bg-light-sidebar-active dark:hover:bg-dark-sidebar-active'
                    }`}
                  title={chat.thread_name}
                >
                  {chat.thread_name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-light-sidebar-active dark:border-dark-sidebar-active flex-shrink-0 bg-light-sidebar dark:bg-dark-sidebar">
          {/* Database Info Section */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 12px',
            backgroundColor: theme === 'dark' ? '#2f2f2f' : '#f3f4f6',
            borderRadius: '8px',
            marginBottom: '12px'
          }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#10a37f',
              flexShrink: 0
            }} />
            <span style={{
              flex: 1,
              fontSize: '13px',
              fontWeight: '500',
              color: theme === 'dark' ? '#ececec' : '#111827',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              Database Connected
            </span>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              marginBottom: '8px',
              backgroundColor: theme === 'dark' ? '#2f2f2f' : '#f3f4f6',
              border: 'none',
              borderRadius: '8px',
              color: theme === 'dark' ? '#ececec' : '#111827',
              fontSize: '13px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = theme === 'dark' ? '#3f3f3f' : '#e5e7eb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = theme === 'dark' ? '#2f2f2f' : '#f3f4f6';
            }}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {/* Settings Button */}
          <button
            onClick={() => {
              onSettingsClick?.();
              onClose();
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              marginBottom: '8px',
              backgroundColor: theme === 'dark' ? '#2f2f2f' : '#f3f4f6',
              border: 'none',
              borderRadius: '8px',
              color: theme === 'dark' ? '#ececec' : '#111827',
              fontSize: '13px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = theme === 'dark' ? '#3f3f3f' : '#e5e7eb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = theme === 'dark' ? '#2f2f2f' : '#f3f4f6';
            }}
          >
            <Settings size={16} />
            <span>Settings</span>
          </button>

          {/* Profile Menu */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 12px',
                backgroundColor: theme === 'dark' ? '#2f2f2f' : '#f3f4f6',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = theme === 'dark' ? '#3f3f3f' : '#e5e7eb';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = theme === 'dark' ? '#2f2f2f' : '#f3f4f6';
              }}
            >
              {/* Avatar */}
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: '#10a37f',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '12px',
                fontWeight: 'bold',
                flexShrink: 0
              }}>
                {username?.[0]?.toUpperCase() || 'U'}
              </div>
              <span style={{
                flex: 1,
                textAlign: 'left',
                fontSize: '13px',
                fontWeight: '500',
                color: theme === 'dark' ? '#ececec' : '#111827',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {username || 'User'}
              </span>
            </button>

            {/* Profile Menu Dropdown */}
            {showProfileMenu && (
              <div style={{
                position: 'absolute',
                bottom: '100%',
                left: 0,
                right: 0,
                marginBottom: '8px',
                backgroundColor: theme === 'dark' ? '#2f2f2f' : '#f9fafb',
                border: `1px solid ${theme === 'dark' ? '#424242' : '#e5e7eb'}`,
                borderRadius: '8px',
                overflow: 'hidden',
                boxShadow: theme === 'dark'
                  ? '0 4px 6px rgba(0, 0, 0, 0.4)'
                  : '0 4px 6px rgba(0, 0, 0, 0.1)',
                zIndex: 100
              }}>
                {/* Archived Chats Option */}
                <button
                  onClick={() => {
                    navigate('/archived-chats');
                    setShowProfileMenu(false);
                    onClose();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 12px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    borderBottom: `1px solid ${theme === 'dark' ? '#424242' : '#e5e7eb'}`,
                    color: theme === 'dark' ? '#ececec' : '#111827',
                    fontSize: '13px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = theme === 'dark' ? '#3f3f3f' : '#f3f4f6';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <Archive size={16} />
                  Archived Chats
                </button>

                {/* Logout Option */}
                <button
                  onClick={() => {
                    logout();
                    navigate('/login');
                    setShowProfileMenu(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 12px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#ef4444',
                    fontSize: '13px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = theme === 'dark' ? '#3f3f3f' : '#fecaca';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
