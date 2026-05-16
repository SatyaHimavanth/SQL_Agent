import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
          {label}
        </label>
      )}
      <input
        className={`
          w-full px-3.5 py-2
          rounded-md
          border border-slate-200
          bg-white
          text-sm text-slate-900
          placeholder-slate-400
          transition-smooth
          focus:outline-none focus:ring-2 focus:ring-brand-500/10 focus:border-brand-500
          hover:border-slate-300
          disabled:bg-slate-50
          disabled:text-slate-500
          disabled:cursor-not-allowed
          disabled:border-slate-200
          ${error ? 'border-red-300 focus:border-red-500 focus:ring-red-500/10' : ''}
          ${className}
        `}
        {...props}
      />
      {error && (
        <p className="text-xs font-medium text-red-600 mt-1.5">{error}</p>
      )}
      {helperText && !error && (
        <p className="text-xs text-slate-500 mt-1.5">{helperText}</p>
      )}
    </div>
  );
};

export default Input;
