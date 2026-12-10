import React, { useState } from 'react';
import { BedDouble, CheckCircle2, HeartPulse, Moon, ShieldCheck, Trash2 } from 'lucide-react';
import { AppSettings, RecoveryCheckIn, SleepLogEntry, StatType, UserProfile } from '../../../types';
import { storage } from '../../../services/storageService';
import { sounds } from '../../../services/soundEffects';
import {
  computeSleepDurationMinutes,
  formatDurationMinutes,
  getLocalDateKey
} from '../../../utils/dateUtils';

interface SleepRecoveryTabProps {
  profile: UserProfile;
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  onAwardXP: (amount: number, description: string, stat: StatType) => void;
}

export const SleepRecoveryTab: React.FC<SleepRecoveryTabProps> = ({
  profile,
  settings,
  onUpdateSettings,
  onAwardXP
}) => {
  const [sleepLogs, setSleepLogs] = useState<SleepLogEntry[]>(() => storage.getSleepLogs());
  const [checkIns, setCheckIns] = useState<RecoveryCheckIn[]>(() => storage.getRecoveryCheckIns());

  const todayKey = getLocalDateKey();
  const [bedtime, setBedtime] = useState(profile.sleepTime || '23:30');
  const [wakeTime, setWakeTime] = useState(profile.wakeTime || '06:30');
  const [quality, setQuality] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [interruptions, setInterruptions] = useState(0);
  const [sleepNote, setSleepNote] = useState('');

  const todayCheckIn = checkIns.find(c => c.date === todayKey) || {
    date: todayKey,
    energy: 3 as const,
    soreness: 2 as const,
    isRestDay: false,
    note: '',
    updatedAt: new Date().toISOString()
  };

  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(todayCheckIn.energy);
  const [soreness, setSoreness] = useState<1 | 2 | 3 | 4 | 5>(todayCheckIn.soreness);
  const [isRestDay, setIsRestDay] = useState<boolean>(todayCheckIn.isRestDay);
  const [recoveryNote, setRecoveryNote] = useState<string>(todayCheckIn.note || '');

  const sleepGoalMinutes = settings.sleepGoalMinutes || 420;
  const previewDuration = computeSleepDurationMinutes(bedtime, wakeTime);

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    const alreadyLoggedToday = sleepLogs.some(s => s.date === todayKey);
    const entry: SleepLogEntry = {
      id: `sleep_${Date.now()}`,
      date: todayKey,
      bedtime,
      wakeTime,
      durationMinutes: previewDuration,
      quality,
      interruptions: Math.max(0, interruptions),
      source: 'manual',
      notes: sleepNote.trim() || undefined,
      createdAt: new Date().toISOString()
    };

    const next = [entry, ...sleepLogs.filter(s => s.date !== todayKey)];
    storage.saveSleepLogs(next);
    setSleepLogs(next);
    sounds.playQuestComplete();

    // Honest rule: never reward skipping sleep; reward honest log + meeting goal once/day
    if (!alreadyLoggedToday) {
      if (previewDuration >= sleepGoalMinutes) {
        onAwardXP(20, `Logged ${formatDurationMinutes(previewDuration)} sleep (met goal)`, 'recovery');
      } else {
        onAwardXP(10, `Logged ${formatDurationMinutes(previewDuration)} sleep honestly`, 'awareness');
      }
    }
  };

  const handleSaveRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedCheckIn: RecoveryCheckIn = {
      date: todayKey,
      energy,
      soreness,
      isRestDay,
      note: recoveryNote.trim() || undefined,
      updatedAt: new Date().toISOString()
    };
    const next = [updatedCheckIn, ...checkIns.filter(c => c.date !== todayKey)];
    storage.saveRecoveryCheckIns(next);
    setCheckIns(next);
    sounds.playClick();
  };

  const avgMinutes =
    sleepLogs.length > 0
      ? Math.round(sleepLogs.slice(0, 7).reduce((s, x) => s + x.durationMinutes, 0) / Math.min(7, sleepLogs.length))
      : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sleep Logger */}
        <form onSubmit={handleSaveSleep} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Moon className="w-5 h-5 text-indigo-400" /> Sleep Log & Sleep Guard
              </h3>
              <p className="text-xs text-slate-400">
                Early Bird Wake Window XP unlocks only when sleep meets your goal.
              </p>
            </div>
            <select
              value={sleepGoalMinutes}
              onChange={e => onUpdateSettings({ ...settings, sleepGoalMinutes: Number(e.target.value) })}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-indigo-300"
            >
              {[360, 390, 420, 450, 480, 510].map(m => (
                <option key={m} value={m}>
                  Goal: {formatDurationMinutes(m)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">Bedtime</label>
              <input
                type="time"
                value={bedtime}
                onChange={e => setBedtime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">Wake Time</label>
              <input
                type="time"
                value={wakeTime}
                onChange={e => setWakeTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400">Computed Sleep Duration</span>
            <span
              className={`font-mono font-black ${
                previewDuration >= sleepGoalMinutes ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {formatDurationMinutes(previewDuration)}
              {previewDuration >= sleepGoalMinutes ? ' • Goal Met' : ' • Below Goal'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">Quality (1–5)</label>
              <div className="flex gap-1">
                {([1, 2, 3, 4, 5] as const).map(q => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuality(q)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                      quality === q
                        ? 'bg-indigo-500/25 border-indigo-400 text-indigo-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">Wake-ups</label>
              <input
                type="number"
                min={0}
                max={20}
                value={interruptions}
                onChange={e => setInterruptions(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
          </div>

          <input
            type="text"
            value={sleepNote}
            onChange={e => setSleepNote(e.target.value)}
            placeholder="Optional note (e.g., quiet hostel night, late lab)"
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
          >
            <BedDouble className="w-4 h-4" /> Save Sleep Log
          </button>
        </form>

        {/* Recovery & Rest Day Protection */}
        <form onSubmit={handleSaveRecovery} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-emerald-400" /> Recovery & Rest Check-In
            </h3>
            <p className="text-xs text-slate-400">
              Rest is a valid day and never breaks your progress.
            </p>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">Energy (1 low – 5 high)</label>
            <div className="grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as const).map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setEnergy(v)}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    energy === v
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">Soreness (1 fresh – 5 heavy)</label>
            <div className="grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as const).map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSoreness(v)}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    soreness === v
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsRestDay(!isRestDay)}
            className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
              isRestDay
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                : 'bg-slate-950 border-slate-800 text-slate-300'
            }`}
          >
            <span className="flex items-center gap-2 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Mark Today as an Active Rest Day
            </span>
            <span className="text-[10px] font-black uppercase">
              {isRestDay ? 'Rest Active' : 'Training Day'}
            </span>
          </button>

          <input
            type="text"
            value={recoveryNote}
            onChange={e => setRecoveryNote(e.target.value)}
            placeholder="Recovery note for Today screen (optional)"
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> Save Recovery Status
          </button>
        </form>
      </div>

      {/* Sleep History */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
            Recent Sleep Logs
          </h4>
          {avgMinutes > 0 && (
            <span className="text-xs font-mono text-indigo-300">
              7-day avg: {formatDurationMinutes(avgMinutes)}
            </span>
          )}
        </div>

        {sleepLogs.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No sleep logs recorded yet.</p>
        ) : (
          <div className="space-y-1.5">
            {sleepLogs.slice(0, 7).map(log => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-slate-400">{log.date}</span>
                  <span className="font-bold text-white">
                    {formatDurationMinutes(log.durationMinutes)}
                  </span>
                  <span className="text-slate-400">
                    ({log.bedtime} → {log.wakeTime})
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300">
                    Q{log.quality}/5
                  </span>
                </div>
                <button
                  onClick={() => {
                    const next = sleepLogs.filter(s => s.id !== log.id);
                    storage.saveSleepLogs(next);
                    setSleepLogs(next);
                  }}
                  className="p-1 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
