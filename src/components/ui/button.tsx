'use client';

import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { ButtonHTMLAttributes, forwardRef } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const variantStyles: Record<string, string> = {
  primary: 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-50',
  secondary: 'bg-white text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--bg-subtle)] disabled:opacity-50',
  ghost: 'bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50',
  danger: 'bg-[var(--error)] text-white hover:bg-[#c44a42] disabled:opacity-50',
};

const sizeStyles: Record<string, string> = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-10 px-4 text-[14px]',
  lg: 'h-12 px-5 text-[14px]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, disabled, children, className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-[8px] font-semibold transition-colors duration-[var(--duration-fast)] cursor-pointer',
          'focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2',
          'disabled:cursor-not-allowed',
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      >
        {loading && <Loader2 size={16} className="animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
