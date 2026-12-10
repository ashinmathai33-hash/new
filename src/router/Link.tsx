import React from 'react';
import { AppRoutePath } from './routes';

interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: AppRoutePath;
  onNavigate: (to: AppRoutePath) => void;
}

export const Link: React.FC<LinkProps> = ({ to, onNavigate, children, onClick, ...rest }) => (
  <a
    href={`#${to}`}
    onClick={e => {
      e.preventDefault();
      onClick?.(e);
      onNavigate(to);
    }}
    {...rest}
  >
    {children}
  </a>
);
