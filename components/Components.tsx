import React from 'react';
import { Loader2 } from 'lucide-react';

export const Button = ({ 
  children, 
  onClick, 
  variant = 'gold', 
  className = '', 
  disabled = false, 
  isLoading = false,
  type = 'button'
}: {
  children?: React.ReactNode;
  onClick?: () => void;
  variant?: 'gold' | 'outline' | 'danger' | 'success';
  className?: string;
  disabled?: boolean;
  isLoading?: boolean;
  type?: 'button' | 'submit';
}) => {
  const baseStyles = "relative px-6 py-3 font-semibold tracking-wide transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed uppercase text-sm md:text-base";
  
  const variants = {
    gold: "bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 text-black hover:shadow-[0_0_15px_rgba(212,175,55,0.5)] border border-transparent",
    outline: "bg-transparent border border-gold-500 text-gold-500 hover:bg-gold-500/10",
    danger: "bg-red-900/80 border border-red-500 text-red-100 hover:bg-red-800",
    success: "bg-green-900/80 border border-green-500 text-green-100 hover:bg-green-800"
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`${baseStyles} ${variants[variant]} ${className}`}
    >
      {isLoading ? (
        <span className="flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Processing...
        </span>
      ) : children}
    </button>
  );
};

export const Input = ({ 
  label, 
  value, 
  onChange, 
  placeholder, 
  type = "text", 
  error 
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  placeholder?: string;
  type?: string;
  error?: string;
}) => (
  <div className="mb-4">
    <label className="block text-gold-500 text-xs uppercase tracking-wider mb-2 font-semibold">
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className={`w-full bg-darkGray/80 border ${error ? 'border-red-500' : 'border-gold-500/30'} focus:border-gold-500 text-white px-4 py-3 outline-none transition-colors duration-300 placeholder-gray-600`}
    />
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
);

export const Select = ({ 
  label, 
  value, 
  onChange, 
  options,
  error 
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: string[];
  error?: string;
}) => (
  <div className="mb-4">
    <label className="block text-gold-500 text-xs uppercase tracking-wider mb-2 font-semibold">
      {label}
    </label>
    <div className="relative">
      <select
        value={value}
        onChange={onChange}
        className={`w-full bg-darkGray/80 border ${error ? 'border-red-500' : 'border-gold-500/30'} focus:border-gold-500 text-white px-4 py-3 outline-none transition-colors duration-300 appearance-none`}
      >
        {options.map(opt => (
          <option key={opt} value={opt} className="bg-darkGray text-white">
            {opt}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gold-500">
        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
          <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
        </svg>
      </div>
    </div>
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
);

export const Modal = ({ 
  isOpen, 
  onClose, 
  title, 
  children,
  footer
}: {
  isOpen: boolean;
  onClose?: () => void;
  title: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-darkGray border border-gold-500/50 w-full max-w-md p-6 shadow-[0_0_30px_rgba(0,0,0,0.8)]">
        <h3 className="text-xl md:text-2xl text-gold-500 brand-font mb-4 text-center">{title}</h3>
        <div className="mb-6 text-gray-300">
          {children}
        </div>
        {footer && <div className="mt-4">{footer}</div>}
      </div>
    </div>
  );
};