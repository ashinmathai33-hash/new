import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Edit2,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import { AppSettings, HydrationState, StatType, TimetableEvent, UserProfile } from '../../../types';
import { storage } from '../../../services/storageService';
import { sounds } from '../../../services/soundEffects';
import { addDaysLocalKey, getLocalDateKey } from '../../../utils/dateUtils';
import { evaluateHydrationReminder } from '../../../services/health/hydrationReminders';
import { Button, Card, ProgressRing, SectionHeader, StatusChip } from '../../../ui';

interface HydrationTabProps {
  profile: UserProfile;
  settings: AppSettings;
  todayEvents: TimetableEvent[];
  onUpdateSettings: (settings: AppSettings) => void;
  onAwardXP: (amount: number, description: string, stat: StatType) => void;
}

export const HydrationTab: React.FC<HydrationTabProps> = ({
  profile,
  settings,
  todayEvents,
  onUpdateSettings,
  onAwardXP
}) => {
  const [hydration, setHydration] = useState<HydrationState>(() => storage.getHydrationState());
  const [customMl, setCustomMl] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [pendingLargeMl, setPendingLargeMl] = useState<number | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editMlValue, setEditMlValue] = useState('');

  const targetMl = hydration.targetMl || 2000;
  const currentMl = hydration.currentMl || 0;
  const reminderStatus = evaluateHydrationReminder(hydration, profile, settings, todayEvents);

  const commitWater = (ml: number, note?: string) => {
    sounds.playWaterDrop();
    const { state, xpAwarded } = storage.addHydrationLog(ml, note);
    setHydration({ ...state });
    if (xpAwarded) {
      onAwardXP(xpAwarded, `Daily Hydration Target Met (${state.targetMl}ml)`, 'recovery');
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customMl, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    if (parsed > 1500) {
      setPendingLargeMl(parsed);
      return;
    }
    commitWater(parsed, customNote);
    setCustomMl('');
    setCustomNote('');
  };

  const handleTargetChange = (nextTarget: number) => {
    sounds.playClick();
    setHydration({ ...storage.setHydrationTarget(nextTarget) });
  };

  const handleSaveEdit = (entryId: string) => {
    const parsed = parseInt(editMlValue, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    sounds.playClick();
    setHydration({ ...storage.updateHydrationLog(entryId, Math.min(5000, parsed)) });
    setEditingEntryId(null);
  };

  const handleDeleteEntry = (entryId: string) => {
    sounds.playClick();
    setHydration({ ...storage.deleteHydrationLog(entryId) });
  };

  const todayKey = getLocalDateKey();
  const weeklyBars = Array.from({ length: 7 }, (_, idx) => {
    const dateKey = addDaysLocalKey(-(6 - idx), todayKey);
    const ml = dateKey === todayKey ? currentMl : hydration.history?.[dateKey] || 0;
    const pct = Math.min(100, Math.round((ml / targetMl) * 100));
    const label = new Date(`${dateKey}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
    return { dateKey, ml, pct, label };
  });

  return (
    <div className="space-y-4">
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SectionHeader title="Daily water" />
            <StatusChip status={currentMl >= targetMl ? 'done' : currentMl > 0 ? 'in_progress' : 'not_started'} />
          </div>

          <select
            value={targetMl}
            onChange={e => handleTargetChange(Number(e.target.value))}
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            className="min-h-[40px] px-3 rounded-[12px] border text-[13px] font-medium"
            aria-label="Daily water target"
          >
            {[1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000].map(ml => (
              <option key={ml} value={ml}>
                Goal: {ml} ml ({(ml / 1000).toFixed(1)} L)
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5">
          <ProgressRing
            value={currentMl}
            max={targetMl}
            label={`${(currentMl / 1000).toFixed(2)} L`}
            sublabel={`of ${(targetMl / 1000).toFixed(1)} L`}
          />

          <div className="flex-1 w-full space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[150, 250, 350, 500].map(ml => (
                <Button key={ml} variant="secondary" onClick={() => commitWater(ml)}>
                  +{ml} ml
                </Button>
              ))}
            </div>

            <form onSubmit={handleCustomSubmit} className="flex flex-col sm:flex-row gap-2">
              <input
                type="number"
                min={10}
                max={5000}
                value={customMl}
                onChange={e => setCustomMl(e.target.value)}
                placeholder="Custom ml"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                className="sm:w-32 min-h-[44px] px-3 rounded-[12px] border text-[15px]"
              />
              <input
                type="text"
                value={customNote}
                onChange={e => setCustomNote(e.target.value)}
                placeholder="Note (optional)"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                className="flex-1 min-h-[44px] px-3 rounded-[12px] border text-[15px]"
              />
              <Button type="submit" variant="primary">
                <Plus className="w-4 h-4" /> Add
              </Button>
            </form>
          </div>
        </div>

        {pendingLargeMl !== null && (
          <div
            style={{ backgroundColor: 'var(--warning-soft)', borderColor: 'var(--warning)' }}
            className="p-3.5 rounded-[12px] border flex flex-wrap items-center justify-between gap-2 text-[14px]"
          >
            <span className="flex items-center gap-2 text-[var(--text)]">
              <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
              Single entry is {pendingLargeMl} ml (over 1,500 ml). Confirm?
            </span>
            <div className="flex gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  commitWater(pendingLargeMl, customNote);
                  setPendingLargeMl(null);
                  setCustomMl('');
                  setCustomNote('');
                }}
              >
                Confirm
              </Button>
              <Button variant="secondary" onClick={() => setPendingLargeMl(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Smart Reminder Banner */}
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Bell className="w-5 h-5 text-[var(--accent)] shrink-0" />
          <div>
            <p className="text-[15px] font-medium text-[var(--text)]">Smart waking-hour reminders</p>
            <p className="text-[13px] text-[var(--text-muted)]">{reminderStatus.nextHint}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={settings.hydrationReminderIntervalMinutes || 90}
            onChange={e =>
              onUpdateSettings({
                ...settings,
                hydrationReminderIntervalMinutes: Number(e.target.value)
              })
            }
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            className="min-h-[40px] px-3 rounded-[12px] border text-[13px]"
          >
            <option value={60}>Every 60m</option>
            <option value={90}>Every 90m</option>
            <option value={120}>Every 2h</option>
          </select>
          <Button
            variant="secondary"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                hydrationRemindersEnabled: !(settings.hydrationRemindersEnabled ?? true)
              })
            }
          >
            {(settings.hydrationRemindersEnabled ?? true) ? 'On' : 'Paused'}
          </Button>
        </div>
      </Card>

      {/* Entries & 7-Day Chart */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <SectionHeader title="Today’s entries" meta={`${hydration.logs?.length || 0}`} />
          {!hydration.logs || hydration.logs.length === 0 ? (
            <p className="text-[14px] text-[var(--text-muted)]">No water logged today yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {hydration.logs.map(entry => {
                const timeLabel = new Date(entry.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                });
                const isEditing = editingEntryId === entry.id;
                return (
                  <div
                    key={entry.id}
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                    className="min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] border text-[14px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[13px] text-[var(--text-muted)] tabular-nums">{timeLabel}</span>
                      {isEditing ? (
                        <input
                          type="number"
                          value={editMlValue}
                          onChange={e => setEditMlValue(e.target.value)}
                          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--accent)', color: 'var(--text)' }}
                          className="w-20 px-2 py-1 rounded-[8px] border text-[14px]"
                        />
                      ) : (
                        <span className="font-semibold text-[var(--text)] tabular-nums">{entry.ml} ml</span>
                      )}
                      {entry.note && <span className="text-[13px] text-[var(--text-muted)] truncate">· {entry.note}</span>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isEditing ? (
                        <>
                          <button type="button" onClick={() => handleSaveEdit(entry.id)} className="p-2 text-[var(--success)]">
                            <Check className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setEditingEntryId(null)} className="p-2 text-[var(--text-muted)]">
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntryId(entry.id);
                              setEditMlValue(String(entry.ml));
                            }}
                            className="p-2 text-[var(--text-muted)] hover:text-[var(--text)]"
                            aria-label="Edit entry"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="p-2 text-[var(--text-muted)] hover:text-[var(--danger)]"
                            aria-label="Delete entry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <SectionHeader title="Last 7 days" />
          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {weeklyBars.map(bar => (
              <div key={bar.dateKey} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                  {bar.ml > 0 ? `${(bar.ml / 1000).toFixed(1)}L` : '0'}
                </span>
                <div
                  style={{ backgroundColor: 'var(--elevated)', borderColor: 'var(--border)' }}
                  className="w-full flex-1 rounded-[8px] border flex items-end overflow-hidden"
                >
                  <div
                    style={{
                      height: `${Math.max(bar.pct, bar.ml > 0 ? 8 : 0)}%`,
                      backgroundColor: bar.ml >= targetMl ? 'var(--success)' : 'var(--accent)'
                    }}
                    className="w-full transition-all duration-300"
                  />
                </div>
                <span className="text-[12px] font-medium text-[var(--text-muted)]">{bar.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
