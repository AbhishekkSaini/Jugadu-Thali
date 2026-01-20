
import { UserState, ValidationResult, ValidationErrors } from '../types';

/**
 * Validates the selected persona
 */
export const validatePersona = (persona: string): string | null => {
  return persona ? null : "Select a persona to tailor the meal logic.";
};

/**
 * Validates the pantry count
 */
export const validatePantry = (items: string[], min: number = 5): string | null => {
  if (items.length < min) {
    return `Add at least ${min} items to calculate effective reuse.`;
  }
  return null;
};

/**
 * Validates the count of locked ingredients for reuse logic
 */
export const validateLockedIngredients = (locked: string[], min: number = 3): string | null => {
  if (locked.length < min) {
    return `Lock at least ${min} core items (🔒) to anchor your thali strategy.`;
  }
  return null;
};

/**
 * Validates the total budget
 */
export const validateBudget = (amount: number): string | null => {
  if (!amount || amount < 150) {
    return "A minimum budget of ₹150 is required for a 3-day plan.";
  }
  return null;
};

/**
 * Validates the target meal window
 */
export const validateScheduleWindow = (time: string): string | null => {
  return time ? null : "Please set a target meal time.";
};

/**
 * Aggregates all validations for the final submission
 */
export const runFullValidation = (state: UserState): ValidationResult => {
  const errors: ValidationErrors = {};

  const personaErr = validatePersona(state.persona);
  if (personaErr) errors.persona = personaErr;

  const pantryErr = validatePantry(state.pantry);
  if (pantryErr) errors.pantry = pantryErr;

  const lockErr = validateLockedIngredients(state.lockedPantry);
  if (lockErr) errors.locks = lockErr;

  const budgetErr = validateBudget(state.budget);
  if (budgetErr) errors.budget = budgetErr;

  const scheduleErr = validateScheduleWindow(state.timeWindowStart);
  if (scheduleErr) errors.schedule = scheduleErr;

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};
