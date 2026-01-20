
import { UserState, MealPlanResponse } from '../types';

const cache = new Map<string, MealPlanResponse>();

const generateKey = (state: UserState): string => {
  const { persona, diet, pantry, lockedPantry, budget, timePerMeal, proteinFocus } = state;
  return JSON.stringify({
    persona,
    diet,
    pantry: [...pantry].sort(),
    lockedPantry: [...lockedPantry].sort(),
    budget,
    timePerMeal,
    proteinFocus
  });
};

export const getCachedPlan = (state: UserState): MealPlanResponse | null => {
  const key = generateKey(state);
  return cache.get(key) || null;
};

export const setCachedPlan = (state: UserState, plan: MealPlanResponse): void => {
  const key = generateKey(state);
  cache.set(key, plan);
};
