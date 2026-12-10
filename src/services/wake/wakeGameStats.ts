import { WakeChallengeType, WakeGameAttempt, WakeGameStats } from '../../types';
import { addDaysLocalKey, getLocalDateKey } from '../../utils/dateUtils';
import { storage } from '../storageService';

export function recordWakeGameAttempt(
  gameType: WakeChallengeType,
  durationSeconds: number,
  mistakes: number,
  passed: boolean,
  now: Date = new Date()
): WakeGameStats {
  const stats = storage.getWakeGameStats();
  const today = getLocalDateKey(now);
  const cutoff = addDaysLocalKey(-14, today);

  const attempt: WakeGameAttempt = {
    date: today,
    gameType,
    durationSeconds: Math.round(durationSeconds),
    mistakes,
    passed
  };

  const pruned = [attempt, ...stats.recentAttempts].filter(a => a.date >= cutoff);
  const sameGameRecent = pruned.filter(a => a.gameType === gameType).slice(0, 6);

  let nextDiff = stats.difficultyByGame[gameType] ?? 2;
  if (sameGameRecent.length >= 2) {
    const passCount = sameGameRecent.filter(a => a.passed).length;
    const avgMistakes = sameGameRecent.reduce((s, a) => s + a.mistakes, 0) / sameGameRecent.length;
    if (passCount === sameGameRecent.length && avgMistakes <= 1) {
      nextDiff = Math.min(5, nextDiff + 1);
    } else if (passCount < sameGameRecent.length / 2 || avgMistakes >= 4) {
      nextDiff = Math.max(1, nextDiff - 1);
    }
  }

  const updated: WakeGameStats = {
    difficultyByGame: {
      ...stats.difficultyByGame,
      [gameType]: nextDiff
    },
    recentAttempts: pruned
  };

  storage.saveWakeGameStats(updated);
  return updated;
}
