import { FoodClass, FoodItem, MealSlot } from '../../types';

export const KERALA_HOSTEL_FOODS: FoodItem[] = [
  // DO NOT EAT (Pre-seeded exclusions)
  {
    id: 'food_eggs',
    name: 'Eggs (Boiled / Omelette / Roast)',
    localName: 'Mutta',
    category: 'protein',
    foodClass: 'avoid',
    proteinGrams: 6,
    isHostelCommon: true,
    notes: 'Excluded from suggestions and meal swaps'
  },
  {
    id: 'food_chicken',
    name: 'Chicken (Curry / Fry / Biryani)',
    localName: 'Kozhi',
    category: 'meat',
    foodClass: 'avoid',
    proteinGrams: 22,
    isHostelCommon: true,
    notes: 'Excluded from suggestions and meal swaps'
  },

  // COMFORTABLE — STAPLES & DAIRY
  {
    id: 'food_milk',
    name: 'Milk (1 Glass, ~250ml)',
    localName: 'Paal',
    category: 'dairy',
    foodClass: 'comfortable',
    proteinGrams: 8,
    isHostelCommon: true
  },
  {
    id: 'food_curd',
    name: 'Curd / Buttermilk',
    localName: 'Thairu / Moru',
    category: 'dairy',
    foodClass: 'comfortable',
    proteinGrams: 5,
    isHostelCommon: true
  },
  {
    id: 'food_matta_rice',
    name: 'Kerala Matta Rice (1 Plate)',
    localName: 'Matta Choru',
    category: 'staple',
    foodClass: 'comfortable',
    proteinGrams: 5,
    isHostelCommon: true
  },
  {
    id: 'food_puttu',
    name: 'Puttu (1 Cylinder / 2 Pieces)',
    localName: 'Puttu',
    category: 'staple',
    foodClass: 'comfortable',
    proteinGrams: 4,
    isHostelCommon: true
  },
  {
    id: 'food_appam',
    name: 'Appam / Idiyappam (3 pcs)',
    localName: 'Appam',
    category: 'staple',
    foodClass: 'comfortable',
    proteinGrams: 4,
    isHostelCommon: true
  },
  {
    id: 'food_idli_dosa',
    name: 'Idli / Dosa (3–4 pcs)',
    localName: 'Idli / Dosa',
    category: 'staple',
    foodClass: 'comfortable',
    proteinGrams: 6,
    isHostelCommon: true
  },
  {
    id: 'food_chapati',
    name: 'Wheat Chapati (3 pcs)',
    localName: 'Chapathi',
    category: 'staple',
    foodClass: 'comfortable',
    proteinGrams: 8,
    isHostelCommon: true
  },

  // COMFORTABLE — FISH
  {
    id: 'food_mathi',
    name: 'Mathi (Sardine, 2–3 pcs)',
    localName: 'Mathi / Chaala',
    category: 'fish',
    foodClass: 'comfortable',
    proteinGrams: 18,
    isHostelCommon: true,
    notes: 'High-protein & omega-3 Kerala staple'
  },
  {
    id: 'food_choora',
    name: 'Choora (Tuna Curry / Fry)',
    localName: 'Choora',
    category: 'fish',
    foodClass: 'comfortable',
    proteinGrams: 22,
    isHostelCommon: true,
    notes: 'Lean hostel protein source'
  },
  {
    id: 'food_netholi',
    name: 'Netholi (Anchovy Fry / Peera)',
    localName: 'Netholi / Kozhuva',
    category: 'fish',
    foodClass: 'comfortable',
    proteinGrams: 16,
    isHostelCommon: true
  },

  // COMFORTABLE — LEGUMES, VEG & HOSTEL BACKUPS
  {
    id: 'food_parippu',
    name: 'Parippu Curry (Dal, 1 Bowl)',
    localName: 'Parippu',
    category: 'protein',
    foodClass: 'comfortable',
    proteinGrams: 9,
    isHostelCommon: true
  },
  {
    id: 'food_kadala',
    name: 'Kadala Curry (Black Chickpeas)',
    localName: 'Kadala',
    category: 'protein',
    foodClass: 'comfortable',
    proteinGrams: 11,
    isHostelCommon: true
  },
  {
    id: 'food_cherupayar',
    name: 'Cherupayar (Green Gram)',
    localName: 'Cherupayar',
    category: 'protein',
    foodClass: 'comfortable',
    proteinGrams: 12,
    isHostelCommon: true
  },
  {
    id: 'food_sambar_aviyal',
    name: 'Sambar / Aviyal / Thoran',
    localName: 'Ozhichu + Upperi',
    category: 'veg',
    foodClass: 'comfortable',
    proteinGrams: 4,
    isHostelCommon: true
  },
  {
    id: 'food_soy_chunks',
    name: 'Soy Chunks Curry / Roast',
    localName: 'Soya',
    category: 'protein',
    foodClass: 'comfortable',
    proteinGrams: 20,
    isHostelCommon: true,
    notes: 'Great backup when mess serves eggs/chicken'
  },
  {
    id: 'food_paneer',
    name: 'Paneer Curry / Masala',
    localName: 'Paneer',
    category: 'dairy',
    foodClass: 'comfortable',
    proteinGrams: 14,
    isHostelCommon: false
  },
  {
    id: 'food_roasted_chana',
    name: 'Roasted Chana / Peanuts (Handful ~40g)',
    localName: 'Pottukadala / Nilakkadala',
    category: 'snack',
    foodClass: 'comfortable',
    proteinGrams: 10,
    isHostelCommon: true,
    notes: 'Easy hostel room protein backup'
  },
  {
    id: 'food_banana',
    name: 'Banana (Nendran / Robusta)',
    localName: 'Pazham',
    category: 'fruit',
    foodClass: 'comfortable',
    proteinGrams: 1,
    isHostelCommon: true
  },

  // SOMETIMES
  {
    id: 'food_buffalo',
    name: 'Buffalo Meat (Roast / Curry)',
    localName: 'Beef / Erachi',
    category: 'meat',
    foodClass: 'sometimes',
    proteinGrams: 21,
    isHostelCommon: true,
    notes: 'Enjoyed occasionally'
  },
  {
    id: 'food_porotta',
    name: 'Kerala Porotta (2 pcs)',
    localName: 'Porotta',
    category: 'staple',
    foodClass: 'sometimes',
    proteinGrams: 5,
    isHostelCommon: true
  },
  {
    id: 'food_pazhampori',
    name: 'Pazham Pori / Parippu Vada (2 pcs)',
    localName: 'Chaya Kadi',
    category: 'snack',
    foodClass: 'sometimes',
    proteinGrams: 4,
    isHostelCommon: true
  },

  // WILLING TO EXPLORE
  {
    id: 'food_oats_milk',
    name: 'Oats + Milk + Peanuts Bowl',
    category: 'staple',
    foodClass: 'explore',
    proteinGrams: 15,
    isHostelCommon: false
  },
  {
    id: 'food_sprouts',
    name: 'Moong / Chana Sprouts Cup',
    category: 'protein',
    foodClass: 'explore',
    proteinGrams: 11,
    isHostelCommon: false
  }
];

export interface HostelMealPreset {
  id: string;
  slot: MealSlot;
  title: string;
  subtitle: string;
  foodIds: string[];
}

export const HOSTEL_MEAL_PRESETS: HostelMealPreset[] = [
  {
    id: 'preset_bf_puttu_kadala',
    slot: 'breakfast',
    title: 'Puttu + Kadala + Milk',
    subtitle: 'Classic high-energy hostel breakfast',
    foodIds: ['food_puttu', 'food_kadala', 'food_milk']
  },
  {
    id: 'preset_bf_idli_cherupayar',
    slot: 'breakfast',
    title: 'Idli/Dosa + Sambar + Milk',
    subtitle: 'Light & steady morning carbs + protein',
    foodIds: ['food_idli_dosa', 'food_sambar_aviyal', 'food_milk']
  },
  {
    id: 'preset_bf_appam_payar',
    slot: 'breakfast',
    title: 'Appam + Cherupayar + Banana',
    subtitle: 'Green gram protein & pre-class energy',
    foodIds: ['food_appam', 'food_cherupayar', 'food_banana']
  },
  {
    id: 'preset_lunch_fish',
    slot: 'lunch',
    title: 'Matta Rice + Mathi/Choora + Thoran + Moru',
    subtitle: 'Balanced Kerala hostel fish meal',
    foodIds: ['food_matta_rice', 'food_mathi', 'food_sambar_aviyal', 'food_curd']
  },
  {
    id: 'preset_lunch_dal_curd',
    slot: 'lunch',
    title: 'Matta Rice + Parippu + Sambar + Curd',
    subtitle: 'Reliable everyday mess meal (no eggs/chicken)',
    foodIds: ['food_matta_rice', 'food_parippu', 'food_sambar_aviyal', 'food_curd']
  },
  {
    id: 'preset_snack_chana_milk',
    slot: 'snack',
    title: 'Milk + Roasted Chana / Peanuts + Banana',
    subtitle: 'Quick hostel room protein snack',
    foodIds: ['food_milk', 'food_roasted_chana', 'food_banana']
  },
  {
    id: 'preset_dinner_chapati_soy',
    slot: 'dinner',
    title: 'Chapati + Soy Chunks / Dal + Curd',
    subtitle: 'Solid evening recovery dinner',
    foodIds: ['food_chapati', 'food_soy_chunks', 'food_curd']
  },
  {
    id: 'preset_dinner_fish_rice',
    slot: 'dinner',
    title: 'Matta Rice / Chapati + Netholi / Choora',
    subtitle: 'High-protein fish dinner',
    foodIds: ['food_chapati', 'food_netholi', 'food_sambar_aviyal']
  }
];

export function resolveFoodClass(item: FoodItem, overrides: Record<string, FoodClass>): FoodClass {
  return overrides[item.id] ?? item.foodClass;
}

export function getFilteredCatalog(
  customFoods: FoodItem[],
  overrides: Record<string, FoodClass>
): FoodItem[] {
  return [...KERALA_HOSTEL_FOODS, ...customFoods].map(item => ({
    ...item,
    foodClass: resolveFoodClass(item, overrides)
  }));
}

export function getHostelMessSwapBackups(
  customFoods: FoodItem[],
  overrides: Record<string, FoodClass>
): FoodItem[] {
  return getFilteredCatalog(customFoods, overrides).filter(
    f =>
      f.foodClass !== 'avoid' &&
      (f.category === 'fish' || f.category === 'protein' || f.category === 'dairy' || f.id === 'food_roasted_chana') &&
      f.proteinGrams >= 8
  );
}
