import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  size?: 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  fullWidth = false,
  size = 'md',
  className = '',
  children,
  ...rest
}) => {
  const styleMap: Record<ButtonVariant, React.CSSProperties> = {
    primary: {
      backgroundColor: 'var(--accent)',
      color: 'var(--accent-fg)',
      borderColor: 'transparent'
    },
    secondary: {
      backgroundColor: 'var(--elevated)',
      color: 'var(--text)',
      borderColor: 'var(--border)'
    },
    ghost: {
      backgroundColor: 'transparent',
      color: 'var(--text-muted)',
      borderColor: 'transparent'
    },
    destructive: {
      backgroundColor: 'var(--danger-soft)',
      color: 'var(--danger)',
      borderColor: 'var(--danger)'
    }
  };

  const sizeClass = size === 'lg' ? 'min-h-[48px] px-5 text-[15px]' : 'min-h-[44px] px-4 text-[14px]';

  return (
    <button
      type={rest.type || 'button'}
      style={styleMap[variant]}
      className={`inline-flex items-center justify-center gap-2 rounded-[12px] border font-semibold transition-all disabled:opacity-45 disabled:pointer-events-none ${sizeClass} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
