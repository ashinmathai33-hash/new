import React, { useState } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Play,
  QrCode,
  ShieldCheck
} from 'lucide-react';
import { AlarmConfig, AlarmLogEntry, StatType, WakeChallengeType } from '../../../types';
import { storage } from '../../../services/storageService';
import { sounds } from '../../../services/soundEffects';
import { evaluateWakeWindow } from '../../../services/wake/alarmEngine';
import { formatDurationMinutes } from '../../../utils/dateUtils';
import { AlarmReliabilityModal } from './AlarmReliabilityModal';
import { PrintableQRView } from './PrintableQRView';
import { WakeGameFlow } from './WakeGameFlow';

interface WakeModuleProps {
  onStartBedsideMode: (alarm: AlarmConfig) => void;
  onAwardXP: (amount: number, description: string, stat: StatType) => void;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const CHALLENGE_LABELS: { id: WakeChallengeType; label: string }[] = [
  { id: 'memory', label: 'Memory Sequence' },
  { id: 'stroop', label: 'Stroop Color' },
  { id: 'math', label: 'Math Chain' },
  { id: 'pattern', label: 'Pattern Puzzle' },
  { id: 'unscramble', label: 'Word Unscramble' }
];

export const WakeModule: React.FC<WakeModuleProps> = ({
  onStartBedsideMode,
  onAwardXP
}) => {
  const [alarms, setAlarms] = useState<AlarmConfig[]>(() => storage.getAlarms());
  const [alarmLogs, setAlarmLogs] = useState<AlarmLogEntry[]>(() => storage.getAlarmLogs());
  const [showReliability, setShowReliability] = useState(false);
  const [showQRPrint, setShowQRPrint] = useState(false);
  const [isTestingGame, setIsTestingGame] = useState(false);

  const alarm = alarms[0];
  const profile = storage.getProfile();
  const evalPreview = evaluateWakeWindow(alarm, new Date(), null, profile.sleepTime || '23:30');

  const updateAlarm = (patch: Partial<AlarmConfig>) => {
    const updated = alarms.map((a, i) => (i === 0 ? { ...a, ...patch } : a));
    storage.saveAlarms(updated);
    setAlarms(updated);
  };

  const toggleDay = (day: number) => {
    sounds.playClick();
    const exists = alarm.repeatDays.includes(day);
    const repeatDays = exists
      ? alarm.repeatDays.filter(d => d !== day)
      : [...alarm.repeatDays, day].sort();
    updateAlarm({ repeatDays });
  };

  const toggleChallenge = (id: WakeChallengeType) => {
    sounds.playClick();
    const exists = alarm.enabledChallenges.includes(id);
    if (exists && alarm.enabledChallenges.length <= 1) return;
    const enabledChallenges = exists
      ? alarm.enabledChallenges.filter(c => c !== id)
      : [...alarm.enabledChallenges, id];
    updateAlarm({ enabledChallenges });
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <AlarmClock className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-black text-white">Alarms, Wake Window & Bedside Mode</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Keep Bedside Mode open while charging. Always keep a Backup Clock alarm on your phone.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              sounds.playClick();
              setShowReliability(true);
            }}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-slate-200"
          >
            Reliability Check
          </button>
          <button
            onClick={() => {
              sounds.playClick();
              setShowQRPrint(true);
            }}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-cyan-300 flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5" /> Printable QR
          </button>
          <button
            onClick={() => {
              sounds.playClick();
              onStartBedsideMode(alarm);
            }}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5"
          >
            <BedDouble className="w-4 h-4" /> Start Bedside Mode
          </button>
        </div>
      </div>

      {/* Alarm Configuration */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-slate-300">
            Morning Alarm Settings
          </span>
          <button
            onClick={() => updateAlarm({ enabled: !alarm.enabled })}
            className={`px-3 py-1.5 rounded-xl text-xs font-black border ${
              alarm.enabled
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-950 border-slate-800 text-slate-400'
            }`}
          >
            {alarm.enabled ? 'Alarm Enabled' : 'Alarm Paused'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">Label</label>
            <input
              type="text"
              value={alarm.label}
              onChange={e => updateAlarm({ label: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">Hard Deadline</label>
            <input
              type="time"
              value={alarm.time}
              onChange={e => updateAlarm({ time: e.target.value, backupAlarmTime: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">
              Wake Window ({alarm.wakeWindowMinutes}m before)
            </label>
            <input
              type="range"
              min={0}
              max={120}
              step={5}
              value={alarm.wakeWindowMinutes}
              onChange={e => updateAlarm({ wakeWindowMinutes: Number(e.target.value) })}
              className="w-full accent-amber-400 mt-2"
            />
          </div>
        </div>

        {evalPreview.sleepWarning && (
          <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{evalPreview.sleepWarning}</span>
          </div>
        )}

        {/* Repeat Days */}
        <div>
          <label className="text-[11px] font-bold text-slate-400 block mb-1.5">Repeat Days</label>
          <div className="flex flex-wrap gap-1.5">
            {DAY_LABELS.map((lbl, idx) => {
              const active = alarm.repeatDays.includes(idx);
              return (
                <button
                  key={lbl}
                  onClick={() => toggleDay(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    active
                      ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sleep Goal, Step Target, Ring & Snooze */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">Sleep Guard Goal</label>
            <select
              value={alarm.sleepGoalMinutes}
              onChange={e => updateAlarm({ sleepGoalMinutes: Number(e.target.value) })}
              className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            >
              {[360, 390, 420, 450, 480].map(m => (
                <option key={m} value={m}>
                  {formatDurationMinutes(m)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">Step Target</label>
            <input
              type="number"
              min={10}
              max={150}
              value={alarm.stepTarget}
              onChange={e => updateAlarm({ stepTarget: Math.max(10, Number(e.target.value)) })}
              className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">Snooze Limit / Len</label>
            <div className="flex gap-1">
              <input
                type="number"
                min={0}
                max={5}
                value={alarm.snoozeLimit}
                onChange={e => updateAlarm({ snoozeLimit: Math.max(0, Number(e.target.value)) })}
                className="w-1/2 px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <input
                type="number"
                min={1}
                max={15}
                value={alarm.snoozeMinutes}
                onChange={e => updateAlarm({ snoozeMinutes: Math.max(1, Number(e.target.value)) })}
                className="w-1/2 px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">Max Ring / Ramp</label>
            <select
              value={alarm.maxRingMinutes}
              onChange={e => updateAlarm({ maxRingMinutes: Number(e.target.value) })}
              className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            >
              {[5, 10, 15, 20, 30].map(m => (
                <option key={m} value={m}>
                  {m} min max
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Enabled Brain Challenges */}
        <div>
          <label className="text-[11px] font-bold text-slate-400 block mb-1.5">
            Stage 1 Brain Challenge Types
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CHALLENGE_LABELS.map(ch => {
              const active = alarm.enabledChallenges.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  onClick={() => toggleChallenge(ch.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    active
                      ? 'bg-purple-500/20 border-purple-500/40 text-purple-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mandatory Backup Alarm Confirmation */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className={`w-4 h-4 ${alarm.backupAlarmConfirmed ? 'text-emerald-400' : 'text-amber-400'}`} />
            <span>
              Mandatory Backup Alarm in Phone Clock App ({alarm.backupAlarmTime})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={alarm.backupAlarmTime}
              onChange={e => updateAlarm({ backupAlarmTime: e.target.value })}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
            />
            <button
              onClick={() => updateAlarm({ backupAlarmConfirmed: !alarm.backupAlarmConfirmed })}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 border ${
                alarm.backupAlarmConfirmed
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
              }`}
            >
              {alarm.backupAlarmConfirmed && <CheckCircle2 className="w-3.5 h-3.5" />}
              {alarm.backupAlarmConfirmed ? 'Confirmed' : 'Confirm Backup Set'}
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={() => setIsTestingGame(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 text-cyan-400" /> Practice 3-Stage Wake Game
          </button>
        </div>
      </div>

      {/* Alarm Outcome History */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
          Alarm History ({alarmLogs.length})
        </h4>
        {alarmLogs.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No alarm runs recorded yet.</p>
        ) : (
          <div className="space-y-1.5">
            {alarmLogs.slice(0, 7).map(log => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-400">{log.date}</span>
                  <span className="font-bold text-white capitalize">{log.outcome.replace('_', ' ')}</span>
                  <span className="text-slate-400">at {log.resolvedAt}</span>
                </div>
                {log.xpAwarded ? (
                  <span className="font-mono text-cyan-400 font-bold">+{log.xpAwarded} XP</span>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      {showReliability && <AlarmReliabilityModal onClose={() => setShowReliability(false)} />}
      {showQRPrint && <PrintableQRView onClose={() => setShowQRPrint(false)} />}
      {isTestingGame && (
        <WakeGameFlow
          alarm={alarm}
          isEarlyBird={false}
          onAwardXP={onAwardXP}
          onComplete={() => {
            setIsTestingGame(false);
            setAlarmLogs(storage.getAlarmLogs());
          }}
          onEmergencyExit={() => setIsTestingGame(false)}
        />
      )}
    </div>
  );
};
