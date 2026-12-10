import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble,
  Cloud,
  Command,
  Droplets,
  Eye,
  FileText,
  Navigation,
  Palmtree,
  Search,
  Utensils
} from 'lucide-react';
import { AppRoutePath, ROUTE_TABLE } from '../../router/routes';
import { Modal } from '../../ui';
import { sounds } from '../../services/soundEffects';
import { useSettings } from '../../context/AppContext';

interface CommandAction {
  id: string;
  label: string;
  description: string;
  group: 'Quick action' | 'Navigate';
  keywords: string;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (to: AppRoutePath) => void;
  onQuickWater250: () => void;
  onToggleMinimal: () => void;
  onOpenQuickNote: () => void;
  onOpenCloudSync: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onQuickWater250,
  onToggleMinimal,
  onOpenQuickNote,
  onOpenCloudSync
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { settings, updateSettings } = useSettings();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const actions: CommandAction[] = useMemo(() => {
    const quick: CommandAction[] = [
      {
        id: 'act_water_250',
        label: 'Log +250 ml Water',
        description: 'Quick hydration entry for today',
        group: 'Quick action',
        keywords: 'water drink log hydration +250',
        icon: <Droplets className="w-4 h-4 text-accent" />,
        run: () => {
          onQuickWater250();
          onClose();
        }
      },
      {
        id: 'act_bedside',
        label: 'Start Bedside Mode',
        description: 'Open dim wake clock & alarm screen',
        group: 'Quick action',
        keywords: 'bedside sleep alarm night clock',
        icon: <BedDouble className="w-4 h-4 text-accent" />,
        run: () => {
          onNavigate('/schedule/bedside');
          onClose();
        }
      },
      {
        id: 'act_note',
        label: 'New Quick Note',
        description: 'Capture a thought without leaving this page',
        group: 'Quick action',
        keywords: 'note memo write',
        icon: <FileText className="w-4 h-4 text-accent" />,
        run: () => {
          onClose();
          onOpenQuickNote();
        }
      },
      {
        id: 'act_minimal',
        label: 'Toggle Minimal Today View',
        description: 'Switch between focused Next Action and full Today grid',
        group: 'Quick action',
        keywords: 'minimal today focus simplify',
        icon: <Eye className="w-4 h-4 text-accent" />,
        run: () => {
          onToggleMinimal();
          onClose();
        }
      },
      {
        id: 'act_travel',
        label: settings.travelHangoutMode ? 'Resume Timetable (End Travel Mode)' : 'Enable Travel / Hangout Mode',
        description: 'Pause strict timetable blocks during travel or outings',
        group: 'Quick action',
        keywords: 'travel hangout pause weekend timetable off',
        icon: <Palmtree className="w-4 h-4 text-accent" />,
        run: () => {
          updateSettings({ ...settings, travelHangoutMode: !settings.travelHangoutMode });
          onClose();
        }
      },
      {
        id: 'act_food_toggle',
        label: settings.foodModuleEnabled ? 'Pause Food & Protein Module' : 'Show Food & Protein Module',
        description: 'Hide or restore food logging without deleting your saved logs',
        group: 'Quick action',
        keywords: 'food nutrition pause hide protein',
        icon: <Utensils className="w-4 h-4 text-accent" />,
        run: () => {
          updateSettings({ ...settings, foodModuleEnabled: !settings.foodModuleEnabled });
          onClose();
        }
      },
      {
        id: 'act_sync',
        label: 'Open Cloud Backup & Sync',
        description: 'Manage GitHub Gist or encrypted token sync',
        group: 'Quick action',
        keywords: 'cloud sync gist backup token',
        icon: <Cloud className="w-4 h-4 text-accent" />,
        run: () => {
          onClose();
          onOpenCloudSync();
        }
      }
    ];

    const nav: CommandAction[] = Object.values(ROUTE_TABLE)
      .filter(meta => settings.foodModuleEnabled || meta.path !== '/health/food')
      .map(meta => ({
      id: `nav_${meta.path}`,
      label: meta.title,
      description: meta.parentLabel ? `${meta.parentLabel} · #${meta.path}` : `#${meta.path}`,
      group: 'Navigate',
      keywords: `${meta.title} ${meta.path} ${meta.parentLabel || ''} ${meta.section}`.toLowerCase(),
      icon: <Navigation className="w-4 h-4 text-muted" />,
      run: () => {
        onNavigate(meta.path);
        onClose();
      }
    }));

    return [...quick, ...nav];
  }, [onClose, onNavigate, onOpenCloudSync, onOpenQuickNote, onQuickWater250, onToggleMinimal, settings, updateSettings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions.filter(
      a =>
        a.label.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.keywords.includes(q)
    );
  }, [actions, query]);

  const safeSelectedIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1));

  const handleClose = () => {
    setQuery('');
    setSelectedIndex(0);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[safeSelectedIndex]) {
      e.preventDefault();
      sounds.playClick();
      filtered[safeSelectedIndex].run();
      handleClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Quick Command Bar">
      <div className="space-y-3" onKeyDown={handleKeyDown}>
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Jump to a screen or run an action..."
            aria-label="Search commands and pages"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-[12px] border border-border bg-bg text-[15px] text-fg placeholder:text-muted focus:outline-none focus:border-accent"
          />
        </div>

        <div className="max-h-72 overflow-y-auto overscroll-contain space-y-1">
          {filtered.length === 0 ? (
            <p className="text-[14px] text-muted text-center py-6">No matching pages or actions.</p>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === safeSelectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    sounds.playClick();
                    item.run();
                  }}
                  className={`w-full px-3 py-2.5 rounded-[12px] flex items-center justify-between gap-3 text-left transition-colors ${
                    selected
                      ? 'bg-accent-soft text-fg border border-accent'
                      : 'bg-transparent text-fg border border-transparent hover:bg-raised'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-[10px] bg-raised border border-border flex items-center justify-center shrink-0">
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-fg truncate">{item.label}</p>
                      <p className="text-[12px] text-muted truncate">{item.description}</p>
                    </div>
                  </div>
                  <span className="text-[12px] font-medium text-muted shrink-0">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="pt-2 border-t border-border flex items-center justify-between text-[12px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Command className="w-3.5 h-3.5" /> Up/Down to pick, Enter to run
          </span>
          <span>Esc to close</span>
        </div>
      </div>
    </Modal>
  );
};
