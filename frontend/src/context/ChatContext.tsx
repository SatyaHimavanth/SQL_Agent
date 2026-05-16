import React, { createContext, useState, useContext } from 'react';

interface ChatContextType {
  threadId: string | null;
  setThreadId: (id: string | null) => void;
  dbName: string | null;
  setDbName: (name: string | null) => void;
  clearChat: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [threadId, setThreadIdState] = useState<string | null>(() => {
    return sessionStorage.getItem('threadId');
  });
  
  const [dbName, setDbNameState] = useState<string | null>(() => {
    return sessionStorage.getItem('dbName');
  });

  const setThreadId = (id: string | null) => {
    if (id) {
      sessionStorage.setItem('threadId', id);
      setThreadIdState(id);
    } else {
      sessionStorage.removeItem('threadId');
      setThreadIdState(null);
    }
  };

  const setDbName = (name: string | null) => {
    if (name) {
      sessionStorage.setItem('dbName', name);
      setDbNameState(name);
    } else {
      sessionStorage.removeItem('dbName');
      setDbNameState(null);
    }
  };

  const clearChat = () => {
    setThreadId(null);
    setDbName(null);
  };

  return (
    <ChatContext.Provider value={{ threadId, setThreadId, dbName, setDbName, clearChat }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return context;
};
