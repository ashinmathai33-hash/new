import React from 'react';
import { Check, Contrast, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { AccentColor, AppThemeMode } from '../../types';
import { sounds } from '../../services/soundEffects';
import { Modal } from '../../ui';

export type AppThemeType = AppThemeMode;

interface ThemeOption {
  id: AppThemeType;
  name: string;
  category: 'System' | 'Dark' | 'Light' | 'OLED' | 'Monochrome';
  description: string;
  swatches: {
    bg: string;
    accent: string;
    border: string;
    text: string;
  };
  icon: React.ComponentType<{ className?: string }>;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'system',
    name: 'Follow Device (System)',
    category: 'System',
    description: 'Automatically switches between Dark and Light with your device.',
    swatches: { bg: '#0D1117', accent: '#36C5E8', border: '#303945', text: '#F1F5F9' },
    icon: Monitor
  },
  {
    id: 'dark',
    name: 'Dark',
    category: 'Dark',
    description: 'Calm charcoal surface (#0D1117) with crisp readable contrast.',
    swatches: { bg: '#0D1117', accent: '#36C5E8', border: '#303945', text: '#F1F5F9' },
    icon: Moon
  },
  {
    id: 'light',
    name: 'Light',
    category: 'Light',
    description: 'Clean paper light theme with AA text contrast.',
    swatches: { bg: '#F6F8FA', accent: '#0891B2', border: '#D0D7DE', text: '#0F172A' },
    icon: Sun
  },
  {
    id: 'midnight-abyss',
    name: 'OLED Black',
    category: 'OLED',
    description: 'Pure black background for OLED screens.',
    swatches: { bg: '#000000', accent: '#36C5E8', border: '#262E38', text: '#F1F5F9' },
    icon: Palette
  },
  {
    id: 'monochrome-pattern',
    name: 'Monochrome',
    category: 'Monochrome',
    description: 'High-contrast neutral grey & white.',
    swatches: { bg: '#090B0E', accent: '#F1F5F9', border: '#2E3440', text: '#F8FAFC' },
    icon: Contrast
  }
];

const ACCENT_OPTIONS: { id: AccentColor; label: string; color: string }[] = [
  { id: 'cyan', label: 'Cyan (Default)', color: '#36C5E8' },
  { id: 'emerald', label: 'Emerald', color: '#39B878' },
  { id: 'indigo', label: 'Indigo', color: '#818CF8' }
];

interface ThemePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: AppThemeType;
  onSelectTheme: (theme: AppThemeType) => void;
  currentAccent?: AccentColor;
  onSelectAccent?: (accent: AccentColor) => void;
}

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({
  isOpen,
  onClose,
  currentTheme,
  onSelectTheme,
  currentAccent = 'cyan',
  onSelectAccent
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Appearance">
      <div className="space-y-5">
        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[var(--text-muted)]">Theme</p>
          <div className="space-y-2">
            {THEME_OPTIONS.map(opt => {
              const Icon = opt.icon;
              const selected =
                currentTheme === opt.id ||
                (opt.id === 'dark' && currentTheme === 'cyber-slate') ||
                (opt.id === 'light' && currentTheme === 'clean-light');
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onSelectTheme(opt.id);
                  }}
                  style={{
                    borderColor: selected ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg)'
                  }}
                  className="w-full min-h-[52px] flex items-center justify-between gap-3 p-3 rounded-[12px] border text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      style={{ backgroundColor: opt.swatches.bg, borderColor: opt.swatches.border, color: opt.swatches.accent }}
                      className="w-9 h-9 rounded-[10px] border flex items-center justify-center shrink-0"
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-[var(--text)]">{opt.name}</p>
                      <p className="text-[13px] text-[var(--text-muted)] truncate">{opt.description}</p>
                    </div>
                  </div>
                  {selected && <Check className="w-5 h-5 text-[var(--accent)] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {onSelectAccent && (
          <div className="space-y-2">
            <p className="text-[13px] font-medium text-[var(--text-muted)]">Accent colour</p>
            <div className="grid grid-cols-3 gap-2">
              {ACCENT_OPTIONS.map(acc => {
                const active = currentAccent === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onSelectAccent(acc.id);
                    }}
                    style={{
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg)'
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-[12px] border flex items-center justify-center gap-2 text-[13px] font-medium text-[var(--text)]"
                  >
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: acc.color }} />
                    <span>{acc.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
