
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Lenis from 'lenis';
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
import { playCookerWhistle, triggerSpiceConfetti, triggerHardwareHaptic } from './utils/jugaadExtras';

// Fixed type errors by using 'as const' to narrow string literals
const HAPTIC_TAP = { 
  scale: 0.92, 
  transition: { type: "spring", stiffness: 400, damping: 10 } 
} as const;

const HAPTIC_HOVER = { 
  y: -5, 
  scale: 1.01, 
  transition: { type: "spring", stiffness: 300 } 
} as const;

const App: React.FC = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [valErrors, setValErrors] = useState<ValidationErrors>({});
  const [useDeepThinking, setUseDeepThinking] = useState(true);

  // Smooth Scroll Initialization
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      infinite: false,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => lenis.destroy();
  }, []);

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

  const refreshSchedule = useCallback((currentPlan: MealPlanResponse) => {
    const updated = calculateAllPlanReminders(
      currentPlan.plan, 
      targetEatTime, 
      reminderFreq, 
      APP_CONFIG.PREP_BUFFER_MINS
    );
    setReminders(updated);
  }, [targetEatTime, reminderFreq]);

  const goToStep2 = (p: Persona) => {
    triggerHardwareHaptic(15);
    const err = validatePersona(p);
    if (err) {
      setValErrors({ persona: err });
      return;
    }
    setPersona(p);
    setStep(2);
  };

  const nextStep = (target: number) => {
    triggerHardwareHaptic(10);
    setValErrors({});
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePantryTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPantryText(e.target.value);
  };

  const handleGenerate = useCallback(async () => {
    const validation = runFullValidation(userState);
    if (!validation.isValid) {
      triggerHardwareHaptic([20, 50, 20]);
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
      
      triggerHardwareHaptic([50, 30, 50]);
      playCookerWhistle();
      triggerSpiceConfetti();
      window.scrollTo({ top: 0 });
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
    triggerHardwareHaptic(5);
    setValErrors({});
    setStep(prev => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const items = pantryText.split(',').map(i => i.trim()).filter(i => i);
    setPantry(items);
  }, [pantryText]);

  useEffect(() => {
    setLockedPantry(prev => prev.filter(p => pantry.includes(p)));
  }, [pantry]);

  const stepVariants = {
    initial: { opacity: 0, scale: 0.98, y: 30 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.98, y: -30 }
  };

  return (
    <div className="min-h-screen bg-[#FDFDF7] text-gray-900 font-sans antialiased overflow-x-hidden selection:bg-orange-200">
      <header className="p-6 border-b border-gray-100 bg-white/80 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <motion.div 
            initial={{ x: -20, opacity: 0 }} 
            animate={{ x: 0, opacity: 1 }} 
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => { setStep(1); setPlan(null); }}
          >
            <span className="text-3xl">🥘</span>
            <span className="text-xl font-brand font-black tracking-tight">Jugaadu Thali</span>
          </motion.div>
          <nav className="flex gap-1.5">
            {[1,2,3,4,5].map(i => (
              <motion.div 
                key={i} 
                initial={false}
                animate={{ 
                  backgroundColor: step >= i ? '#f97316' : '#f3f4f6',
                  width: step === i ? 45 : 18 
                }}
                className="h-2 rounded-full transition-all duration-700 ease-out"
              />
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 pb-32">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <LoadingScreen />
            </motion.div>
          ) : (
            <motion.div
              key={step}
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ type: "spring", damping: 30, stiffness: 200 }}
            >
              {valErrors.global && (
                <div className="mb-12 p-8 bg-red-50 text-red-600 rounded-[3rem] text-center font-bold border-2 border-red-100 shadow-inner">
                  {valErrors.global}
                </div>
              )}

              {step === 1 && (
                <section className="text-center space-y-16">
                  <div className="space-y-4">
                    <motion.h1 
                      initial={{ scale: 0.9, opacity: 0 }} 
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-8xl font-brand font-black tracking-tighter text-gray-900 leading-[0.9]"
                    >
                      Who's <br/> <span className="text-orange-500">Cooking?</span>
                    </motion.h1>
                    <p className="text-gray-400 font-medium max-w-lg mx-auto text-xl">Different budgets, different logic. <br/> Pick your life stage.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                    {[Persona.STUDENT, Persona.PROFESSIONAL, Persona.HOUSEHOLD].map(p => (
                      <motion.button 
                        whileHover={HAPTIC_HOVER}
                        whileTap={HAPTIC_TAP}
                        key={p} 
                        onClick={() => goToStep2(p)} 
                        aria-label={`Select ${p} persona`}
                        className={`p-12 bg-white border-4 rounded-[4.5rem] transition-all text-left shadow-xl group relative overflow-hidden ${persona === p ? 'border-orange-500 bg-orange-50/10' : 'border-gray-50'}`}
                      >
                        <span className="text-6xl block mb-8 group-hover:scale-125 group-hover:rotate-6 transition-transform duration-700 ease-out">
                          {p === Persona.STUDENT ? '🎓' : p === Persona.PROFESSIONAL ? '💼' : '🏠'}
                        </span>
                        <h3 className="text-2xl font-black text-gray-800">{p}</h3>
                        <p className="text-[11px] text-gray-300 mt-2 font-black uppercase tracking-[0.2em] opacity-80">
                          {p === Persona.STUDENT ? 'Logic: Max Savings' : p === Persona.PROFESSIONAL ? 'Logic: Max Speed' : 'Logic: Max Efficiency'}
                        </p>
                      </motion.button>
                    ))}
                  </div>
                </section>
              )}

              {step === 2 && (
                <section className="max-w-xl mx-auto space-y-12">
                  <h2 className="text-6xl font-brand font-black text-center tracking-tight">Vitals</h2>
                  <div className="space-y-8 bg-white p-14 rounded-[4.5rem] shadow-2xl border border-gray-50">
                    <div className="space-y-6 text-center">
                      <label className="text-xs font-black uppercase tracking-[0.4em] text-gray-300">Dietary Identity</label>
                      <div className="flex justify-center gap-4">
                        {Object.values(DietType).map(d => (
                          <motion.button 
                            whileTap={HAPTIC_TAP}
                            key={d} 
                            onClick={() => { triggerHardwareHaptic(5); setDiet(d); }} 
                            className={`px-12 py-5 rounded-3xl font-black text-sm transition-all border-2 ${diet === d ? 'bg-orange-500 border-orange-500 text-white shadow-2xl scale-110' : 'bg-gray-50 border-transparent text-gray-400 hover:bg-gray-100'}`}
                          >
                            {d}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-10 bg-gray-50 rounded-[3.5rem] border border-gray-100">
                      <div className="space-y-1">
                        <span className="font-black text-xl text-gray-900">Protein Anchor</span>
                        <p className="text-xs text-gray-400 font-medium">Prioritize lentils/paneer in every thali.</p>
                      </div>
                      <button 
                        onClick={() => { triggerHardwareHaptic(10); setProteinFocus(!proteinFocus); }}
                        className={`w-18 h-11 rounded-full p-2 transition-colors ${proteinFocus ? 'bg-orange-500' : 'bg-gray-200'}`}
                      >
                        <motion.div 
                          animate={{ x: proteinFocus ? 28 : 0 }} 
                          transition={{ type: "spring", stiffness: 400, damping: 25 }}
                          className="w-7 h-7 bg-white rounded-full shadow-lg" 
                        />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-6">
                    <motion.button whileTap={HAPTIC_TAP} onClick={goBack} className="flex-1 bg-white border border-gray-100 text-gray-400 py-8 rounded-[3rem] font-black uppercase tracking-widest hover:bg-gray-50">Back</motion.button>
                    <motion.button whileTap={HAPTIC_TAP} onClick={() => nextStep(3)} className="flex-[2] bg-black text-white py-8 rounded-[3rem] font-black uppercase tracking-widest shadow-2xl hover:bg-orange-600 transition-colors">Continue</motion.button>
                  </div>
                </section>
              )}

              {step === 3 && (
                <section className="max-w-2xl mx-auto space-y-12">
                  <div className="text-center space-y-3">
                    <h2 className="text-6xl font-brand font-black tracking-tight">The Pantry</h2>
                    <p className="text-gray-400 text-xl font-medium">Input your current assets for 3-day reuse loops.</p>
                  </div>
                  <div className="bg-white p-14 rounded-[4.5rem] shadow-2xl border border-gray-50 space-y-12">
                    <div className="space-y-4">
                      <label htmlFor="pantry-input" className="text-xs font-black uppercase tracking-widest text-gray-300">Current Stock (Comma Separated)</label>
                      <textarea 
                        id="pantry-input"
                        aria-label="Available Ingredients"
                        className={`w-full p-12 bg-gray-50 rounded-[4rem] border-4 focus:ring-[1rem] focus:ring-orange-50/50 min-h-[200px] font-bold text-2xl transition-all outline-none ${valErrors.pantry ? 'border-red-300' : 'border-transparent focus:border-orange-200'}`}
                        placeholder="Atta, Moong Dal, Onions, Mustard Oil..."
                        value={pantryText}
                        onChange={handlePantryTextChange}
                      />
                      {valErrors.pantry && <p className="text-sm text-red-500 font-black ml-6">{valErrors.pantry}</p>}
                    </div>
                    <div className="space-y-8">
                      <span className="text-xs font-black uppercase tracking-widest text-gray-300 block">Anchor Ingredients (3-Day Locks)</span>
                      <div className="flex flex-wrap gap-4">
                        {pantry.map(it => (
                          <motion.button 
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            whileTap={HAPTIC_TAP}
                            key={it} 
                            onClick={() => { triggerHardwareHaptic(5); setLockedPantry(prev => prev.includes(it) ? prev.filter(p => p !== it) : [...prev, it]); }} 
                            className={`px-8 py-4 rounded-2xl text-sm font-black border-2 transition-all ${lockedPantry.includes(it) ? 'bg-orange-500 border-orange-500 text-white shadow-xl' : 'bg-white border-gray-100 text-gray-400 hover:border-orange-200'}`}
                          >
                            {lockedPantry.includes(it) ? '🔒' : '🔓'} {it}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-6">
                    <motion.button whileTap={HAPTIC_TAP} onClick={goBack} className="flex-1 bg-white border border-gray-100 text-gray-400 py-8 rounded-[3rem] font-black uppercase tracking-widest hover:bg-gray-50">Back</motion.button>
                    <motion.button whileTap={HAPTIC_TAP} onClick={() => nextStep(4)} className="flex-[2] bg-black text-white py-8 rounded-[3rem] font-black uppercase tracking-widest shadow-2xl hover:bg-orange-600 transition-colors">Continue</motion.button>
                  </div>
                </section>
              )}

              {step === 4 && (
                <section className="max-w-4xl mx-auto space-y-12">
                  <div className="text-center space-y-3">
                    <h2 className="text-7xl font-brand font-black tracking-tight">Parameters</h2>
                    <p className="text-gray-400 text-xl font-medium">Fine-tuning the 3-day thali engine.</p>
                  </div>
                  
                  <div className="bg-white p-14 rounded-[4.5rem] shadow-2xl border border-gray-50 space-y-14">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                      <div className="space-y-8">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-300 block">3-Day Budget Strategy: {formatCurrency(budget)}</label>
                        <div className={`p-10 bg-gray-50 rounded-[4rem] space-y-8 border-4 ${valErrors.budget ? 'border-red-300' : 'border-transparent'}`}>
                          <div className="flex justify-between items-end">
                            <span className="text-5xl font-black text-gray-900">₹{budget}</span>
                            <span className="text-sm font-black text-orange-500 uppercase tracking-widest mb-1 opacity-60">Avg ₹{calculateDailySplit(budget)}/day</span>
                          </div>
                          <input 
                            type="range" min="300" max="3000" step="50" 
                            value={budget} 
                            onChange={e => { triggerHardwareHaptic(5); setBudget(Number(e.target.value)); }} 
                            className="w-full h-4 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500" 
                          />
                        </div>
                      </div>
                      <div className="space-y-8">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-300 block">Dining Window (Dinner Anchor)</label>
                        <div className={`p-10 bg-gray-50 rounded-[4rem] border-4 flex items-center justify-center ${valErrors.schedule ? 'border-red-300' : 'border-transparent'}`}>
                          <input 
                            type="time" value={targetEatTime} 
                            onChange={e => setTargetEatTime(e.target.value)} 
                            className="bg-transparent text-7xl font-brand font-black text-center border-none outline-none focus:text-orange-500 transition-colors cursor-pointer" 
                          />
                        </div>
                      </div>
                    </div>

                    <motion.div 
                      whileHover={{ x: 10 }}
                      className="p-12 bg-orange-50 rounded-[4rem] border-2 border-orange-100 flex items-center justify-between gap-10"
                    >
                      <div className="space-y-2">
                        <h4 className="font-black text-2xl text-gray-900">Deep Reasoning Logic</h4>
                        <p className="text-md text-gray-500 font-medium">Enable Gemini 3 Pro thinking to negotiate complex component reuse loops across 9 meals.</p>
                      </div>
                      <button 
                        onClick={() => { triggerHardwareHaptic(10); setUseDeepThinking(!useDeepThinking); }}
                        className={`w-20 h-12 rounded-full p-2 transition-colors shrink-0 ${useDeepThinking ? 'bg-orange-600' : 'bg-gray-300'}`}
                      >
                        <motion.div 
                          animate={{ x: useDeepThinking ? 32 : 0 }} 
                          transition={{ type: "spring", stiffness: 400, damping: 20 }}
                          className="w-8 h-8 bg-white rounded-full shadow-xl" 
                        />
                      </button>
                    </motion.div>
                  </div>

                  <div className="flex gap-8">
                    <motion.button whileTap={HAPTIC_TAP} onClick={goBack} className="flex-1 bg-white border border-gray-100 text-gray-400 py-10 rounded-[3.5rem] font-black uppercase tracking-[0.3em] hover:bg-gray-50">Back</motion.button>
                    <motion.button 
                      whileHover={{ scale: 1.02, backgroundColor: '#f97316' }}
                      whileTap={HAPTIC_TAP}
                      onClick={handleGenerate} 
                      className="flex-[2] bg-black text-white py-10 rounded-[3.5rem] font-black uppercase text-3xl tracking-tighter shadow-2xl transition-all"
                    >
                      Generate Strategy 🚀
                    </motion.button>
                  </div>
                </section>
              )}

              {step === 5 && plan && (
                <MealPlanCard 
                  plan={plan} 
                  userState={userState}
                  reminders={reminders} 
                  onUpdatePlan={onUpdatePlan}
                  onReset={() => { triggerHardwareHaptic([10, 50]); setStep(1); setPlan(null); setValErrors({}); window.scrollTo({ top: 0 }); }} 
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      
      <ChatBot />

      <footer className="max-w-5xl mx-auto p-20 text-center text-[11px] font-black uppercase tracking-[0.8em] text-gray-200">
        Jugaadu Thali • Engineering Excellence • 120Hz Inertial Scrolling
      </footer>
    </div>
  );
};

export default App;
