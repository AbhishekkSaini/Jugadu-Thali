
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Persona, DietType, UserState, MealPlanResponse, Reminder, DayConstraint, ValidationErrors } from './types';
import { generateMealPlan } from './services/geminiService';
import { calculateAllPlanReminders } from './utils/schedulerLogic';
import { 
  validatePersona, 
  validatePantry, 
  validateLockedIngredients, 
  validateBudget,
  validateScheduleWindow,
  runFullValidation 
} from './utils/validation';
import { formatCurrency, calculateDailySplit } from './utils/formatter';
import LoadingScreen from './components/LoadingScreen';
import MealPlanCard from './components/MealPlanCard';
import ChatBot from './components/ChatBot';
import { APP_CONFIG } from './config';
import { playCookerWhistle, triggerSpiceConfetti } from './utils/jugaadExtras';

const App: React.FC = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [valErrors, setValErrors] = useState<ValidationErrors>({});
  const [useDeepThinking, setUseDeepThinking] = useState(true);

  // Preferences State
  const [persona, setPersona] = useState<Persona>(Persona.STUDENT);
  const [diet, setDiet] = useState<DietType>(DietType.VEG);
  const [pantry, setPantry] = useState<string[]>([]);
  const [pantryText, setPantryText] = useState<string>('');
  const [lockedPantry, setLockedPantry] = useState<string[]>([]);
  const [budget, setBudget] = useState(750);
  const [timePerMeal, setTimePerMeal] = useState(30);
  const [targetEatTime, setTargetEatTime] = useState('20:30');
  const [reminderFreq, setReminderFreq] = useState<1 | 2>(1);
  const [proteinFocus, setProteinFocus] = useState(false);
  
  const [constraints, setConstraints] = useState<DayConstraint[]>([
    { day: 1, isSkipped: false },
    { day: 2, isSkipped: false },
    { day: 3, isSkipped: false }
  ]);

  const [plan, setPlan] = useState<MealPlanResponse | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);

  const userState = useMemo<UserState>(() => ({
    persona, diet, pantry, lockedPantry, budget, timePerMeal, timeWindowStart: targetEatTime, reminderFrequency: reminderFreq, proteinFocus, constraints
  }), [persona, diet, pantry, lockedPantry, budget, timePerMeal, targetEatTime, reminderFreq, proteinFocus, constraints]);

  // Centralized schedule sync
  const refreshSchedule = useCallback((currentPlan: MealPlanResponse) => {
    const updated = calculateAllPlanReminders(
      currentPlan.plan, 
      targetEatTime, 
      reminderFreq, 
      APP_CONFIG.PREP_BUFFER_MINS
    );
    setReminders(updated);
  }, [targetEatTime, reminderFreq]);

  // Step Transitions with Validation
  const goToStep2 = (p: Persona) => {
    const err = validatePersona(p);
    if (err) {
      setValErrors({ persona: err });
      return;
    }
    setPersona(p);
    setStep(2);
  };

  const goToStep3 = () => {
    setValErrors({});
    setStep(3);
  };

  const goToStep4 = () => {
    const pantryErr = validatePantry(pantry);
    const lockErr = validateLockedIngredients(lockedPantry, APP_CONFIG.MIN_PANTRY_LOCKS);
    
    if (pantryErr || lockErr) {
      setValErrors({ 
        pantry: pantryErr || '', 
        locks: lockErr || '' 
      });
      return;
    }
    setValErrors({});
    setStep(4);
  };

  const handleGenerate = useCallback(async () => {
    const validation = runFullValidation(userState);
    if (!validation.isValid) {
      setValErrors(validation.errors);
      return;
    }

    setValErrors({});
    setLoading(true);
    try {
      const result = await generateMealPlan(userState, useDeepThinking);
      setPlan(result);
      refreshSchedule(result);
      setStep(5);
      
      // DESI TOUCH: Whistle and Confetti!
      playCookerWhistle();
      triggerSpiceConfetti();

    } catch (err: any) {
      setValErrors({ global: `System Error: ${err.message || "Failed to negotiate your thali plan."}` });
    } finally {
      setLoading(false);
    }
  }, [userState, refreshSchedule, useDeepThinking]);

  const onUpdatePlan = useCallback((newPlan: MealPlanResponse) => {
    setPlan(newPlan);
    refreshSchedule(newPlan);
  }, [refreshSchedule]);

  const goBack = () => {
    setValErrors({});
    setStep(prev => Math.max(1, prev - 1));
  };

  // Sync pantry array with raw text input
  useEffect(() => {
    const items = pantryText.split(',').map(i => i.trim()).filter(i => i);
    setPantry(items);
  }, [pantryText]);

  // Cleanup locked items when ingredients are removed from the list
  useEffect(() => {
    setLockedPantry(prev => prev.filter(p => pantry.includes(p)));
  }, [pantry]);

  const handlePantryTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPantryText(e.target.value);
  };

  return (
    <div className="min-h-screen bg-[#FDFDF7] text-gray-900 font-sans antialiased">
      <header className="p-6 border-b border-gray-100 bg-white/80 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-3xl" aria-hidden="true">🥘</span>
            <span className="text-xl font-brand font-black tracking-tight">Jugaadu Thali</span>
          </div>
          <nav aria-label="Strategy Progress" className="flex gap-1">
            {[1,2,3,4,5].map(i => (
              <div key={i} className={`h-1 w-8 rounded-full transition-all duration-300 ${step >= i ? 'bg-orange-500' : 'bg-gray-100'}`} />
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 pb-32">
        <div aria-live="polite" className="sr-only">
          {Object.values(valErrors).filter(Boolean).join('. ')}
          {step === 5 && "Planning complete. View your 3-day thali below."}
        </div>

        {loading ? <LoadingScreen /> : (
          <>
            {valErrors.global && (
              <div role="alert" className="mb-8 p-6 bg-red-50 text-red-600 rounded-2xl text-center font-bold border border-red-100 animate-in fade-in zoom-in-95">
                {valErrors.global}
              </div>
            )}

            {step === 1 && (
              <section className="text-center space-y-12 animate-in fade-in slide-in-from-bottom-4">
                <h1 className="text-6xl font-brand font-black tracking-tighter">Who's Cooking?</h1>
                <p className="text-gray-500 font-medium max-w-lg mx-auto">Different lives, different constraints. Select your persona to optimize logic.</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6" role="radiogroup" aria-label="Persona selection">
                  {[Persona.STUDENT, Persona.PROFESSIONAL, Persona.HOUSEHOLD].map(p => (
                    <button 
                      key={p} 
                      onClick={() => goToStep2(p)} 
                      aria-label={`Select ${p} persona`}
                      aria-checked={persona === p}
                      className={`p-10 bg-white border-2 rounded-[3rem] transition-all text-left shadow-sm hover:shadow-xl group ${persona === p ? 'border-orange-500 bg-orange-50/10' : 'border-gray-100'}`}
                    >
                      <span className="text-4xl block mb-4 group-hover:scale-110 transition-transform" aria-hidden="true">
                        {p === Persona.STUDENT ? '🎓' : p === Persona.PROFESSIONAL ? '💼' : '🏠'}
                      </span>
                      <h3 className="text-2xl font-black">{p}</h3>
                      <p className="text-[10px] text-gray-400 mt-2 font-bold uppercase tracking-widest">
                        {p === Persona.STUDENT ? 'Focus: Budget' : p === Persona.PROFESSIONAL ? 'Focus: Speed' : 'Focus: Efficiency'}
                      </p>
                    </button>
                  ))}
                </div>
                {valErrors.persona && <p role="alert" className="text-red-500 font-bold text-sm">{valErrors.persona}</p>}
              </section>
            )}

            {step === 2 && (
              <section className="max-w-xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4">
                <h2 className="text-5xl font-brand font-black text-center tracking-tight">Preferences</h2>
                <div className="space-y-8 bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100">
                  <div className="space-y-4 text-center">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400" id="diet-label">Dietary Logic</label>
                    <div className="flex justify-center gap-4" role="group" aria-labelledby="diet-label">
                      {Object.values(DietType).map(d => (
                        <button 
                          key={d} 
                          onClick={() => setDiet(d)} 
                          className={`px-8 py-3 rounded-2xl font-black text-sm transition-all ${diet === d ? 'bg-orange-500 text-white shadow-lg' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-6 bg-gray-50 rounded-[2rem]">
                    <div className="space-y-1">
                      <span className="font-black text-sm text-gray-900" id="protein-focus-label">Protein Priority</span>
                      <p className="text-[10px] text-gray-400">Ensure high-protein thali components.</p>
                    </div>
                    <button 
                      onClick={() => setProteinFocus(!proteinFocus)}
                      aria-labelledby="protein-focus-label"
                      aria-pressed={proteinFocus}
                      className={`w-14 h-8 rounded-full p-1 transition-colors ${proteinFocus ? 'bg-orange-500' : 'bg-gray-200'}`}
                    >
                      <div className={`w-6 h-6 bg-white rounded-full shadow-md transition-transform ${proteinFocus ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>
                </div>
                <div className="flex gap-4">
                  <button onClick={goBack} className="flex-1 bg-white border border-gray-100 text-gray-400 py-6 rounded-3xl font-black uppercase hover:bg-gray-50">Back</button>
                  <button onClick={goToStep3} className="flex-[2] bg-black text-white py-6 rounded-3xl font-black uppercase shadow-xl hover:bg-gray-900">Next</button>
                </div>
              </section>
            )}

            {step === 3 && (
              <section className="max-w-2xl mx-auto space-y-10 animate-in fade-in">
                <div className="text-center space-y-2">
                  <h2 className="text-5xl font-brand font-black tracking-tight">Pantry Audit</h2>
                  <p className="text-gray-400 text-sm">Auditing your stock ensures smart reuse of ingredients.</p>
                </div>
                <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100 space-y-8">
                  <div className="space-y-4">
                    <label htmlFor="pantry-input" className="text-[10px] font-black uppercase tracking-widest text-gray-400">Available Base Ingredients (Comma Separated)</label>
                    <textarea 
                      id="pantry-input"
                      aria-describedby="pantry-help"
                      className={`w-full p-8 bg-gray-50 rounded-[2rem] border-2 focus:ring-4 focus:ring-orange-100 min-h-[150px] font-bold text-lg transition-colors ${valErrors.pantry ? 'border-red-300' : 'border-transparent'}`}
                      placeholder="Atta, Moong Dal, Onions, Mustard Oil..."
                      value={pantryText}
                      onChange={handlePantryTextChange}
                    />
                    <p id="pantry-help" className="text-[9px] text-gray-400 font-bold uppercase">Separate items with commas to allow locking for reuse.</p>
                    {valErrors.pantry && <p role="alert" className="text-xs text-red-500 font-bold mt-2">{valErrors.pantry}</p>}
                  </div>
                  <div className="space-y-4">
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">Lock Core Items for 3-Day Reuse</span>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Ingredient locks">
                      {pantry.map(it => (
                        <button 
                          key={it} 
                          onClick={() => setLockedPantry(prev => prev.includes(it) ? prev.filter(p => p !== it) : [...prev, it])} 
                          aria-label={lockedPantry.includes(it) ? `Unlock ${it}` : `Lock ${it} for reuse logic`}
                          className={`px-5 py-2.5 rounded-2xl text-xs font-black border-2 transition-all ${lockedPantry.includes(it) ? 'bg-orange-500 border-orange-500 text-white shadow-md' : 'bg-white border-gray-100 text-gray-400 hover:border-gray-200'}`}
                        >
                          {lockedPantry.includes(it) ? '🔒' : '🔓'} {it}
                        </button>
                      ))}
                    </div>
                    {valErrors.locks && <p role="alert" className="text-xs text-red-500 font-bold">{valErrors.locks}</p>}
                  </div>
                </div>
                <div className="flex gap-4">
                  <button onClick={goBack} className="flex-1 bg-white border border-gray-100 text-gray-400 py-6 rounded-3xl font-black uppercase hover:bg-gray-50">Back</button>
                  <button onClick={goToStep4} className="flex-[2] bg-black text-white py-6 rounded-3xl font-black uppercase shadow-xl hover:bg-gray-900">Next</button>
                </div>
              </section>
            )}

            {step === 4 && (
              <section className="max-w-4xl mx-auto space-y-10 animate-in fade-in">
                <div className="text-center space-y-2">
                  <h2 className="text-5xl font-brand font-black tracking-tight">Logic Constraints</h2>
                  <p className="text-gray-400 text-sm">Fine-tuning for your time and budget capacity.</p>
                </div>
                
                <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100 space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                      <label htmlFor="budget-range" className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">3-Day Total Budget: {formatCurrency(budget)}</label>
                      <div className={`p-6 bg-gray-50 rounded-3xl space-y-4 border-2 transition-colors ${valErrors.budget ? 'border-red-300' : 'border-transparent'}`}>
                        <div className="flex justify-between items-center">
                          <span className="text-3xl font-black">₹{budget}</span>
                          <span className="text-[10px] font-black text-orange-500 uppercase">{formatCurrency(calculateDailySplit(budget))}/day</span>
                        </div>
                        <input 
                          id="budget-range" type="range" min="300" max="3000" step="50" 
                          value={budget} 
                          onChange={e => setBudget(Number(e.target.value))} 
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500" 
                        />
                      </div>
                      {valErrors.budget && <p role="alert" className="text-xs text-red-500 font-bold">{valErrors.budget}</p>}
                    </div>
                    <div className="space-y-4">
                      <label htmlFor="start-time" className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">Target Dinner Time (6PM - 11PM)</label>
                      <div className={`p-6 bg-gray-50 rounded-3xl border-2 transition-colors ${valErrors.schedule ? 'border-red-300' : 'border-transparent'}`}>
                        <input 
                          id="start-time" type="time" value={targetEatTime} 
                          onChange={e => setTargetEatTime(e.target.value)} 
                          className="w-full bg-transparent text-2xl font-black text-center border-none outline-none focus:text-orange-600 transition-colors" 
                        />
                      </div>
                      {valErrors.schedule && <p role="alert" className="text-xs text-red-500 font-bold">{valErrors.schedule}</p>}
                    </div>
                  </div>

                  <div className="p-8 bg-orange-50 rounded-[2rem] border border-orange-100 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-gray-900" id="thinking-mode-label">Deep Thinking Architecture</h4>
                      <p className="text-xs text-gray-500">Our Model will double-check ingredients for maximum thali reuse.</p>
                    </div>
                    <button 
                      onClick={() => setUseDeepThinking(!useDeepThinking)}
                      aria-labelledby="thinking-mode-label"
                      aria-pressed={useDeepThinking}
                      className={`w-14 h-8 rounded-full p-1 transition-colors ${useDeepThinking ? 'bg-orange-600' : 'bg-gray-300'}`}
                    >
                      <div className={`w-6 h-6 bg-white rounded-full shadow-md transition-transform ${useDeepThinking ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button onClick={goBack} className="flex-1 bg-white border border-gray-100 text-gray-400 py-8 rounded-3xl font-black uppercase hover:bg-gray-50">Back</button>
                  <button onClick={handleGenerate} className="flex-[2] bg-orange-500 text-white py-8 rounded-3xl font-black uppercase text-xl shadow-2xl hover:bg-orange-600 transition-all scale-105 active:scale-95">Generate Strategy 🤖</button>
                </div>
              </section>
            )}

            {step === 5 && plan && (
              <MealPlanCard 
                plan={plan} 
                userState={userState}
                reminders={reminders} 
                onUpdatePlan={onUpdatePlan}
                onReset={() => { setStep(1); setPlan(null); setValErrors({}); }} 
              />
            )}
          </>
        )}
      </main>
      
      <ChatBot />

      <footer className="max-w-5xl mx-auto p-12 text-center text-[10px] font-black uppercase tracking-[0.3em] text-gray-300">
        Jugaadu Thali • Engineering Excellence • 90%+ Accessibility Standards
      </footer>
    </div>
  );
};

export default App;
