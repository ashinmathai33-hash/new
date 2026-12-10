import React, { useEffect, useRef, useState } from 'react';
import {
  AlarmClock,
  BatteryCharging,
  BellRing,
  CheckCircle2,
  Moon,
  Play,
  Volume2,
  X
} from 'lucide-react';
import { AlarmConfig, AlarmLogEntry, AlarmOutcome, SleepLogEntry, StatType } from '../../../types';
import { storage } from '../../../services/storageService';
import { evaluateWakeWindow } from '../../../services/wake/alarmEngine';
import {
  computeSleepDurationMinutes,
  formatDurationMinutes,
  getLocalDateKey,
  getLocalTimeHHMM
} from '../../../utils/dateUtils';
import { WakeGameFlow } from './WakeGameFlow';

interface BedsideModeViewProps {
  alarm: AlarmConfig;
  onExit: () => void;
  onAwardXP: (amount: number, description: string, stat: StatType) => void;
}

export const BedsideModeView: React.FC<BedsideModeViewProps> = ({
  alarm,
  onExit,
  onAwardXP
}) => {
  const [armed, setArmed] = useState(false);
  const [armedAtHHMM, setArmedAtHHMM] = useState(() => getLocalTimeHHMM());
  const [now, setNow] = useState(() => new Date());
  const [dimOpacity, setDimOpacity] = useState(0.55);
  const [batteryCharging, setBatteryCharging] = useState<boolean | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);

  const [status, setStatus] = useState<'sleeping' | 'window_nudge' | 'ringing' | 'game' | 'early_done_waiting_checkin' | 'checkin_due'>('sleeping');
  const [snoozesUsed, setSnoozesUsed] = useState(0);
  const [snoozeUntilMs, setSnoozeUntilMs] = useState<number | null>(null);
  const [checkInCountdown, setCheckInCountdown] = useState(30);
  const [checkInDeadlineMs, setCheckInDeadlineMs] = useState<number | null>(null);
  const [earlyBirdMinutes, setEarlyBirdMinutes] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const ringIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastNudgeMinRef = useRef<number>(-1);
  const wakeLockRef = useRef<any>(null);
  const ringStartedAtRef = useRef<number>(0);

  const stopRingTone = () => {
    if (ringIntervalRef.current) {
      clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
  };

  const playGentlePulse = (gainLevel: number) => {
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(alarm.soundId === 'warm_pulse' ? 392 : 523.25, ctx.currentTime);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.02, Math.min(0.45, gainLevel)), ctx.currentTime + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.25);
    } catch {}

    if (alarm.vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([120, 100, 120]);
      } catch {}
    }
  };

  const startRampingAlarm = () => {
    stopRingTone();
    ringStartedAtRef.current = Date.now();
    playGentlePulse(0.06);
    ringIntervalRef.current = setInterval(() => {
      const elapsedSec = (Date.now() - ringStartedAtRef.current) / 1000;
      if (elapsedSec > (alarm.maxRingMinutes || 15) * 60) {
        stopRingTone();
        recordOutcome('missed', 'Maximum ring duration reached');
        onExit();
        return;
      }
      const rampRatio = Math.min(1, elapsedSec / Math.max(15, alarm.volumeRampSeconds || 60));
      playGentlePulse(0.06 + rampRatio * 0.34);
    }, 3500);
  };

  const showSecondarySWNotification = (title: string, body: string) => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'hidden') return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    navigator.serviceWorker?.ready
      .then(reg => reg.showNotification(title, { body, tag: 'levelup-alarm', renotify: true } as NotificationOptions))
      .catch(() => {});
  };

  const recordOutcome = (outcome: AlarmOutcome, notes?: string, xpAwarded?: number) => {
    const todayKey = getLocalDateKey();
    const wakeHHMM = getLocalTimeHHMM();
    const sleepMins = computeSleepDurationMinutes(armedAtHHMM, wakeHHMM);
    const entry: AlarmLogEntry = {
      id: `almlog_${Date.now()}`,
      date: todayKey,
      alarmId: alarm.id,
      scheduledTime: alarm.time,
      triggeredAt: armedAtHHMM,
      resolvedAt: wakeHHMM,
      outcome,
      earlyMinutes: earlyBirdMinutes > 0 ? earlyBirdMinutes : undefined,
      sleepMinutesLastNight: sleepMins,
      sleepGuardPassed: sleepMins >= alarm.sleepGoalMinutes,
      xpAwarded,
      notes
    };
    storage.saveAlarmLogs([entry, ...storage.getAlarmLogs()].slice(0, 90));

    if (outcome === 'completed' || outcome === 'early_bird') {
      const existingSleep = storage.getSleepLogs();
      if (!existingSleep.some(s => s.date === todayKey)) {
        const sleepEntry: SleepLogEntry = {
          id: `sleep_bedside_${Date.now()}`,
          date: todayKey,
          bedtime: armedAtHHMM,
          wakeTime: wakeHHMM,
          durationMinutes: sleepMins,
          quality: 4,
          interruptions: 0,
          source: 'bedside',
          notes: 'Auto-logged from Bedside Mode',
          createdAt: new Date().toISOString()
        };
        storage.saveSleepLogs([sleepEntry, ...existingSleep]);
      }
    }
  };

  const armBedsideMode = async () => {
    // Unlock audio context on user tap
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (Ctx) {
        audioCtxRef.current = new Ctx();
        if (audioCtxRef.current.state === 'suspended') await audioCtxRef.current.resume();
      }
    } catch {}

    // Acquire Screen Wake Lock
    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        setWakeLockActive(true);
      } catch {
        setWakeLockActive(false);
      }
    }

    setArmedAtHHMM(getLocalTimeHHMM());
    setArmed(true);
  };

  useEffect(() => {
    if ((navigator as any).getBattery) {
      (navigator as any).getBattery().then((b: any) => {
        setBatteryCharging(Boolean(b.charging));
        b.addEventListener('chargingchange', () => setBatteryCharging(Boolean(b.charging)));
      }).catch(() => {});
    }

    const onVis = async () => {
      if (armed && document.visibilityState === 'visible' && 'wakeLock' in navigator) {
        try {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
          setWakeLockActive(true);
        } catch {}
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      stopRingTone();
      try {
        wakeLockRef.current?.release?.();
      } catch {}
    };
  }, [armed]);

  // Main clock + Wake Window + Check-in loop
  useEffect(() => {
    const t = setInterval(() => {
      const current = new Date();
      setNow(current);
      if (!armed) return;

      const sleepMins = computeSleepDurationMinutes(armedAtHHMM, getLocalTimeHHMM(current));
      const evalRes = evaluateWakeWindow(alarm, current, sleepMins, armedAtHHMM);

      if (status === 'sleeping' || status === 'window_nudge') {
        if (snoozeUntilMs && Date.now() < snoozeUntilMs) return;

        if (evalRes.isPastDeadline) {
          setStatus('ringing');
          startRampingAlarm();
          showSecondarySWNotification(alarm.label, `Deadline ${alarm.time} reached — wake game required.`);
          return;
        }

        if (evalRes.inWakeWindow) {
          const bucket = Math.floor(evalRes.minutesBeforeDeadline / 10);
          if (bucket !== lastNudgeMinRef.current) {
            lastNudgeMinRef.current = bucket;
            setStatus('window_nudge');
            playGentlePulse(0.05);
            showSecondarySWNotification('Wake Window Open', `Play wake game early? ${evalRes.minutesBeforeDeadline}m until ${alarm.time}.`);
          }
        }
      }

      if (status === 'early_done_waiting_checkin' && evalRes.isPastDeadline) {
        setStatus('checkin_due');
        setCheckInCountdown(30);
        setCheckInDeadlineMs(Date.now() + 10 * 60 * 1000); // 10-minute grace
        playGentlePulse(0.08);
      }

      if (status === 'checkin_due' && checkInDeadlineMs && Date.now() > checkInDeadlineMs) {
        // Missed 10-min check-in -> full alarm rings and full game required
        setStatus('ringing');
        startRampingAlarm();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [armed, status, snoozeUntilMs, checkInDeadlineMs, alarm, armedAtHHMM]);

  // 30-second stay-up check-in countdown once user starts confirming
  const [confirmingCheckIn, setConfirmingCheckIn] = useState(false);
  useEffect(() => {
    if (!confirmingCheckIn) return;
    const t = setInterval(() => {
      setCheckInCountdown(prev => {
        if (prev <= 1) {
          setConfirmingCheckIn(false);
          const sleepMins = computeSleepDurationMinutes(armedAtHHMM, getLocalTimeHHMM());
          const guardPassed = sleepMins >= alarm.sleepGoalMinutes;
          const bonus = guardPassed ? Math.min(45, 15 + Math.round(earlyBirdMinutes * 0.5)) : 0;
          if (bonus > 0) {
            onAwardXP(bonus, `Early Bird Wake (${earlyBirdMinutes}m early + sleep goal met)`, 'discipline');
          }
          recordOutcome('early_bird', 'Confirmed stay-up check-in', bonus);
          onExit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [confirmingCheckIn, armedAtHHMM, alarm.sleepGoalMinutes, earlyBirdMinutes, onAwardXP, onExit]);

  if (status === 'game') {
    const isEarly = earlyBirdMinutes > 0;
    return (
      <WakeGameFlow
        alarm={alarm}
        isEarlyBird={isEarly}
        onAwardXP={onAwardXP}
        onComplete={() => {
          stopRingTone();
          if (isEarly) {
            setStatus('early_done_waiting_checkin');
          } else {
            recordOutcome('completed', 'Completed 3-stage wake game', 50);
            onExit();
          }
        }}
        onEmergencyExit={() => {
          stopRingTone();
          recordOutcome('emergency', 'Used emergency exit');
          onExit();
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black text-slate-100 flex flex-col justify-between p-6 select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <AlarmClock className="w-4 h-4 text-amber-400" />
            Deadline {alarm.time} (Window {alarm.wakeWindowMinutes}m)
          </span>
          {batteryCharging === false && (
            <span className="text-amber-300 flex items-center gap-1">
              <BatteryCharging className="w-4 h-4" /> Plug in charger overnight
            </span>
          )}
          {batteryCharging === true && (
            <span className="text-emerald-400 flex items-center gap-1">
              <BatteryCharging className="w-4 h-4" /> Charging
            </span>
          )}
        </div>
        <button
          onClick={() => {
            stopRingTone();
            onExit();
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center gap-1"
        >
          <X className="w-4 h-4" /> Exit Bedside
        </button>
      </div>

      {/* Center OLED Clock */}
      <div className="text-center space-y-4 my-auto" style={{ opacity: dimOpacity }}>
        <div className="text-6xl sm:text-8xl font-mono font-black tracking-tight text-white">
          {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
        <p className="text-xs text-slate-400">
          {now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
        </p>

        {!armed ? (
          <div className="max-w-sm mx-auto space-y-3 pt-4" style={{ opacity: 1 / Math.max(0.4, dimOpacity) }}>
            <button
              onClick={armBedsideMode}
              className="w-full py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg"
            >
              <Moon className="w-4 h-4" /> Tap to Arm Bedside Mode
            </button>
            <p className="text-[12px] text-slate-500">
              Unlocks Web Audio + Screen Wake Lock. Keep this tab open and phone charging. Backup alarm: {alarm.backupAlarmTime}.
            </p>
          </div>
        ) : (
          <div className="space-y-3 pt-2" style={{ opacity: 1 / Math.max(0.4, dimOpacity) }}>
            {status === 'sleeping' && (
              <p className="text-xs text-emerald-400 font-semibold">
                Bedside Armed {wakeLockActive ? '• Screen Wake Lock Active' : '• Keep Screen Awake'}
              </p>
            )}

            {status === 'window_nudge' && (
              <div className="max-w-sm mx-auto p-4 rounded-2xl bg-amber-950/50 border border-amber-500/40 space-y-3">
                <p className="text-xs font-bold text-amber-200">
                  Wake Window Open — ready to wake early?
                </p>
                <p className="text-[12px] text-slate-300">
                  Sleep since arming: {formatDurationMinutes(computeSleepDurationMinutes(armedAtHHMM, getLocalTimeHHMM()))}
                </p>
                <button
                  onClick={() => {
                    const evalRes = evaluateWakeWindow(alarm, new Date());
                    setEarlyBirdMinutes(evalRes.minutesBeforeDeadline);
                    setStatus('game');
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4" /> Start Early Wake Game
                </button>
              </div>
            )}

            {status === 'early_done_waiting_checkin' && (
              <div className="max-w-sm mx-auto p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200">
                Early Bird game complete! A 30-second stay-up check-in will appear at {alarm.time}.
              </div>
            )}

            {status === 'checkin_due' && (
              <div className="max-w-sm mx-auto p-4 rounded-2xl bg-cyan-950/60 border border-cyan-400 space-y-3">
                <p className="text-sm font-black text-white">30-Second Stay-Up Check-In</p>
                {!confirmingCheckIn ? (
                  <button
                    onClick={() => setConfirmingCheckIn(true)}
                    className="w-full py-3 rounded-xl bg-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Hold Awake (Start 30s Check)
                  </button>
                ) : (
                  <div className="text-2xl font-mono font-black text-cyan-300">
                    {checkInCountdown}s
                  </div>
                )}
              </div>
            )}

            {status === 'ringing' && (
              <div className="max-w-sm mx-auto p-5 rounded-2xl bg-rose-950/60 border border-rose-500 space-y-3">
                <div className="flex items-center justify-center gap-2 text-rose-300 font-black text-sm">
                  <BellRing className="w-5 h-5 animate-bounce" /> {alarm.label}
                </div>
                <button
                  onClick={() => {
                    stopRingTone();
                    setEarlyBirdMinutes(0);
                    setStatus('game');
                  }}
                  className="w-full py-3 rounded-xl bg-rose-400 text-slate-950 text-xs font-black"
                >
                  Start 3-Stage Wake Game
                </button>
                {snoozesUsed < alarm.snoozeLimit && (
                  <button
                    onClick={() => {
                      stopRingTone();
                      setSnoozesUsed(s => s + 1);
                      setSnoozeUntilMs(Date.now() + alarm.snoozeMinutes * 60000);
                      setStatus('sleeping');
                      recordOutcome('snoozed', `Snooze ${snoozesUsed + 1}/${alarm.snoozeLimit}`);
                    }}
                    className="w-full py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs font-bold"
                  >
                    Snooze {alarm.snoozeMinutes}m ({alarm.snoozeLimit - snoozesUsed} left)
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Dimmer */}
      <div className="max-w-xs mx-auto w-full flex items-center gap-3 text-xs text-slate-500">
        <Volume2 className="w-4 h-4 shrink-0" />
        <span className="shrink-0">Dim</span>
        <input
          type="range"
          min={0.2}
          max={1}
          step={0.05}
          value={dimOpacity}
          onChange={e => setDimOpacity(Number(e.target.value))}
          className="flex-1 accent-amber-400"
        />
      </div>
    </div>
  );
};
