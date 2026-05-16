import React from 'react';
import { useTheme } from '../hooks/useTheme';

const NavBar: React.FC = () => {
  const { theme } = useTheme();

  return (
    <nav
      style={{
        width: '100%',
        backgroundColor: theme === 'dark' ? '#1a1a1a' : '#ffffff',
        borderBottom: `1px solid ${theme === 'dark' ? '#2f2f2f' : '#e5e7eb'}`,
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        boxShadow: theme === 'dark' 
          ? '0 2px 8px rgba(0,0,0,0.3)' 
          : '0 2px 8px rgba(0,0,0,0.05)'
      }}
    >
      <h1
        style={{
          fontSize: '18px',
          fontWeight: '600',
          color: theme === 'dark' ? '#ececec' : '#111827',
          margin: 0,
          padding: 0,
          letterSpacing: '0.5px'
        }}
      >
        SQL Agent
      </h1>
    </nav>
  );
};

export default NavBar;
