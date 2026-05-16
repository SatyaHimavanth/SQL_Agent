import React, { createContext, useState, useContext } from 'react';

interface AuthContextType {
  token: string | null;
  username: string | null;
  isAuthenticated: boolean;
  setToken: (token: string | null, username?: string) => void;
  setUsername: (username: string) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setTokenState] = useState<string | null>(() => {
    // Initialize from localStorage immediately
    return localStorage.getItem('auth_token');
  });

  const [username, setUsernameState] = useState<string | null>(() => {
    return localStorage.getItem('username');
  });

  const setToken = (newToken: string | null, newUsername?: string) => {
    if (newToken) {
      localStorage.setItem('auth_token', newToken);
      setTokenState(newToken);
      if (newUsername) {
        localStorage.setItem('username', newUsername);
        setUsernameState(newUsername);
      }
    } else {
      localStorage.removeItem('auth_token');
      setTokenState(null);
    }
  };

  const setUsername = (newUsername: string) => {
    localStorage.setItem('username', newUsername);
    setUsernameState(newUsername);
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('username');
    setToken(null);
    setUsernameState(null);
  };

  return (
    <AuthContext.Provider value={{ token, username, isAuthenticated: !!token, setToken, setUsername, logout, isLoading: false }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
