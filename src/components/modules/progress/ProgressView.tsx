import React, { useEffect, useState } from 'react';
import { Check, Sparkles, Trophy } from 'lucide-react';
import { Achievement, StatType, UserProfile, WeeklyReview } from '../../../types';
import { StatRadar } from '../../common/StatRadar';
import { ConsistencyHeatmap } from '../../common/ConsistencyHeatmap';
import { storage } from '../../../services/storageService';
import { sounds } from '../../../services/soundEffects';
import { getRequiredXPForLevel } from '../../../services/rpgEngine';
import { getLast7DaysActivity } from '../../../services/today/todayChecklistEngine';
import { addDaysLocalKey, formatDurationMinutes, getLocalDateKey } from '../../../utils/dateUtils';
import {
  Button,
  Card,
  ListRow,
  PageHeader,
  ProgressBar,
  Screen,
  SectionHeader,
  SegmentedControl,
  StatusChip
} from '../../../ui';

export type ProgressSubTab = 'overview' | 'stats' | 'history' | 'achievements' | 'weekly';

interface ProgressViewProps {
  profile: UserProfile;
  achievements: Achievement[];
  weeklyReviews: WeeklyReview[];
  onSaveWeeklyReviews: (reviews: WeeklyReview[]) => void;
  onAwardXP: (amount: number, description: string, stat: 'discipline') => void;
  initialSubTab?: ProgressSubTab;
}

const STAT_INFO: { key: StatType; label: string; desc: string }[] = [
  { key: 'strength', label: 'Strength', desc: 'Bodyweight sets & conditioning' },
  { key: 'stamina', label: 'Stamina', desc: 'Cardio endurance & duration' },
  { key: 'focus', label: 'Focus', desc: 'Pomodoro & deep work blocks' },
  { key: 'reflex', label: 'Reflex', desc: 'Reaction speed & quick response' },
  { key: 'speed', label: 'Speed', desc: 'Cognitive agility & sprint drills' },
  { key: 'awareness', label: 'Awareness', desc: 'Eye care & screen breaks' },
  { key: 'knowledge', label: 'Knowledge', desc: 'Reading & deliberate practice' },
  { key: 'recovery', label: 'Recovery', desc: 'Water, nutrition, sleep & rest' },
  { key: 'confidence', label: 'Confidence', desc: 'Social comfort ladder' },
  { key: 'discipline', label: 'Discipline', desc: 'Timetable & morning wake' }
];

export const ProgressView: React.FC<ProgressViewProps> = ({
  profile,
  achievements,
  weeklyReviews,
  onSaveWeeklyReviews,
  onAwardXP,
  initialSubTab = 'overview'
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'stats' | 'history' | 'achievements'>(
    initialSubTab === 'weekly' ? 'history' : (initialSubTab as any) || 'overview'
  );

  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab === 'weekly' ? 'history' : (initialSubTab as any));
    }
  }, [initialSubTab]);

  const [improvedNote, setImprovedNote] = useState('');
  const [improveNextWeekNote, setImproveNextWeekNote] = useState('');
  const [skippedNote, setSkippedNote] = useState('');
  const [proudOfNote, setProudOfNote] = useState('');

  const todayKey = getLocalDateKey();
  const cutoff30 = addDaysLocalKey(-30, todayKey);
  const reqXP = getRequiredXPForLevel(profile.level);
  const transactions = storage.getXPTransactions();
  const weekStrip = getLast7DaysActivity(transactions, todayKey);
  const hydration = storage.getHydrationState();
  const sleepLogs = storage.getSleepLogs();
  const nutritionLogs = storage.getNutritionLogs();
  const alarmLogs = storage.getAlarmLogs();
  const fitnessSessions = storage.getCompletedFitnessSessions();

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const dk = addDaysLocalKey(-(6 - i), todayKey);
    const waterMl = dk === todayKey ? hydration.currentMl : hydration.history?.[dk] || 0;
    const sleepMin = sleepLogs.find(s => s.date === dk)?.durationMinutes || 0;
    const proteinG = nutritionLogs.filter(n => n.date === dk).reduce((s, n) => s + n.totalProteinGrams, 0);
    return { dk, waterMl, sleepMin, proteinG };
  });

  const sleep30 = sleepLogs.filter(s => s.date >= cutoff30);
  const avgSleep30 = sleep30.length > 0 ? Math.round(sleep30.reduce((s, x) => s + x.durationMinutes, 0) / sleep30.length) : 0;
  const workouts30 = fitnessSessions.filter(w => w.date >= cutoff30).length;
  const wakeWins30 = alarmLogs.filter(a => a.date >= cutoff30 && (a.outcome === 'completed' || a.outcome === 'early_bird')).length;
  const unlockedCount = achievements.filter(a => a.isUnlocked).length;

  const handleSaveWeeklyReview = (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playQuestComplete();
    const review: WeeklyReview = {
      id: `wr_${Date.now()}`,
      weekStartDate: todayKey,
      xpEarned: profile.todayXP,
      questsCompleted: 5,
      workoutMinutes: 45,
      focusMinutes: 50,
      improvedNote: improvedNote.trim(),
      improveNextWeekNote: improveNextWeekNote.trim(),
      skippedNote: skippedNote.trim(),
      proudOfNote: proudOfNote.trim(),
      completedAt: new Date().toISOString()
    };
    onSaveWeeklyReviews([review, ...weeklyReviews]);
    onAwardXP(50, 'Completed weekly reflection', 'discipline');
    setImprovedNote('');
    setImproveNextWeekNote('');
    setSkippedNote('');
    setProudOfNote('');
  };

  return (
    <Screen>
      <PageHeader
        title="Progress"
        subtitle={`Level ${profile.level} · ${profile.title}`}
      />

      <SegmentedControl
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { id: 'overview', label: 'Overview' },
          { id: 'stats', label: 'Stats' },
          { id: 'history', label: 'History' },
          { id: 'achievements', label: 'Badges', badge: `${unlockedCount}/${achievements.length}` }
        ]}
      />

      {/* 1. OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] text-[var(--text-muted)]">Character level</p>
                <h2 className="text-[28px] font-bold text-[var(--text)] leading-tight tabular-nums">
                  Lv {profile.level}
                </h2>
              </div>
              <div className="text-right">
                <p className="text-[13px] text-[var(--text-muted)]">Current XP</p>
                <p className="text-[16px] font-semibold text-[var(--accent)] tabular-nums">
                  {profile.currentXP} / {reqXP} XP
                </p>
              </div>
            </div>
            <ProgressBar value={profile.currentXP} max={reqXP} />

            {/* Weekly Strip */}
            <div className="grid grid-cols-7 gap-2 pt-2 border-t border-[var(--border)]">
              {weekStrip.map(d => (
                <div key={d.dateKey} className="flex flex-col items-center gap-1">
                  <span className="text-[12px] text-[var(--text-muted)]">{d.label}</span>
                  <span
                    style={{
                      backgroundColor: d.active ? 'var(--success-soft)' : 'var(--elevated)',
                      color: d.active ? 'var(--success)' : 'var(--text-muted)'
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-semibold"
                  >
                    {d.active ? <Check className="w-4 h-4" /> : '·'}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* 3 Key 30-day Summary Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card>
              <p className="text-[13px] text-[var(--text-muted)]">30-day average sleep</p>
              <p className="text-[22px] font-bold text-[var(--text)] mt-1 tabular-nums">
                {avgSleep30 > 0 ? formatDurationMinutes(avgSleep30) : '—'}
              </p>
            </Card>
            <Card>
              <p className="text-[13px] text-[var(--text-muted)]">30-day workouts</p>
              <p className="text-[22px] font-bold text-[var(--text)] mt-1 tabular-nums">
                {workouts30}
              </p>
            </Card>
            <Card>
              <p className="text-[13px] text-[var(--text-muted)]">30-day wake wins</p>
              <p className="text-[22px] font-bold text-[var(--text)] mt-1 tabular-nums">
                {wakeWins30}
              </p>
            </Card>
          </div>

          <Card className="space-y-3">
            <SectionHeader title="Last 7 days health" />
            <div className="space-y-2">
              {last7.map(d => (
                <div
                  key={d.dk}
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                  className="grid grid-cols-4 gap-2 items-center px-3.5 py-2.5 rounded-[12px] border text-[14px] tabular-nums"
                >
                  <span className="text-[var(--text-muted)]">{d.dk.slice(5)}</span>
                  <span className="text-[var(--text)] font-medium">{d.waterMl} ml</span>
                  <span className="text-[var(--text)] font-medium">{d.proteinG}g P</span>
                  <span className="text-[var(--text-muted)] text-right">
                    {d.sleepMin > 0 ? formatDurationMinutes(d.sleepMin) : '—'}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 2. STATS (Radar + Neutral Stat List) */}
      {activeTab === 'stats' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="flex flex-col items-center justify-center">
            <SectionHeader title="10-Stat Radar" className="w-full mb-2" />
            <StatRadar stats={profile.stats} size={310} />
          </Card>

          <Card className="space-y-3">
            <SectionHeader title="Attributes" meta="1–100 scale" />
            <div className="space-y-2">
              {STAT_INFO.map(s => {
                const val = Math.round(profile.stats[s.key] || 10);
                return (
                  <div
                    key={s.key}
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                    className="p-3 rounded-[12px] border space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[14px]">
                      <span className="font-medium text-[var(--text)]">{s.label}</span>
                      <span className="font-semibold text-[var(--accent)] tabular-nums">{val}/100</span>
                    </div>
                    <ProgressBar value={val} max={100} height="sm" />
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* 3. HISTORY & WEEKLY REVIEW */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <Card>
            <ConsistencyHeatmap transactions={transactions} currentStreak={profile.currentStreak} />
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="space-y-3">
              <SectionHeader title="Weekly reflection" />
              <form onSubmit={handleSaveWeeklyReview} className="space-y-3">
                <textarea
                  required
                  rows={2}
                  placeholder="What improved this week?"
                  value={improvedNote}
                  onChange={e => setImprovedNote(e.target.value)}
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                  className="w-full p-3 rounded-[12px] border text-[15px] resize-none"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="What to improve next week?"
                  value={improveNextWeekNote}
                  onChange={e => setImproveNextWeekNote(e.target.value)}
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                  className="w-full p-3 rounded-[12px] border text-[15px] resize-none"
                />
                <textarea
                  rows={2}
                  placeholder="What did I skip? (No guilt)"
                  value={skippedNote}
                  onChange={e => setSkippedNote(e.target.value)}
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                  className="w-full p-3 rounded-[12px] border text-[15px] resize-none"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="What am I proud of?"
                  value={proudOfNote}
                  onChange={e => setProudOfNote(e.target.value)}
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                  className="w-full p-3 rounded-[12px] border text-[15px] resize-none"
                />
                <Button type="submit" variant="primary" fullWidth>
                  <Check className="w-4 h-4" /> Save review (+50 XP)
                </Button>
              </form>
            </Card>

            <Card className="space-y-3">
              <SectionHeader title="Past reviews" meta={`${weeklyReviews.length}`} />
              {weeklyReviews.length === 0 ? (
                <p className="text-[14px] text-[var(--text-muted)]">No weekly reviews saved yet.</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {weeklyReviews.map(rev => (
                    <div
                      key={rev.id}
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                      className="p-3.5 rounded-[12px] border space-y-1 text-[14px]"
                    >
                      <div className="flex justify-between font-semibold text-[var(--text)]">
                        <span>Week of {rev.weekStartDate}</span>
                        <span className="text-[var(--accent)] tabular-nums">+{rev.xpEarned} XP</span>
                      </div>
                      <p className="text-[var(--text-muted)]">{rev.improvedNote}</p>
                      <p className="text-[var(--text)]">{rev.proudOfNote}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* 4. ACHIEVEMENTS */}
      {activeTab === 'achievements' && (
        <Card className="space-y-3">
          <SectionHeader title="Achievements" meta={`${unlockedCount} of ${achievements.length}`} />
          <div className="space-y-2">
            {achievements.map(ach => (
              <ListRow
                key={ach.id}
                icon={ach.isUnlocked ? <Trophy className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                title={ach.name}
                detail={`${ach.description} · ${ach.progress}/${ach.maxProgress}`}
                trailing={<StatusChip status={ach.isUnlocked ? 'done' : ach.progress > 0 ? 'in_progress' : 'not_started'} />}
              />
            ))}
          </div>
        </Card>
      )}
    </Screen>
  );
};
