import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, MessageSquare, MoreHorizontal, Edit2, Archive, Trash2, X, Terminal, Moon, Sun, LogOut, ChevronDown } from 'lucide-react';
import ChatMessage from '../components/ChatMessage';
import { useTheme } from '../hooks/useTheme';
import { agentAPI, userAPI } from '../api';
import { useAuth } from '../context/AuthContext';

interface Message {
  role: 'user' | 'agent';
  content: string;
}

interface Chat {
  thread_id: string;
  thread_name: string;
}

const ArchivedChatsPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, logout, username } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [messages, setMessages] = useState<Message[]>([]);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [archivedChats, setArchivedChats] = useState<Chat[]>([]);
  const [chatsLoading, setChatsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Chat options menu state
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameThreadId, setRenameThreadId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    fetchArchivedChats();
  }, []);

  useEffect(() => {
    if (currentThreadId) {
      loadHistory(currentThreadId);
    }
  }, [currentThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setMenuOpenId(null);
      setProfileMenuOpen(false);
    };
    if (menuOpenId || profileMenuOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [menuOpenId, profileMenuOpen]);

  const fetchArchivedChats = async () => {
    setChatsLoading(true);
    try {
      const response = await userAPI.getArchivedChats();
      if (response.data.data.chats) {
        setArchivedChats(response.data.data.chats);
      }
    } catch (error) {
      console.error('Failed to fetch archived chats:', error);
    } finally {
      setChatsLoading(false);
    }
  };

  const loadHistory = async (id: string) => {
    try {
      const response = await agentAPI.getHistory(id);
      if (response.data.data.history) {
        const formattedMessages: Message[] = (response.data.data.history || []).map(([role, content]) => ({
          role: role === 'user' ? 'user' : 'agent',
          content
        }));
        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
  };

  const handleSelectChat = async (selectedThreadId: string) => {
    if (selectedThreadId === currentThreadId) return;

    setMessages([]);
    setCurrentThreadId(selectedThreadId);
  };

  const handleUnarchiveChat = async (tid: string) => {
    try {
      const response = await userAPI.unarchiveChat(tid);
      if (response.data.status === 'success') {
        setArchivedChats(prev => prev.filter(c => c.thread_id !== tid));
        if (currentThreadId === tid) {
          setCurrentThreadId(null);
          setMessages([]);
        }
      }
    } catch (error) {
      console.error('Failed to unarchive chat:', error);
    }
    setMenuOpenId(null);
  };

  const handleDeleteChat = async (tid: string) => {
    try {
      const response = await userAPI.deleteChat(tid);
      if (response.data.status === 'success') {
        setArchivedChats(prev => prev.filter(c => c.thread_id !== tid));
        if (currentThreadId === tid) {
          setCurrentThreadId(null);
          setMessages([]);
        }
      }
    } catch (error) {
      console.error('Failed to delete chat:', error);
    }
    setMenuOpenId(null);
  };

  const openRenameModal = (tid: string, currentName: string) => {
    setRenameThreadId(tid);
    setRenameName(currentName);
    setRenameModalOpen(true);
    setMenuOpenId(null);
  };

  const handleRenameChat = async () => {
    if (!renameThreadId || !renameName.trim()) return;
    try {
      const response = await userAPI.renameChat(renameThreadId, renameName.trim());
      if (response.data.status === 'success') {
        setArchivedChats(prev => prev.map(c =>
          c.thread_id === renameThreadId ? { ...c, thread_name: renameName.trim() } : c
        ));
      }
    } catch (error) {
      console.error('Failed to rename chat:', error);
    }
    setRenameModalOpen(false);
    setRenameThreadId(null);
    setRenameName('');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{
      display: 'flex',
      height: '100%',
      width: '100%',
      backgroundColor: theme === 'dark' ? '#1a1a1a' : '#ffffff'
    }}>
      {/* Left Sidebar */}
      <div style={{
        width: '260px',
        minWidth: '260px',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: theme === 'dark' ? '#171717' : '#f9fafb',
        borderRight: `1px solid ${theme === 'dark' ? '#2f2f2f' : '#e5e7eb'}`
      }}>
        {/* Back Button */}
        <div style={{ padding: '12px' }}>
          <button
            onClick={() => navigate('/chat')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              width: '100%',
              padding: '12px 16px',
              backgroundColor: 'transparent',
              border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
              borderRadius: '8px',
              color: theme === 'dark' ? '#ececec' : '#111827',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            <ChevronLeft size={18} />
            Back to chats
          </button>
        </div>

        {/* Archived Chats List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px' }}>
          <div style={{ padding: '12px 8px', fontSize: '12px', fontWeight: '600', color: theme === 'dark' ? '#8e8e8e' : '#9ca3af', textTransform: 'uppercase' }}>
            Archived Chats
          </div>
          {chatsLoading ? (
            <div style={{ padding: '8px' }}>
              {[1, 2, 3].map(n => (
                <div key={n} style={{ height: '40px', backgroundColor: '#2f2f2f', borderRadius: '8px', marginBottom: '8px' }} />
              ))}
            </div>
          ) : archivedChats.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: theme === 'dark' ? '#8e8e8e' : '#9ca3af' }}>
              <MessageSquare size={24} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
              <p style={{ fontSize: '13px' }}>No archived chats</p>
            </div>
          ) : (
            <div>
              {archivedChats.map((chat) => (
                <div
                  key={chat.thread_id}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    marginBottom: '4px'
                  }}
                >
                  <button
                    onClick={() => handleSelectChat(chat.thread_id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      flex: 1,
                      minWidth: 0,
                      padding: '10px 12px',
                      paddingRight: '38px',
                      backgroundColor: currentThreadId === chat.thread_id ? (theme === 'dark' ? '#2f2f2f' : '#f3f4f6') : 'transparent',
                      border: 'none',
                      borderRadius: '8px',
                      color: theme === 'dark' ? '#ececec' : '#111827',
                      fontSize: '13px',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <MessageSquare size={15} style={{ color: theme === 'dark' ? '#8e8e8e' : '#9ca3af', flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      {chat.thread_name || 'Archived conversation'}
                    </span>
                  </button>

                  {/* 3-dot menu button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpenId(menuOpenId === chat.thread_id ? null : chat.thread_id);
                    }}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      padding: '4px',
                      backgroundColor: 'transparent',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      opacity: menuOpenId === chat.thread_id || currentThreadId === chat.thread_id ? 1 : 0,
                      transition: 'opacity 150ms'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                    onMouseLeave={(e) => {
                      if (menuOpenId !== chat.thread_id && currentThreadId !== chat.thread_id) {
                        e.currentTarget.style.opacity = '0';
                      }
                    }}
                  >
                    <MoreHorizontal size={16} style={{ color: theme === 'dark' ? '#8e8e8e' : '#9ca3af' }} />
                  </button>

                  {/* Dropdown menu */}
                  {menuOpenId === chat.thread_id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        top: '100%',
                        right: '0',
                        marginTop: '4px',
                        backgroundColor: theme === 'dark' ? '#2f2f2f' : '#ffffff',
                        border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                        borderRadius: '8px',
                        padding: '4px 0',
                        zIndex: 100,
                        minWidth: '140px',
                        boxShadow: theme === 'dark' ? '0 4px 12px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.1)'
                      }}
                    >
                      <button
                        onClick={() => openRenameModal(chat.thread_id, chat.thread_name)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          width: '100%',
                          padding: '8px 12px',
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: theme === 'dark' ? '#ececec' : '#111827',
                          fontSize: '13px',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <Edit2 size={14} />
                        Rename
                      </button>
                      <button
                        onClick={() => handleUnarchiveChat(chat.thread_id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          width: '100%',
                          padding: '8px 12px',
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: theme === 'dark' ? '#ececec' : '#111827',
                          fontSize: '13px',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <Archive size={14} />
                        Restore
                      </button>
                      <button
                        onClick={() => handleDeleteChat(chat.thread_id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          width: '100%',
                          padding: '8px 12px',
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: '#ef4444',
                          fontSize: '13px',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '12px', borderTop: `1px solid ${theme === 'dark' ? '#2f2f2f' : '#e5e7eb'}` }}>
          <div style={{ position: 'relative' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setProfileMenuOpen(!profileMenuOpen);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                width: '100%',
                padding: '10px 12px',
                backgroundColor: 'transparent',
                border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                borderRadius: '8px',
                color: theme === 'dark' ? '#ececec' : '#111827',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: '#10a37f',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '13px',
                fontWeight: '600',
                flexShrink: 0
              }}>
                {username ? username.charAt(0).toUpperCase() : 'U'}
              </div>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'left' }}>
                {username || 'User'}
              </span>
              <ChevronDown size={16} style={{ color: theme === 'dark' ? '#8e8e8e' : '#9ca3af', flexShrink: 0 }} />
            </button>

            {profileMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: 'absolute',
                  bottom: '100%',
                  left: '0',
                  right: '0',
                  marginBottom: '8px',
                  backgroundColor: theme === 'dark' ? '#2f2f2f' : '#ffffff',
                  border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                  borderRadius: '8px',
                  padding: '4px 0',
                  zIndex: 100,
                  boxShadow: theme === 'dark' ? '0 4px 12px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.1)'
                }}
              >
                <button
                  onClick={toggleTheme}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: theme === 'dark' ? '#ececec' : '#111827',
                    fontSize: '13px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                  {theme === 'dark' ? 'Light mode' : 'Dark mode'}
                </button>
                <button
                  onClick={() => {
                    navigate('/chat');
                    setProfileMenuOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: theme === 'dark' ? '#ececec' : '#111827',
                    fontSize: '13px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <MessageSquare size={14} />
                  Active chats
                </button>
                <button
                  onClick={handleLogout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#ef4444',
                    fontSize: '13px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <LogOut size={14} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <main style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: theme === 'dark' ? '#1a1a1a' : '#ffffff'
        }}>
          {currentThreadId ? (
            <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto', padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
              {messages.length === 0 ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    backgroundColor: theme === 'dark' ? '#2f2f2f' : '#f3f4f6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '20px'
                  }}>
                    <Terminal size={24} style={{ color: theme === 'dark' ? '#ececec' : '#111827' }} />
                  </div>
                  <h2 style={{
                    fontSize: '22px',
                    fontWeight: '600',
                    color: theme === 'dark' ? '#ececec' : '#111827',
                    marginBottom: '8px'
                  }}>Archived Chat</h2>
                  <p style={{
                    fontSize: '13px',
                    color: theme === 'dark' ? '#8e8e8e' : '#9ca3af',
                    maxWidth: '360px'
                  }}>
                    This chat has been archived. You can restore it from the options menu.
                  </p>
                </div>
              ) : (
                <div>
                  {messages.map((msg, index) => (
                    <ChatMessage key={index} role={msg.role} content={msg.content} />
                  ))}
                  <div ref={messagesEndRef} style={{ height: '24px' }} />
                </div>
              )}
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: theme === 'dark' ? '#8e8e8e' : '#9ca3af' }}>
              <Archive size={32} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <h2 style={{ fontSize: '18px', fontWeight: '600', color: theme === 'dark' ? '#ececec' : '#111827', marginBottom: '8px' }}>Archived Chats</h2>
              <p style={{ fontSize: '14px' }}>Select a chat to view its history</p>
            </div>
          )}
        </main>
      </div>

      {/* Rename Modal */}
      {renameModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          zIndex: 100,
          backgroundColor: 'rgba(0,0,0,0.8)'
        }}>
          <div style={{
            backgroundColor: theme === 'dark' ? '#2f2f2f' : '#ffffff',
            borderRadius: '12px',
            padding: '20px',
            width: '100%',
            maxWidth: '400px',
            border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ color: theme === 'dark' ? '#ececec' : '#111827', fontSize: '16px', fontWeight: '600' }}>Rename chat</h3>
              <button
                onClick={() => { setRenameModalOpen(false); setRenameThreadId(null); }}
                style={{ padding: '4px', backgroundColor: 'transparent', border: 'none', cursor: 'pointer' }}
              >
                <X size={18} style={{ color: theme === 'dark' ? '#8e8e8e' : '#9ca3af' }} />
              </button>
            </div>
            <input
              type="text"
              value={renameName}
              onChange={(e) => setRenameName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRenameChat()}
              style={{
                width: '100%',
                padding: '10px 12px',
                backgroundColor: theme === 'dark' ? '#171717' : '#f3f4f6',
                border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                borderRadius: '8px',
                color: theme === 'dark' ? '#ececec' : '#111827',
                fontSize: '14px',
                outline: 'none',
                marginBottom: '16px'
              }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => { setRenameModalOpen(false); setRenameThreadId(null); }}
                style={{
                  padding: '8px 16px',
                  backgroundColor: 'transparent',
                  border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                  borderRadius: '6px',
                  color: theme === 'dark' ? '#ececec' : '#111827',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleRenameChat}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#10a37f',
                  border: 'none',
                  borderRadius: '6px',
                  color: 'white',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArchivedChatsPage;
