import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

const Card: React.FC<CardProps> = ({ children, className = '', hoverable = false }) => {
  return (
    <div
      className={`
        bg-white
        rounded-lg
        border border-slate-200
        shadow-soft
        transition-smooth
        ${hoverable ? 'hover:shadow-medium hover:border-slate-300' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};

export default Card;
