import React, { useState } from 'react';
import { Check, Plus, RefreshCw, ShieldBan, Sparkles, Trash2, Utensils } from 'lucide-react';
import {
  AppSettings,
  FoodClass,
  FoodItem,
  MealSlot,
  NutritionLogEntry,
  StatType
} from '../../../types';
import { storage } from '../../../services/storageService';
import { sounds } from '../../../services/soundEffects';
import { getLocalDateKey } from '../../../utils/dateUtils';
import {
  getFilteredCatalog,
  getHostelMessSwapBackups,
  HOSTEL_MEAL_PRESETS,
  HostelMealPreset
} from '../../../services/health/keralaFoodCatalog';

interface NutritionTabProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  onAwardXP: (amount: number, description: string, stat: StatType) => void;
}

const CLASS_BADGES: Record<FoodClass, { label: string; style: string }> = {
  comfortable: { label: 'Comfortable', style: 'bg-emerald-950/70 text-emerald-300 border-emerald-500/30' },
  sometimes: { label: 'Sometimes', style: 'bg-amber-950/70 text-amber-300 border-amber-500/30' },
  explore: { label: 'Willing to explore', style: 'bg-cyan-950/70 text-cyan-300 border-cyan-500/30' },
  avoid: { label: 'Do not eat', style: 'bg-rose-950/70 text-rose-300 border-rose-500/30' }
};

export const NutritionTab: React.FC<NutritionTabProps> = ({
  settings,
  onUpdateSettings,
  onAwardXP
}) => {
  const [logs, setLogs] = useState<NutritionLogEntry[]>(() => storage.getNutritionLogs());
  const [overrides, setOverrides] = useState<Record<string, FoodClass>>(() => storage.getFoodPreferences());
  const [customFoods, setCustomFoods] = useState<FoodItem[]>(() => storage.getCustomFoods());
  const [activeSlot, setActiveSlot] = useState<MealSlot>('lunch');
  const [selectedFoodIds, setSelectedFoodIds] = useState<string[]>([]);
  const [showCatalogEditor, setShowCatalogEditor] = useState(false);
  const [showMessSwap, setShowMessSwap] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodProtein, setNewFoodProtein] = useState('10');

  const todayKey = getLocalDateKey();
  const catalog = getFilteredCatalog(customFoods, overrides);
  const allowedFoods = catalog.filter(f => f.foodClass !== 'avoid');
  const swapBackups = getHostelMessSwapBackups(customFoods, overrides);

  const todayLogs = logs.filter(l => l.date === todayKey);
  const todayProtein = todayLogs.reduce((sum, l) => sum + l.totalProteinGrams, 0);
  const proteinTarget = settings.proteinGoalGrams || 70;
  const proteinPct = Math.min(100, Math.round((todayProtein / proteinTarget) * 100));

  const logMealItems = (slot: MealSlot, foodIds: string[], label?: string) => {
    const picked = foodIds
      .map(id => catalog.find(f => f.id === id))
      .filter((f): f is FoodItem => Boolean(f && f.foodClass !== 'avoid'));

    if (picked.length === 0) return;

    const totalProteinGrams = picked.reduce((sum, f) => sum + f.proteinGrams, 0);
    const hasBalancedPlate = picked.some(f => f.proteinGrams >= 8) && picked.length >= 2;
    const prevProtein = todayProtein;
    const prevMealsCount = todayLogs.length;

    const entry: NutritionLogEntry = {
      id: `nut_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      date: todayKey,
      timestamp: new Date().toISOString(),
      slot,
      items: picked.map(f => ({
        foodId: f.id,
        name: f.name,
        servings: 1,
        proteinGrams: f.proteinGrams,
        foodClass: f.foodClass
      })),
      totalProteinGrams,
      hasBalancedPlate,
      notes: label
    };

    const nextLogs = [entry, ...logs];
    storage.saveNutritionLogs(nextLogs);
    setLogs(nextLogs);
    setSelectedFoodIds([]);
    sounds.playQuestComplete();

    // Honest XP: max 3 meal logs/day + 1 protein target bonus/day
    if (prevMealsCount < 3) {
      onAwardXP(15, `Logged ${slot} (${totalProteinGrams}g protein)`, 'recovery');
    }
    if (prevProtein < proteinTarget && prevProtein + totalProteinGrams >= proteinTarget) {
      onAwardXP(20, `Daily protein focus reached (${proteinTarget}g)`, 'stamina');
    }
  };

  const handlePresetLog = (preset: HostelMealPreset) => {
    logMealItems(preset.slot, preset.foodIds, preset.title);
  };

  const handleDeleteLog = (id: string) => {
    sounds.playClick();
    const updated = logs.filter(l => l.id !== id);
    storage.saveNutritionLogs(updated);
    setLogs(updated);
  };

  const handleSetFoodClass = (foodId: string, nextClass: FoodClass) => {
    sounds.playClick();
    const updated = { ...overrides, [foodId]: nextClass };
    storage.saveFoodPreferences(updated);
    setOverrides(updated);
  };

  const handleAddCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFoodName.trim()) return;
    sounds.playClick();
    const item: FoodItem = {
      id: `food_custom_${Date.now()}`,
      name: newFoodName.trim(),
      category: 'protein',
      foodClass: 'comfortable',
      proteinGrams: Math.max(0, parseInt(newFoodProtein, 10) || 0),
      isHostelCommon: true
    };
    const next = [...customFoods, item];
    storage.saveCustomFoods(next);
    setCustomFoods(next);
    setNewFoodName('');
  };

  return (
    <div className="space-y-4">
      {/* Protein & Hostel Philosophy Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-black text-white">Kerala Hostel Nutrition</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Protein & balanced plate focus — Eggs and Chicken excluded automatically.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-[11px] font-bold text-slate-400">Protein Target:</label>
            <select
              value={proteinTarget}
              onChange={e =>
                onUpdateSettings({ ...settings, proteinGoalGrams: Number(e.target.value) })
              }
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-emerald-300"
            >
              {[50, 60, 70, 80, 90, 100].map(g => (
                <option key={g} value={g}>
                  {g} g / day
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-mono font-black text-white text-lg">
              {todayProtein}g <span className="text-xs text-emerald-400">/ {proteinTarget}g protein</span>
            </span>
            <span className="font-mono text-slate-300">{proteinPct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${proteinPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              sounds.playClick();
              setShowMessSwap(!showMessSwap);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-950/60 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Mess has Chicken/Eggs? Show Swaps</span>
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              setShowCatalogEditor(!showCatalogEditor);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs font-bold"
          >
            {showCatalogEditor ? 'Hide Food Classes' : 'Edit Food Classes'}
          </button>
        </div>

        {showMessSwap && (
          <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/30 space-y-2">
            <p className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
              <ShieldBan className="w-4 h-4 text-rose-400" />
              Mess protein backups (no eggs, no chicken):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {swapBackups.map(item => (
                <button
                  key={item.id}
                  onClick={() => logMealItems(activeSlot, [item.id], `Mess Swap: ${item.name}`)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-[11px] text-slate-200 font-semibold"
                >
                  + {item.name} ({item.proteinGrams}g)
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Meal Presets & Custom Plate Builder */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['breakfast', 'lunch', 'snack', 'dinner'] as MealSlot[]).map(slot => (
            <button
              key={slot}
              onClick={() => {
                sounds.playClick();
                setActiveSlot(slot);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize border transition-all ${
                activeSlot === slot
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>

        {/* 1-Tap Hostel Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {HOSTEL_MEAL_PRESETS.filter(p => p.slot === activeSlot).map(preset => {
            const presetProtein = preset.foodIds.reduce((sum, id) => {
              const f = catalog.find(x => x.id === id);
              return sum + (f && f.foodClass !== 'avoid' ? f.proteinGrams : 0);
            }, 0);
            return (
              <button
                key={preset.id}
                onClick={() => handlePresetLog(preset)}
                className="p-3 rounded-xl bg-slate-950 hover:bg-slate-800/70 border border-slate-800 hover:border-emerald-500/40 text-left transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{preset.title}</span>
                  <span className="text-[10px] font-mono font-bold text-emerald-400 shrink-0">
                    ~{presetProtein}g P
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{preset.subtitle}</p>
              </button>
            );
          })}
        </div>

        {/* Custom Plate Picker */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Build Custom {activeSlot}
            </span>
            {selectedFoodIds.length > 0 && (
              <button
                onClick={() => logMealItems(activeSlot, selectedFoodIds)}
                className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" /> Log {selectedFoodIds.length} items
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allowedFoods.map(food => {
              const isSelected = selectedFoodIds.includes(food.id);
              return (
                <button
                  key={food.id}
                  onClick={() => {
                    sounds.playClick();
                    setSelectedFoodIds(prev =>
                      prev.includes(food.id) ? prev.filter(x => x !== food.id) : [...prev, food.id]
                    );
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-emerald-400" />}
                  <span>{food.name}</span>
                  <span className="text-[10px] font-mono text-slate-400">{food.proteinGrams}g</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Food Classes Editor */}
      {showCatalogEditor && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
            Kerala Hostel Food Preferences
          </h4>
          <form onSubmit={handleAddCustomFood} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newFoodName}
              onChange={e => setNewFoodName(e.target.value)}
              placeholder="Add custom food (e.g. Green peas curry)"
              className="flex-1 min-w-44 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={newFoodProtein}
              onChange={e => setNewFoodProtein(e.target.value)}
              placeholder="Protein g"
              className="w-24 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-black flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {catalog.map(food => (
              <div
                key={food.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
              >
                <div>
                  <span className="font-bold text-white">{food.name}</span>
                  <span className="ml-2 text-[10px] font-mono text-slate-400">
                    ~{food.proteinGrams}g P
                  </span>
                </div>
                <select
                  value={food.foodClass}
                  onChange={e => handleSetFoodClass(food.id, e.target.value as FoodClass)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${CLASS_BADGES[food.foodClass].style}`}
                >
                  <option value="comfortable">Comfortable</option>
                  <option value="sometimes">Sometimes</option>
                  <option value="explore">Willing to explore</option>
                  <option value="avoid">Do not eat</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Today's Logged Meals */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
          Today’s Meals ({todayLogs.length})
        </h4>
        {todayLogs.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No meals logged today yet.</p>
        ) : (
          <div className="space-y-2">
            {todayLogs.map(log => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[10px] font-bold uppercase">
                      {log.slot}
                    </span>
                    <span className="font-bold text-white truncate">
                      {log.notes || log.items.map(i => i.name).join(' + ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {log.totalProteinGrams}g protein {log.hasBalancedPlate ? '• Balanced plate' : ''}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteLog(log.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400 shrink-0"
                  title="Delete meal log"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
