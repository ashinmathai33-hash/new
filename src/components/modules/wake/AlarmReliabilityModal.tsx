import React, { useState } from 'react';
import { AlertTriangle, Bell, CheckCircle2, Smartphone, Volume2, X } from 'lucide-react';
import { sounds } from '../../../services/soundEffects';

interface AlarmReliabilityModalProps {
  onClose: () => void;
}

export const AlarmReliabilityModal: React.FC<AlarmReliabilityModalProps> = ({ onClose }) => {
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [audioChecked, setAudioChecked] = useState(false);

  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const res = await Notification.requestPermission();
      setNotifPerm(res);
    } catch {}
  };

  const testAlarmSound = () => {
    sounds.playTimerDone();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([120, 80, 120]);
      } catch {}
    }
    setAudioChecked(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-amber-400" /> Web Alarm Reliability & Limits
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 space-y-1.5">
          <p className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-400" /> Honest Web Browser Limits
          </p>
          <p className="text-amber-100/80 leading-relaxed">
            A website cannot ring reliably if the browser is closed, the tab is discarded, or battery saver suspends background tabs. Keep <strong>Bedside Mode</strong> open while charging, and always set your phone’s native Clock app as a <strong>Backup Alarm</strong>.
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-cyan-400" />
              Notifications: <strong className="uppercase">{notifPerm}</strong>
            </span>
            {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
              <button
                onClick={requestNotifications}
                className="px-3 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold"
              >
                Enable
              </button>
            )}
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span>Screen Wake Lock API</span>
            <span className={wakeLockSupported ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
              {wakeLockSupported ? 'Supported' : 'Not Supported (keep screen on manually)'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-emerald-400" />
              Alarm Audio & Vibration
            </span>
            <button
              onClick={testAlarmSound}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black flex items-center gap-1"
            >
              {audioChecked && <CheckCircle2 className="w-3.5 h-3.5" />} Test Alarm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
