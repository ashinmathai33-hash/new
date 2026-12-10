import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { getOrCreateQRToken, isValidWakeQRPayload } from '../../../services/wake/qrTokenService';
import { sounds } from '../../../services/soundEffects';

interface QRLockInStageProps {
  onComplete: () => void;
}

const STAY_AWAKE_SECONDS = 180; // 3-minute stay-awake check
const FALLBACK_PHRASE = 'I AM UP AND READY FOR TODAY';

export const QRLockInStage: React.FC<QRLockInStageProps> = ({ onComplete }) => {
  const qrState = getOrCreateQRToken();
  const [phase, setPhase] = useState<'scan1' | 'wait3min' | 'scan2'>('scan1');
  const [secondsLeft, setSecondsLeft] = useState(STAY_AWAKE_SECONDS);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [phraseInput, setPhraseInput] = useState('');
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (phase === 'wait3min') {
      stopCamera();
      const t = setInterval(() => {
        setSecondsLeft(prev => {
          if (prev <= 1) {
            setPhase('scan2');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(t);
    }

    let cancelled = false;
    let rafId = 0;

    const startScan = async () => {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera API unavailable. Use the wake phrase fallback below.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const BarcodeDet = (window as any).BarcodeDetector;
        const detector = BarcodeDet ? new BarcodeDet({ formats: ['qr_code'] }) : null;

        const tick = async () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && video.readyState >= 2 && canvas) {
            canvas.width = video.videoWidth || 320;
            canvas.height = video.videoHeight || 240;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

              let decoded: string | null = null;
              if (detector) {
                try {
                  const codes = await detector.detect(canvas);
                  if (codes && codes.length > 0) decoded = codes[0].rawValue;
                } catch {}
              }
              if (!decoded) {
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const code = jsQR(imgData.data, canvas.width, canvas.height);
                if (code?.data) decoded = code.data;
              }

              if (decoded && isValidWakeQRPayload(decoded, qrState.token)) {
                sounds.playQuestComplete();
                stopCamera();
                if (phase === 'scan1') {
                  setScanFeedback('First QR scan verified! Stay awake for 3 minutes.');
                  setSecondsLeft(STAY_AWAKE_SECONDS);
                  setPhase('wait3min');
                } else {
                  onComplete();
                }
                return;
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        setCameraError('Camera access denied or unavailable. Use the wake phrase fallback below.');
      }
    };

    startScan();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      stopCamera();
    };
  }, [phase, qrState.token, onComplete]);

  const handleFallbackPhrase = (e: React.FormEvent) => {
    e.preventDefault();
    if (phraseInput.trim().toUpperCase() === FALLBACK_PHRASE) {
      sounds.playQuestComplete();
      setPhraseInput('');
      if (phase === 'scan1') {
        setPhase('wait3min');
      } else {
        onComplete();
      }
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
          <QrCode className="w-4 h-4" />
          {phase === 'scan1'
            ? 'Stage 3A: Bathroom QR Scan'
            : phase === 'wait3min'
            ? 'Stage 3B: 3-Minute Stay-Awake Check'
            : 'Stage 3C: Second Confirmation Scan'}
        </span>
      </div>

      {scanFeedback && phase === 'wait3min' && (
        <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {scanFeedback}
        </div>
      )}

      {phase === 'wait3min' ? (
        <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-3">
          <ShieldCheck className="w-8 h-8 text-cyan-400 mx-auto" />
          <p className="text-xs text-slate-300">
            Splash water, brush, or stretch. A second QR scan unlocks in:
          </p>
          <div className="text-4xl font-mono font-black text-white">
            {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
          </div>
          <p className="text-[12px] text-slate-500">
            Prevents scanning a photo from bed and going back to sleep.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {!cameraError ? (
            <div className="relative rounded-xl overflow-hidden bg-black border border-slate-800 aspect-video max-h-64 mx-auto flex items-center justify-center">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
              <div className="absolute bottom-2 left-2 right-2 px-3 py-1.5 rounded-lg bg-slate-950/80 text-[12px] text-slate-200 flex items-center gap-2">
                <Camera className="w-3.5 h-3.5 text-cyan-400" />
                <span>Point camera at your printed Level Up QR ({qrState.locationLabel})</span>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200">
              {cameraError}
            </div>
          )}

          {/* Always-available fallback */}
          <form onSubmit={handleFallbackPhrase} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <p className="text-[12px] text-slate-400">
              Camera blocked? Type exact phrase: <span className="font-mono text-cyan-300">{FALLBACK_PHRASE}</span>
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={phraseInput}
                onChange={e => setPhraseInput(e.target.value)}
                placeholder="Type wake phrase"
                className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-400 text-slate-950 text-xs font-black"
              >
                Verify
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
