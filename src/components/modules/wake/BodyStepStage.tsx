import React, { useEffect, useRef, useState } from 'react';
import { Activity, Footprints, Timer } from 'lucide-react';
import { sounds } from '../../../services/soundEffects';
import { startNativeHardwareStepCounter } from '../../../services/native/capacitorBridge';

interface BodyStepStageProps {
  stepTarget: number;
  onComplete: () => void;
}

export const BodyStepStage: React.FC<BodyStepStageProps> = ({ stepTarget, onComplete }) => {
  const [steps, setSteps] = useState(0);
  const [mode, setMode] = useState<'steps' | 'mobility'>('steps');
  const [sensorStatus, setSensorStatus] = useState<'checking' | 'active' | 'fallback'>('checking');
  const [mobilitySeconds, setMobilitySeconds] = useState(120);
  const lastPeakRef = useRef<number>(0);
  const completedRef = useRef<boolean>(false);

  const safeFinish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    sounds.playQuestComplete();
    onComplete();
  };

  useEffect(() => {
    if (mode !== 'steps') return;

    let attached = false;
    let nativeStop: () => void = () => {};
    let unmounted = false;

    const addSteps = (delta: number) => {
      setSteps(prev => {
        const next = prev + delta;
        if (next >= stepTarget) {
          setTimeout(safeFinish, 150);
        }
        return next;
      });
    };

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc) return;
      const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
      const now = Date.now();
      // Peak threshold ~12.2 m/s^2 with 360ms debounce
      if (mag > 12.2 && now - lastPeakRef.current > 360) {
        lastPeakRef.current = now;
        addSteps(1);
      }
      setSensorStatus('active');
    };

    const tryAttach = async () => {
      const native = await startNativeHardwareStepCounter(delta => {
        if (!unmounted) addSteps(delta);
      });
      if (native.active) {
        if (unmounted) {
          native.stop();
          return;
        }
        nativeStop = native.stop;
        setSensorStatus('active');
        return;
      }

      const dm = (window as any).DeviceMotionEvent;
      if (!dm) {
        setSensorStatus('fallback');
        return;
      }
      if (typeof dm.requestPermission === 'function') {
        try {
          const res = await dm.requestPermission();
          if (res !== 'granted') {
            setSensorStatus('fallback');
            return;
          }
        } catch {
          setSensorStatus('fallback');
          return;
        }
      }
      window.addEventListener('devicemotion', onMotion);
      attached = true;
      setTimeout(() => {
        setSensorStatus(curr => (curr === 'checking' ? 'fallback' : curr));
      }, 1800);
    };

    tryAttach();
    return () => {
      unmounted = true;
      nativeStop();
      if (attached) {
        window.removeEventListener('devicemotion', onMotion);
      }
    };
  }, [mode, stepTarget]);

  useEffect(() => {
    if (mode !== 'mobility') return;
    const t = setInterval(() => {
      setMobilitySeconds(prev => {
        if (prev <= 1) {
          safeFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mode]);

  const pct = Math.min(100, Math.round((steps / Math.max(1, stepTarget)) * 100));

  return (
    <div className="p-5 rounded-2xl bg-surface border border-border space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
          <Footprints className="w-4 h-4" /> Stage 2: Body Movement
        </span>
        <button
          onClick={() => setMode(mode === 'steps' ? 'mobility' : 'steps')}
          className="text-[12px] font-bold text-fg underline"
        >
          {mode === 'steps' ? 'Use Quiet 2-Min Mobility Timer' : 'Back to Step Counter'}
        </button>
      </div>

      {mode === 'steps' ? (
        <div className="space-y-4">
          <div className="p-5 rounded-xl bg-bg border border-border text-center space-y-2">
            <p className="text-xs text-muted">
              Walk ~{stepTarget} steps toward your QR code (quiet hostel pace)
            </p>
            <div className="text-4xl font-mono font-black text-emerald-400">
              {steps} <span className="text-sm text-muted">/ {stepTarget}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-surface overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {sensorStatus === 'fallback' && (
            <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 space-y-2 text-xs">
              <p className="text-amber-200">
                Motion sensor unavailable on this browser. Use step taps as you walk or switch to the quiet 2-minute mobility timer.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const next = steps + 5;
                    setSteps(next);
                    if (next >= stepTarget) safeFinish();
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-accent-fg font-black"
                >
                  Tap Every 5 Steps (+5)
                </button>
                <button
                  onClick={() => setMode('mobility')}
                  className="px-4 py-2.5 rounded-xl bg-raised text-fg font-bold flex items-center gap-1"
                >
                  <Timer className="w-3.5 h-3.5" /> 2m Timer
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-5 rounded-xl bg-bg border border-border text-center space-y-3">
          <Activity className="w-8 h-8 text-emerald-400 mx-auto" />
          <p className="text-xs text-fg">
            Quiet hostel mobility: shoulder rolls, calf raises, light stretch while standing.
          </p>
          <div className="text-4xl font-mono font-black text-white">
            {Math.floor(mobilitySeconds / 60)}:{String(mobilitySeconds % 60).padStart(2, '0')}
          </div>
          <p className="text-[12px] text-muted">Completes automatically when timer finishes.</p>
        </div>
      )}
    </div>
  );
};
