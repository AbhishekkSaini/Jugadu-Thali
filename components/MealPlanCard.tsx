
import React, { useState } from 'react';
import { MealPlanResponse, Meal, Reminder, UserState } from '../types';
import { swapMeal } from '../services/geminiService';
import { generateCalendarICS, downloadICS, generateGoogleCalendarUrl } from '../utils/calendarExport';

interface Props {
  plan: MealPlanResponse;
  userState: UserState;
  reminders: Reminder[];
  onUpdatePlan: (newPlan: MealPlanResponse) => void;
  onReset: () => void;
}

const MealItem: React.FC<{
  meal: Meal;
  time: string;
  day: number;
  onSwap: (day: number, type: string) => void;
  isSwapping: boolean;
  index: number;
}> = ({ meal, time, day, onSwap, isSwapping, index }) => {
  const date = new Date();
  date.setDate(date.getDate() + day - 1);
  const gcUrl = generateGoogleCalendarUrl(meal, date, time as any);

  return (
    <article 
      aria-label={`${time} on Day ${day}: ${meal.name}`}
      className="bg-white rounded-[2.5rem] shadow-lg border border-gray-100 overflow-hidden flex flex-col group transition-all duration-500 hover:-translate-y-4 hover:shadow-2xl animate-in fade-in zoom-in-95"
      style={{ animationDelay: `${index * 120}ms`, animationFillMode: 'both' }}
    >
      <div className="p-8 space-y-5 flex-grow">
        <div className="flex justify-between items-start">
          <div className="bg-orange-100 text-orange-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">{time}</div>
          <button 
            disabled={isSwapping}
            aria-label={`Swap ${time} for Day ${day}`}
            onClick={() => onSwap(day, time.toLowerCase())}
            className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline disabled:opacity-30 transition-colors"
          >
            {isSwapping ? 'Swapping...' : '🔄 Swap'}
          </button>
        </div>
        
        <header>
          <h4 className="font-brand font-black text-xl text-gray-900 leading-tight group-hover:text-orange-600 transition-colors">{meal.name}</h4>
          <p className="text-[10px] font-black text-green-600 uppercase mt-1">💪 Protein: {meal.proteinSource}</p>
        </header>
        
        <p className="text-xs text-gray-600 line-clamp-2">{meal.description}</p>

        <section className="grid grid-cols-2 gap-2 mt-4" aria-label="Smart substitutions">
          {meal.substitutions.map((sub, idx) => (
            <div key={idx} className="bg-gray-50 p-2 rounded-xl border border-gray-100 group-hover:bg-white transition-colors">
              <p className="text-[8px] font-black text-gray-400 uppercase">Replace {sub.original}</p>
              <p className="text-[10px] font-black text-orange-600">{sub.alternative}</p>
            </div>
          ))}
        </section>
      </div>

      <footer className="p-4 bg-gray-50 border-t border-gray-100 mt-auto">
        <a 
          href={gcUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          aria-label={`Add ${meal.name} to Google Calendar`}
          className="block w-full text-center text-[9px] font-black uppercase tracking-widest text-gray-400 hover:text-orange-600 transition-colors"
        >
          Add to Google Cal 📅
        </a>
      </footer>
    </article>
  );
};

const getDesiBudgetLabel = (status: string) => {
  switch (status) {
    case 'Within Budget': return '💰 Ambani Mode (Budget Balwan)';
    case 'Tight': return '🤏 Paisa Vasool (Tight but Right)';
    case 'Infeasible': return '🚫 Abba Nahi Maanenge (Impossible Budget)';
    default: return '🥘 Thali Approved';
  }
};

const MealPlanCard: React.FC<Props> = ({ plan, userState, reminders, onUpdatePlan, onReset }) => {
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'meals' | 'grocery'>('meals');
  const [announcement, setAnnouncement] = useState('');

  const handleSwap = async (day: number, type: string) => {
    const id = `${day}-${type}`;
    setSwappingId(id);
    setAnnouncement(`Swapping ${type} for Day ${day}...`);
    try {
      const newMeal = await swapMeal({
        day,
        mealType: type as any,
        existingPlan: plan.plan,
        userState
      });

      const newDayPlans = plan.plan.map(d => {
        if (d.day === day) {
          return { ...d, [type]: newMeal };
        }
        return d;
      });

      onUpdatePlan({ ...plan, plan: newDayPlans });
      setAnnouncement(`Successfully swapped to ${newMeal.name}. Schedule updated.`);
    } catch (e) {
      setAnnouncement("Swap failed. Gemini could not find a replacement.");
      alert("Swap failed. Please check your connectivity or budget.");
    } finally {
      setSwappingId(null);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-1000">
      <div aria-live="polite" className="sr-only">{announcement}</div>

      <section 
        aria-label="Daily Schedule and Reminders"
        className="bg-white rounded-[3rem] p-10 shadow-xl border border-gray-100"
      >
        <div className="flex flex-col md:flex-row justify-between items-start mb-8 gap-4">
          <div>
            <h3 className="text-sm font-black uppercase tracking-[0.4em] text-gray-400">Smart Schedule</h3>
            <p className="text-[10px] font-bold text-gray-500 mt-1">{plan.personaInsight}</p>
            <div className="mt-3 inline-block px-4 py-1.5 bg-orange-50 text-orange-600 rounded-full text-[10px] font-black uppercase border border-orange-100">
              {getDesiBudgetLabel(plan.budgetStatus)}
            </div>
          </div>
          <button 
            aria-label="Download full 3-day meal plan as an ICS calendar file"
            onClick={() => downloadICS(generateCalendarICS(plan.plan), 'JugaaduThali.ics')}
            className="bg-black text-white px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-orange-600 transition-all active:scale-95"
          >
            Export All (.ICS) 📅
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reminders.map((r, i) => (
            <article key={i} className="bg-gray-50 p-6 rounded-3xl border border-gray-100 hover:bg-white transition-all">
              <div className="flex justify-between items-center mb-2">
                <span className="text-orange-600 font-black">{r.time}</span>
                <span className="text-[9px] font-bold uppercase text-gray-400">{r.type}</span>
              </div>
              <p className="text-sm font-bold text-gray-900">{r.label}</p>
              <p className="text-[10px] text-gray-500 mt-2 italic leading-relaxed">“{r.justification}”</p>
            </article>
          ))}
        </div>
      </section>

      {plan.marketSources && plan.marketSources.length > 0 && (
        <section 
          aria-label="Market Data Sources"
          className="bg-blue-50/50 rounded-[2rem] p-6 border border-blue-100"
        >
          <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-4">Grounding Sources (Market Intel)</h4>
          <div className="flex flex-wrap gap-3">
            {plan.marketSources.map((source, idx) => (
              <a 
                key={idx}
                href={source.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-white rounded-xl border border-blue-100 text-[10px] font-bold text-blue-800 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
              >
                🔗 {source.title}
              </a>
            ))}
          </div>
        </section>
      )}

      <nav className="flex justify-center gap-4" aria-label="Strategy Navigation">
        <button 
          aria-pressed={activeTab === 'meals'}
          onClick={() => setActiveTab('meals')} 
          className={`px-12 py-4 rounded-full text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'meals' ? 'bg-black text-white shadow-lg' : 'bg-white text-gray-400'}`}
        >
          Strategy View
        </button>
        <button 
          aria-pressed={activeTab === 'grocery'}
          onClick={() => setActiveTab('grocery')} 
          className={`px-12 py-4 rounded-full text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'grocery' ? 'bg-black text-white shadow-lg' : 'bg-white text-gray-400'}`}
        >
          Inventory Audit
        </button>
      </nav>

      {activeTab === 'meals' ? (
        <div className="space-y-24">
          {plan.plan.map((day, dayIndex) => (
            <section key={day.day} aria-label={`Strategy for Day ${day.day}`} className="space-y-10">
              <h3 className="text-3xl font-brand font-black text-gray-900 border-l-8 border-orange-500 pl-6">Day {day.day} Architecture</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {['Breakfast', 'Lunch', 'Dinner'].map((time, mealIndex) => (
                  <MealItem 
                    key={time}
                    meal={(day as any)[time.toLowerCase()]}
                    time={time}
                    day={day.day}
                    onSwap={handleSwap}
                    isSwapping={swappingId === `${day.day}-${time.toLowerCase()}`}
                    index={dayIndex * 3 + mealIndex}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section 
          aria-label="Inventory Audit"
          className="bg-white rounded-[3rem] p-16 shadow-xl border border-gray-100"
        >
          <h3 className="text-4xl font-brand font-black text-gray-900 mb-12">Procurement List</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
            {['Vegetables', 'Staples', 'Proteins', 'Others'].map(cat => {
              const items = plan.shoppingList.filter(i => i.category === cat);
              return items.length > 0 && (
                <article key={cat} className="space-y-4">
                  <h4 className="text-[11px] font-black text-orange-500 uppercase border-l-4 border-orange-500 pl-4">{cat}</h4>
                  <ul className="text-sm font-bold text-gray-700 space-y-2">
                    {items.map((it, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>{it.name}</span>
                        <span className="text-[10px] text-gray-400">{it.quantity}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
          <div className="mt-12 p-6 bg-orange-50 rounded-2xl border border-orange-100">
             <h4 className="text-[10px] font-black uppercase text-orange-600 mb-2">Reuse Strategy (Jugaad)</h4>
             <p className="text-xs text-orange-800 font-bold">{plan.reusedIngredients.join(' • ')}</p>
          </div>
        </section>
      )}

      <div className="text-center pt-12">
        <button 
          onClick={onReset} 
          aria-label="Restart Strategy from Step 1"
          className="bg-gray-100 text-gray-400 px-12 py-5 rounded-full text-xs font-black uppercase tracking-widest hover:text-red-500 transition-all"
        >
          Reset All Logic
        </button>
      </div>
    </div>
  );
};

export default MealPlanCard;
