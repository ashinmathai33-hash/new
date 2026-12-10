import React, { useState } from 'react';
import { AlertOctagon, Brain, CheckCircle2, Footprints, QrCode } from 'lucide-react';
import { AlarmConfig, StatType, WakeChallengeType } from '../../../types';
import { storage } from '../../../services/storageService';
import { recordWakeGameAttempt } from '../../../services/wake/wakeGameStats';
import { ChimpMemoryTest } from '../train/ChimpMemoryTest';
import { StroopTest } from '../train/StroopTest';
import { MathChainGame, PatternPuzzleGame, WordUnscrambleGame } from './BrainWakeGames';
import { BodyStepStage } from './BodyStepStage';
import { QRLockInStage } from './QRLockInStage';

interface WakeGameFlowProps {
  alarm: AlarmConfig;
  isEarlyBird: boolean;
  onComplete: () => void;
  onEmergencyExit: () => void;
  onAwardXP: (amount: number, description: string, stat: StatType) => void;
}

export const WakeGameFlow: React.FC<WakeGameFlowProps> = ({
  alarm,
  isEarlyBird,
  onComplete,
  onEmergencyExit,
  onAwardXP
}) => {
  const pool: WakeChallengeType[] =
    alarm.enabledChallenges.length > 0
      ? alarm.enabledChallenges
      : ['memory', 'stroop', 'math', 'pattern', 'unscramble'];

  const pickChallenge = (exclude?: WakeChallengeType): WakeChallengeType => {
    const filtered = pool.filter(c => c !== exclude);
    const candidates = filtered.length > 0 ? filtered : pool;
    return candidates[Math.floor(Math.random() * candidates.length)];
  };

  const [stage, setStage] = useState<'brain1' | 'brain2' | 'body' | 'lockin' | 'done'>('brain1');
  const [currentGame, setCurrentGame] = useState<WakeChallengeType>(() => pickChallenge());
  const [failedRounds, setFailedRounds] = useState(0);
  const [roundKey, setRoundKey] = useState(0);
  const [roundStartMs, setRoundStartMs] = useState(() => Date.now());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const gameStats = storage.getWakeGameStats();
  const difficulty = gameStats.difficultyByGame[currentGame] ?? 2;
  const roundDuration = 60 + Math.min(30, difficulty * 6); // 66..90s

  const handleBrainResult = (passed: boolean, mistakes: number) => {
    const elapsedSec = Math.max(1, Math.round((Date.now() - roundStartMs) / 1000));
    recordWakeGameAttempt(currentGame, elapsedSec, mistakes, passed);

    if (passed) {
      setStatusMsg(null);
      setFailedRounds(0);
      if (stage === 'brain1') {
        const nextGame = pickChallenge(currentGame);
        setCurrentGame(nextGame);
        setRoundKey(k => k + 1);
        setRoundStartMs(Date.now());
        setStage('brain2');
      } else {
        onAwardXP(15, 'Wake Stage 1 (Brain) Complete', 'focus');
        setStage('body');
      }
      return;
    }

    const nextFails = failedRounds + 1;
    setFailedRounds(nextFails);
    if (nextFails >= 3) {
      const switched = pickChallenge(currentGame);
      setCurrentGame(switched);
      setFailedRounds(0);
      setStatusMsg(`Switched challenge to ${switched} after 3 failed rounds.`);
    } else {
      setStatusMsg(`Round ${nextFails}/3 missed — retry to lock focus.`);
    }
    setRoundKey(k => k + 1);
    setRoundStartMs(Date.now());
  };

  const renderBrainGame = () => {
    const wakeMode = {
      difficulty,
      durationSeconds: roundDuration,
      onStageResult: handleBrainResult
    };
    switch (currentGame) {
      case 'memory':
        return <ChimpMemoryTest key={roundKey} onAwardXP={() => {}} wakeMode={wakeMode} />;
      case 'stroop':
        return <StroopTest key={roundKey} onAwardXP={() => {}} wakeMode={wakeMode} />;
      case 'math':
        return <MathChainGame key={roundKey} {...wakeMode} />;
      case 'pattern':
        return <PatternPuzzleGame key={roundKey} {...wakeMode} />;
      case 'unscramble':
      default:
        return <WordUnscrambleGame key={roundKey} {...wakeMode} />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-md overflow-y-auto p-4 sm:p-6">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Top Bar with Permanent Emergency Exit */}
        <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
              {isEarlyBird ? 'Early Bird Wake Game' : 'Wake Lock-In Sequence'}
            </span>
            <h2 className="text-base font-black text-white">{alarm.label}</h2>
          </div>

          <button
            onClick={onEmergencyExit}
            className="px-3.5 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1.5"
          >
            <AlertOctagon className="w-4 h-4" />
            <span>Emergency Exit</span>
          </button>
        </div>

        {/* Stage Progress Pills */}
        <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
          <div
            className={`p-2.5 rounded-xl border flex items-center gap-1.5 ${
              stage === 'brain1' || stage === 'brain2'
                ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-200'
                : 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>1. Brain ({stage === 'brain1' ? '1/2' : stage === 'brain2' ? '2/2' : 'Done'})</span>
          </div>
          <div
            className={`p-2.5 rounded-xl border flex items-center gap-1.5 ${
              stage === 'body'
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                : stage === 'lockin' || stage === 'done'
                ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>2. Body</span>
          </div>
          <div
            className={`p-2.5 rounded-xl border flex items-center gap-1.5 ${
              stage === 'lockin'
                ? 'bg-purple-500/20 border-purple-500/40 text-purple-200'
                : stage === 'done'
                ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>3. Lock-In</span>
          </div>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200">
            {statusMsg}
          </div>
        )}

        {(stage === 'brain1' || stage === 'brain2') && renderBrainGame()}

        {stage === 'body' && (
          <BodyStepStage
            stepTarget={alarm.stepTarget || 30}
            onComplete={() => {
              onAwardXP(15, 'Wake Stage 2 (Body) Complete', 'stamina');
              setStage('lockin');
            }}
          />
        )}

        {stage === 'lockin' && (
          <QRLockInStage
            onComplete={() => {
              onAwardXP(20, 'Wake Stage 3 (QR Lock-In) Complete', 'discipline');
              setStage('done');
              onComplete();
            }}
          />
        )}

        {stage === 'done' && (
          <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <h3 className="text-lg font-black text-white">You’re Up</h3>
            <p className="text-xs text-slate-300">Have a grounded, steady day.</p>
          </div>
        )}
      </div>
    </div>
  );
};
