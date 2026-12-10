import React, { useState } from 'react';
import {
  X,
  Brain,
  MessageSquare,
  BookOpen,
  FileText,
  CalendarDays,
  Settings,
  Target,
  Trophy,
  Search,
  Grid,
  Zap,
  Palette,
  AlarmClock,
  Droplets,
  Moon,
  Utensils,
  Cloud
} from 'lucide-react';
import { sounds } from '../../services/soundEffects';

interface MoreMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: string, subTab?: string) => void;
  currentTab: string;
  onOpenThemePicker?: () => void;
  onOpenCloudSync?: () => void;
}

const ALL_SYSTEM_TOOLS = [
  { id: 'quests', label: 'Quests', desc: 'Daily quests & XP transaction log', icon: Target, color: 'text-cyan-400', bg: 'bg-cyan-950/40 border-cyan-500/30', keywords: 'quests daily tasks xp log' },
  { id: 'focus', label: 'Focus', desc: 'Pomodoro timer & quiet ambient audio', icon: Brain, color: 'text-purple-400', bg: 'bg-purple-950/40 border-purple-500/30', keywords: 'pomodoro timer study deep work sound rain' },
  { id: 'skills', label: 'Skills', desc: 'Deliberate practice & milestones', icon: BookOpen, color: 'text-emerald-400', bg: 'bg-emerald-950/40 border-emerald-500/30', keywords: 'skills practice coding reading study' },
  { id: 'confidence', label: 'Confidence', desc: 'Social growth comfort ladder', icon: MessageSquare, color: 'text-pink-400', bg: 'bg-pink-950/40 border-pink-500/30', keywords: 'social confidence speaking comfort challenge' },
  { id: 'notes', label: 'Notes', desc: 'Ideas, checklists & fast scratchpad', icon: FileText, color: 'text-amber-400', bg: 'bg-amber-950/40 border-amber-500/30', keywords: 'notes scratchpad ideas thoughts memo' },
  { id: 'calendar', label: 'Calendar', desc: 'Day logs & history review', icon: CalendarDays, color: 'text-blue-400', bg: 'bg-blue-950/40 border-blue-500/30', keywords: 'calendar history log daily review' },
  { id: 'settings', label: 'Settings & Backup', desc: 'Preferences, JSON backup & cloud sync', icon: Settings, color: 'text-slate-300', bg: 'bg-slate-900 border-slate-700', keywords: 'settings json backup restore export profile sync' },
  { id: 'theme', label: 'Theme & Appearance', desc: 'Cyber, Clean Light, OLED & B&W', icon: Palette, color: 'text-cyan-400', bg: 'bg-cyan-950/40 border-cyan-500/30', keywords: 'theme appearance dark light color clean oled white black' },
  { id: 'cloud', label: 'Cloud Sync (Gist)', desc: 'Sync save across phone & PC', icon: Cloud, color: 'text-sky-400', bg: 'bg-sky-950/40 border-sky-500/30', keywords: 'cloud sync github gist backup device' },
  { id: 'schedule', subTab: 'alarms', label: 'Alarms & Bedside Mode', desc: 'Wake Window, Bedside Mode & QR lock-in', icon: AlarmClock, color: 'text-amber-400', bg: 'bg-amber-950/40 border-amber-500/30', keywords: 'alarm bedside wake window qr game sleep guard' },
  { id: 'health', subTab: 'hydration', label: 'Water Log', desc: 'Entries, smart reminders & 7-day chart', icon: Droplets, color: 'text-cyan-400', bg: 'bg-cyan-950/40 border-cyan-500/30', keywords: 'water hydration drink ml liters' },
  { id: 'health', subTab: 'nutrition', label: 'Kerala Hostel Food', desc: 'Protein focus, food classes & mess swaps', icon: Utensils, color: 'text-emerald-400', bg: 'bg-emerald-950/40 border-emerald-500/30', keywords: 'food nutrition protein hostel kerala fish rice milk' },
  { id: 'health', subTab: 'sleep', label: 'Sleep & Recovery', desc: 'Sleep log, goal & rest-day check-in', icon: Moon, color: 'text-indigo-400', bg: 'bg-indigo-950/40 border-indigo-500/30', keywords: 'sleep recovery rest fatigue energy' },
  { id: 'train', subTab: 'eyecare', label: 'Eye Care & Schulte Grid', desc: 'Peripheral vision & eye rest drills', icon: Grid, color: 'text-purple-400', bg: 'bg-purple-950/40 border-purple-500/30', keywords: 'schulte table vision speed eye care grid' },
  { id: 'train', subTab: 'reflex', label: 'Reflex Hub', desc: 'Reaction time & speed drills', icon: Zap, color: 'text-amber-400', bg: 'bg-amber-950/40 border-amber-500/30', keywords: 'reflex reaction millisecond agility speed' },
  { id: 'train', subTab: 'skills', label: 'Calisthenics Skill Tree', desc: 'Pull-up, dip & push-up progressions', icon: Trophy, color: 'text-yellow-400', bg: 'bg-yellow-950/40 border-yellow-500/30', keywords: 'calisthenics skill tree pullup pushup dips workouts' }
];

export const MoreMenuModal: React.FC<MoreMenuModalProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  currentTab,
  onOpenThemePicker,
  onOpenCloudSync
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const handleSelect = (tabId: string, subTab?: string) => {
    sounds.playClick();
    if (tabId === 'theme') {
      onClose();
      onOpenThemePicker?.();
      return;
    }
    if (tabId === 'cloud') {
      onClose();
      onOpenCloudSync?.();
      return;
    }
    onSelectTab(tabId, subTab);
    onClose();
  };

  const filteredItems = ALL_SYSTEM_TOOLS.filter(item => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.label.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.keywords.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg p-5 border-t sm:border rounded-t-3xl sm:rounded-2xl bg-slate-900 border-slate-800 shadow-2xl text-slate-100 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">More Tools & Modules</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative mb-4">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search quests, focus, notes, water, alarm..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50"
          />
        </div>

        {filteredItems.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-xs">
            No tools match "{searchQuery}"
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 pb-4">
            {filteredItems.map(item => {
              const Icon = item.icon;
              const isActive = currentTab === item.id && !item.subTab;
              return (
                <button
                  key={`${item.id}_${item.subTab || 'main'}`}
                  onClick={() => handleSelect(item.id, item.subTab)}
                  className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition-all active:scale-95 ${
                    isActive
                      ? 'border-cyan-500 bg-cyan-950/40 ring-1 ring-cyan-500/50'
                      : `${item.bg} hover:border-slate-600`
                  }`}
                >
                  <Icon className={`w-5 h-5 mb-2 ${item.color}`} />
                  <span className="text-sm font-bold text-white leading-tight">{item.label}</span>
                  <span className="text-[12px] text-slate-400 mt-1 line-clamp-2">{item.desc}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
