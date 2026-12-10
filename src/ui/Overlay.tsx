import React from 'react';
import { X } from 'lucide-react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface OverlayProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<OverlayProps> = ({ isOpen, onClose, title, children }) => {
  useBodyScrollLock(isOpen);
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={e => e.stopPropagation()}
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        className="w-full sm:max-w-md rounded-t-[18px] sm:rounded-[16px] border p-5 space-y-4 max-h-[85vh] overflow-y-auto overscroll-contain"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
          <h3 className="text-[18px] font-semibold text-[var(--text)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-[12px] flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--elevated)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const Modal: React.FC<OverlayProps> = ({ isOpen, onClose, title, children }) => {
  useBodyScrollLock(isOpen);
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={e => e.stopPropagation()}
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        className="w-full max-w-lg rounded-[16px] border p-5 space-y-4 max-h-[85vh] overflow-y-auto overscroll-contain"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
          <h3 className="text-[18px] font-semibold text-[var(--text)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-[12px] flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--elevated)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
