
import { DayPlan, Meal } from '../types';

/**
 * Generates a Google Calendar event URL for a specific meal.
 */
export const generateGoogleCalendarUrl = (meal: Meal, date: Date, timeSlot: 'Breakfast' | 'Lunch' | 'Dinner'): string => {
  const baseUrl = 'https://calendar.google.com/calendar/render?action=TEMPLATE';
  
  const start = new Date(date);
  const hours = timeSlot === 'Breakfast' ? 8 : timeSlot === 'Lunch' ? 13 : 20;
  start.setHours(hours, 0, 0);
  
  const end = new Date(start);
  end.setHours(start.getHours() + 1);

  const format = (d: Date) => d.toISOString().replace(/-|:|\.\d+/g, '');
  
  const details = [
    meal.description,
    `💪 Protein: ${meal.proteinSource}`,
    `⏱ Prep: ${meal.prepTime} mins`,
    `Instructions: ${meal.instructions.join(' -> ')}`
  ].join('\n');

  return `${baseUrl}&text=${encodeURIComponent(`🥘 Jugaadu ${timeSlot}: ${meal.name}`)}&dates=${format(start)}/${format(end)}&details=${encodeURIComponent(details)}&location=Kitchen`;
};

export const generateCalendarICS = (plan: DayPlan[]): string => {
  let icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//JugaaduThali//MealPlanner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  plan.forEach((day) => {
    const date = new Date();
    date.setDate(date.getDate() + day.day - 1);
    const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');

    ['breakfast', 'lunch', 'dinner'].forEach((mealKey, idx) => {
      const meal = (day as any)[mealKey] as Meal;
      if (!meal) return;

      const startHour = 8 + (idx * 5); // 8 AM, 1 PM, 6 PM
      const startTime = `${dateStr}T${startHour.toString().padStart(2, '0')}0000Z`;
      const endTime = `${dateStr}T${(startHour + 1).toString().padStart(2, '0')}0000Z`;

      const description = [
        meal.description,
        `💪 Protein Source: ${meal.proteinSource}`,
        `⏱ Prep Time: ${meal.prepTime} mins`,
        `🥗 Effort: ${meal.effortLevel}`,
        '--- Instructions ---',
        ...meal.instructions.map(i => `- ${i}`)
      ].join('\\n');

      icsContent.push('BEGIN:VEVENT');
      icsContent.push(`SUMMARY:🥘 Jugaadu ${mealKey.charAt(0).toUpperCase() + mealKey.slice(1)}: ${meal.name}`);
      icsContent.push(`DESCRIPTION:${description}`);
      icsContent.push(`DTSTART:${startTime}`);
      icsContent.push(`DTEND:${endTime}`);
      icsContent.push(`LOCATION:My Kitchen`);
      icsContent.push('END:VEVENT');
    });
  });

  icsContent.push('END:VCALENDAR');
  return icsContent.join('\r\n');
};

export const downloadICS = (content: string, filename: string) => {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
