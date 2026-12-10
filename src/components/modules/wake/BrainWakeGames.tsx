import React, { useEffect, useRef, useState } from 'react';
import { Calculator, Puzzle, Type } from 'lucide-react';
import { sounds } from '../../../services/soundEffects';

export interface BrainStageProps {
  difficulty: number; // 1..5
  durationSeconds: number; // 60..90
  onStageResult: (passed: boolean, mistakes: number) => void;
}

/* ============================================================
   1. MATH CHAIN GAME
   ============================================================ */
export const MathChainGame: React.FC<BrainStageProps> = ({
  difficulty,
  durationSeconds,
  onStageResult
}) => {
  const targetSolved = 4 + difficulty;
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [solved, setSolved] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'ok' | 'err' | null>(null);
  const doneRef = useRef(false);

  const makeProblem = (diff: number) => {
    const maxA = 10 + diff * 12;
    const a = Math.floor(Math.random() * maxA) + 6;
    const b = Math.floor(Math.random() * (8 + diff * 6)) + 3;
    const c = Math.floor(Math.random() * (6 + diff * 3)) + 2;
    if (diff >= 3 && Math.random() > 0.45) {
      const m1 = Math.floor(Math.random() * (4 + diff)) + 2;
      const m2 = Math.floor(Math.random() * 8) + 3;
      return { prompt: `${m1} × ${m2} + ${c}`, answer: m1 * m2 + c };
    }
    return { prompt: `${a} + ${b} − ${c}`, answer: a + b - c };
  };

  const [problem, setProblem] = useState(() => makeProblem(difficulty));

  useEffect(() => {
    const t = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            onStageResult(false, mistakes);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mistakes, onStageResult]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (doneRef.current) return;
    const val = parseInt(input.trim(), 10);
    if (val === problem.answer) {
      sounds.playClick();
      const nextSolved = solved + 1;
      setSolved(nextSolved);
      setInput('');
      setFeedback('ok');
      setTimeout(() => setFeedback(null), 300);
      if (nextSolved >= targetSolved) {
        doneRef.current = true;
        onStageResult(true, mistakes);
        return;
      }
      setProblem(makeProblem(difficulty));
    } else {
      sounds.playReflexBeep(false);
      setMistakes(m => m + 1);
      setTimeLeft(t => Math.max(0, t - 5));
      setFeedback('err');
      setInput('');
      setTimeout(() => setFeedback(null), 400);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
          <Calculator className="w-4 h-4" /> Mental Maths Chain
        </span>
        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="text-emerald-300 font-bold">
            {solved}/{targetSolved}
          </span>
          <span className={`font-black ${timeLeft <= 15 ? 'text-rose-400' : 'text-white'}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      <div className="py-6 rounded-xl bg-slate-950 border border-slate-800 text-center">
        <p className="text-[11px] text-slate-400 mb-1">Wrong answer costs -5s</p>
        <div className="text-3xl font-mono font-black text-white">{problem.prompt} = ?</div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="number"
          inputMode="numeric"
          autoFocus
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Answer"
          className={`flex-1 px-4 py-3 rounded-xl bg-slate-950 border text-sm font-mono font-bold text-white focus:outline-none ${
            feedback === 'err'
              ? 'border-rose-500'
              : feedback === 'ok'
              ? 'border-emerald-500'
              : 'border-slate-700 focus:border-cyan-400'
          }`}
        />
        <button
          type="submit"
          className="px-5 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black"
        >
          Check
        </button>
      </form>
    </div>
  );
};

/* ============================================================
   2. PATTERN PUZZLE GAME
   ============================================================ */
export const PatternPuzzleGame: React.FC<BrainStageProps> = ({
  difficulty,
  durationSeconds,
  onStageResult
}) => {
  const targetSolved = 3 + Math.min(3, difficulty);
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [solved, setSolved] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const doneRef = useRef(false);

  const makePattern = (diff: number) => {
    const start = Math.floor(Math.random() * 10) + 2;
    const step = Math.floor(Math.random() * (3 + diff * 2)) + 2;
    const mode = diff >= 3 && Math.random() > 0.5 ? 'alternating' : 'linear';
    const seq =
      mode === 'linear'
        ? [start, start + step, start + step * 2, start + step * 3]
        : [start, start + step, start + step * 2 + 1, start + step * 3 + 3];
    const answer = mode === 'linear' ? start + step * 4 : start + step * 4 + 6;
    const distractors = new Set<number>([answer]);
    while (distractors.size < 4) {
      const offset = (Math.floor(Math.random() * 7) - 3) || 4;
      distractors.add(Math.max(1, answer + offset));
    }
    const options = Array.from(distractors).sort(() => Math.random() - 0.5);
    return { seq, answer, options };
  };

  const [puzzle, setPuzzle] = useState(() => makePattern(difficulty));

  useEffect(() => {
    const t = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            onStageResult(false, mistakes);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mistakes, onStageResult]);

  const pickOption = (opt: number) => {
    if (doneRef.current) return;
    if (opt === puzzle.answer) {
      sounds.playClick();
      const next = solved + 1;
      setSolved(next);
      if (next >= targetSolved) {
        doneRef.current = true;
        onStageResult(true, mistakes);
        return;
      }
      setPuzzle(makePattern(difficulty));
    } else {
      sounds.playReflexBeep(false);
      setMistakes(m => m + 1);
      setTimeLeft(t => Math.max(0, t - 5));
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
          <Puzzle className="w-4 h-4" /> Pattern Sequence
        </span>
        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="text-emerald-300 font-bold">
            {solved}/{targetSolved}
          </span>
          <span className={`font-black ${timeLeft <= 15 ? 'text-rose-400' : 'text-white'}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      <div className="py-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
        <p className="text-[11px] text-slate-400">Pick the next number (-5s per wrong guess)</p>
        <div className="text-2xl font-mono font-black text-white tracking-wide">
          {puzzle.seq.join(' , ')} , <span className="text-purple-400">?</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {puzzle.options.map(opt => (
          <button
            key={opt}
            onClick={() => pickOption(opt)}
            className="py-3 rounded-xl bg-slate-950 hover:bg-purple-950/50 border border-slate-700 hover:border-purple-400 text-base font-mono font-black text-white transition-all"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ============================================================
   3. WORD UNSCRAMBLE GAME
   ============================================================ */
const WORD_POOLS: Record<number, string[]> = {
  1: ['WATER', 'FOCUS', 'TRAIN', 'SLEEP', 'CLEAN', 'FRESH'],
  2: ['MORNING', 'HYDRATE', 'STAMINA', 'HABITS', 'ENERGY', 'ANCHOR'],
  3: ['RECOVERY', 'DISCIPLINE', 'POSTURE', 'CALMNESS', 'STRENGTH'],
  4: ['EXECUTION', 'CONSISTENT', 'BALANCED', 'AWAKENING', 'CLARITY'],
  5: ['RESILIENCE', 'MINDFULNESS', 'STEADFAST', 'MOMENTUM', 'AUTOREGULATE']
};

export const WordUnscrambleGame: React.FC<BrainStageProps> = ({
  difficulty,
  durationSeconds,
  onStageResult
}) => {
  const targetSolved = 3 + Math.min(2, Math.floor(difficulty / 2));
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [solved, setSolved] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [guess, setGuess] = useState('');
  const doneRef = useRef(false);

  const pickWord = (diff: number) => {
    const pool = WORD_POOLS[Math.min(5, Math.max(1, diff))] || WORD_POOLS[2];
    const word = pool[Math.floor(Math.random() * pool.length)];
    let scrambled = word.split('').sort(() => Math.random() - 0.5).join('');
    if (scrambled === word) {
      scrambled = word.slice(1) + word[0];
    }
    return { word, scrambled };
  };

  const [item, setItem] = useState(() => pickWord(difficulty));

  useEffect(() => {
    const t = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            onStageResult(false, mistakes);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mistakes, onStageResult]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (doneRef.current) return;
    if (guess.trim().toUpperCase() === item.word) {
      sounds.playClick();
      const next = solved + 1;
      setSolved(next);
      setGuess('');
      if (next >= targetSolved) {
        doneRef.current = true;
        onStageResult(true, mistakes);
        return;
      }
      setItem(pickWord(difficulty));
    } else {
      sounds.playReflexBeep(false);
      setMistakes(m => m + 1);
      setTimeLeft(t => Math.max(0, t - 5));
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
          <Type className="w-4 h-4" /> Word Unscramble
        </span>
        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="text-emerald-300 font-bold">
            {solved}/{targetSolved}
          </span>
          <span className={`font-black ${timeLeft <= 15 ? 'text-rose-400' : 'text-white'}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      <div className="py-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
        <p className="text-[11px] text-slate-400">
          Unscramble the word (starts with {item.word[0]} • -5s if wrong)
        </p>
        <div className="text-2xl sm:text-3xl font-mono font-black tracking-[0.25em] text-amber-300">
          {item.scrambled}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          autoFocus
          value={guess}
          onChange={e => setGuess(e.target.value)}
          placeholder="Type the word"
          className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold uppercase text-white focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black"
        >
          Check
        </button>
      </form>
    </div>
  );
};
