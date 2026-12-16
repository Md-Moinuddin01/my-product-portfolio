import React from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#FFD600] text-[#080808] font-semibold hover:bg-[#F5C400] shadow-[0_0_24px_-6px_rgba(255,214,0,0.45)] border border-[#FFD600]',
  secondary:
    'bg-[#1E1E1E] text-[#F5F5F5] border border-[#292929] hover:border-[#3A3A3A] hover:bg-[#242424]',
  outline:
    'bg-transparent text-[#F5F5F5] border border-[#292929] hover:border-[#FFD600]/50 hover:text-[#FFD600]',
  ghost:
    'bg-transparent text-[#A1A1AA] border border-transparent hover:bg-[#171717] hover:text-[#F5F5F5]',
  danger:
    'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/40 hover:bg-[#EF4444]/25',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[32px] px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'min-h-[38px] px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'min-h-[44px] px-6 py-2.5 text-sm rounded-xl gap-2',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-colors duration-200 disabled:opacity-50 disabled:pointer-events-none select-none',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
          />
        )}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';
