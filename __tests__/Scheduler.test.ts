
// Fix: Import correct functions from schedulerLogic
import { calculatePrepReminders, generateShoppingReminders } from '../utils/schedulerLogic';
import { Meal } from '../types';

// Declare globals for the test runner environment
declare const describe: any;
declare const test: any;
declare const expect: any;

describe('Scheduler Logic', () => {
  // Added missing mandatory properties to satisfy Meal interface, including proteinSource
  const mockMeal: Meal = {
    name: 'Dal Chawal',
    description: 'Simple and nutritious dal chawal.',
    prepTime: 30,
    calories: 400,
    protein: 12,
    jugaadScore: 8,
    effortLevel: 'Chill',
    nutrition: {
      protein: '12',
      calories: '400',
      proteinSources: ['Lentils']
    },
    ingredients: [],
    instructions: [],
    substitutions: [],
    proteinSource: 'Lentils'
  };

  test('calculates prep time correctly with buffer', () => {
    // Fix: Using calculatePrepReminders which expects a single meal
    // Prep time 30m + Buffer 15m = 45m before 20:00 is 19:15
    const prepReminder = calculatePrepReminders(mockMeal, '20:00', 15);
    expect(prepReminder?.time).toBe('19:15');
  });

  test('frequency 2 adds morning and evening reminders', () => {
    // Fix: Using generateShoppingReminders directly
    const reminders = generateShoppingReminders(2);
    const morning = reminders.find(r => r.type === 'Shopping' && r.time === '09:00');
    const evening = reminders.find(r => r.type === 'Shopping' && r.time === '18:00');
    
    expect(morning).toBeDefined();
    expect(evening).toBeDefined();
  });
});