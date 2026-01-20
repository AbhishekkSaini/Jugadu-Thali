
import { Meal, Reminder, DayPlan } from '../types';

/**
 * Calculates a specific prep reminder based on target time and meal duration.
 */
const calculateMealReminder = (
  meal: Meal,
  targetTime: string,
  bufferMins: number,
  prefix: string
): Reminder => {
  const [hours, minutes] = targetTime.split(':').map(Number);
  const totalMins = hours * 60 + minutes;
  const reminderMins = totalMins - meal.prepTime - bufferMins;

  const rHours = Math.floor(reminderMins / 60);
  const rMins = reminderMins % 60;
  const timeStr = `${rHours.toString().padStart(2, '0')}:${rMins.toString().padStart(2, '0')}`;

  return {
    type: 'Prep',
    time: timeStr,
    label: `${prefix}: Start prepping ${meal.name}`,
    description: `Preparation for ${meal.name} is starting now.`,
    justification: `Based on ${meal.prepTime}m cook time + ${bufferMins}m buffer.`
  };
};

/**
 * Generates all reminders for the 3-day plan.
 */
export const calculateAllPlanReminders = (
  plan: DayPlan[],
  dinnerTime: string,
  reminderFreq: number,
  bufferMins: number
): Reminder[] => {
  const reminders: Reminder[] = [];

  // Shopping Reminders
  reminders.push({
    type: 'Shopping',
    time: '09:00',
    label: 'Market Audit',
    description: 'Verify pantry stock.',
    justification: 'Morning shopping ensures fresher greens and lower prices.'
  });

  if (reminderFreq === 2) {
    reminders.push({
      type: 'Shopping',
      time: '18:00',
      label: 'Evening Refill',
      description: 'Restock staples.',
      justification: 'High frequency user setting.'
    });
  }

  // Add Prep Reminders for each day (Focusing on the main meal/Dinner as the anchor)
  plan.forEach((dayPlan) => {
    if (dayPlan.day === 1) { // Focusing mostly on current/active day for notifications
      reminders.push(calculateMealReminder(dayPlan.dinner, dinnerTime, bufferMins, 'Dinner'));
    }
  });

  return reminders.sort((a, b) => a.time.localeCompare(b.time));
};

export const calculatePrepReminders = (
  meal: Meal,
  targetTime: string,
  bufferMins: number = 15
): Reminder => {
  return calculateMealReminder(meal, targetTime, bufferMins, 'Prep');
};

export const generateShoppingReminders = (frequency: number): Reminder[] => {
  const reminders: Reminder[] = [];
  reminders.push({
    type: 'Shopping',
    time: '09:00',
    label: 'Jugaad Market Audit',
    description: 'Check stock before prices surge.',
    justification: 'Scheduled at 9 AM because morning rates are better.'
  });
  
  if (frequency === 2) {
    reminders.push({
      type: 'Shopping',
      time: '18:00',
      label: 'Evening Fresh Refill',
      description: 'Pick up greens for tomorrow.',
      justification: 'Second touchpoint for high-frequency settings.'
    });
  }
  return reminders;
};
