import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, RefreshCw, X } from 'lucide-react';
import { QRTokenState } from '../../../types';
import { getOrCreateQRToken, rotateQRToken } from '../../../services/wake/qrTokenService';
import { storage } from '../../../services/storageService';
import { sounds } from '../../../services/soundEffects';

interface PrintableQRViewProps {
  onClose: () => void;
}

export const PrintableQRView: React.FC<PrintableQRViewProps> = ({ onClose }) => {
  const [qrState, setQrState] = useState<QRTokenState>(() => getOrCreateQRToken());
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(qrState.token, {
      width: 280,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' }
    }).then(setQrDataUrl).catch(() => {});
  }, [qrState.token]);

  const handleRotate = () => {
    sounds.playClick();
    setQrState(rotateQRToken());
  };

  const toggleWeeklyRotate = () => {
    const next = { ...qrState, autoRotateWeekly: !qrState.autoRotateWeekly };
    storage.saveQRTokenState(next);
    setQrState(next);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md p-6 rounded-2xl bg-white text-slate-900 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
          <h3 className="text-base font-black">Level Up Wake QR Code</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center space-y-3 py-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Place Away From Bed ({qrState.locationLabel})
          </p>
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="Level Up Wake QR Code"
              className="mx-auto w-56 h-56 border-4 border-slate-900 rounded-xl"
            />
          )}
          <p className="font-mono text-xs font-bold text-slate-700">{qrState.token}</p>
          <p className="text-[12px] text-slate-500">
            Random token only — holds zero personal data. Pair with the 3-minute second scan so photos from bed cannot bypass waking up.
          </p>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-200 print:hidden">
          <label className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>Auto-rotate token weekly</span>
            <input
              type="checkbox"
              checked={qrState.autoRotateWeekly}
              onChange={toggleWeeklyRotate}
              className="w-4 h-4 accent-cyan-600"
            />
          </label>

          <div className="flex gap-2">
            <button
              onClick={handleRotate}
              className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Rotate Token
            </button>
            <button
              onClick={() => window.print()}
              className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print QR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
