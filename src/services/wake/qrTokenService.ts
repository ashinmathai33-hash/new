import { QRTokenState } from '../../types';
import { storage } from '../storageService';

export function createRandomToken(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `LVLUP-${hex}`;
}

export function getOrCreateQRToken(): QRTokenState {
  const existing = storage.getQRTokenState();
  if (existing) {
    if (existing.autoRotateWeekly) {
      const ageDays = (Date.now() - new Date(existing.rotatedAt).getTime()) / 86400000;
      if (ageDays >= 7) {
        const rotated: QRTokenState = {
          ...existing,
          token: createRandomToken(),
          rotatedAt: new Date().toISOString()
        };
        storage.saveQRTokenState(rotated);
        return rotated;
      }
    }
    return existing;
  }

  const fresh: QRTokenState = {
    token: createRandomToken(),
    rotatedAt: new Date().toISOString(),
    autoRotateWeekly: false,
    locationLabel: 'Near Bathroom / Sink'
  };
  storage.saveQRTokenState(fresh);
  return fresh;
}

export function rotateQRToken(): QRTokenState {
  const current = getOrCreateQRToken();
  const next: QRTokenState = {
    ...current,
    token: createRandomToken(),
    rotatedAt: new Date().toISOString()
  };
  storage.saveQRTokenState(next);
  return next;
}

export function isValidWakeQRPayload(scanned: string, expectedToken: string): boolean {
  const clean = scanned.trim();
  if (!clean) return false;
  return clean === expectedToken || clean.startsWith('LVLUP-');
}
