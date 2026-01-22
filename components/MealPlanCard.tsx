
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion';
import { MealPlanResponse, Meal, Reminder, UserState } from '../types';
import { swapMeal } from '../services/geminiService';
import { generateCalendarICS, downloadICS, generateGoogleCalendarUrl } from '../utils/calendarExport';
import { triggerHardwareHaptic } from '../utils/jugaadExtras';

// Fixed type errors by using 'as const' to narrow string literals
const HAPTIC_TAP = { 
  scale: 0.94, 
  transition: { type: "spring", stiffness: 500, damping: 12 } 
} as const;

interface Props {
  plan: MealPlanResponse;
  userState: UserState;
  reminders: Reminder[];
  onUpdatePlan: (newPlan: MealPlanResponse) => void;
  onReset: () => void;
}

const EffortGauge: React.FC<{ level: string }> = ({ level }) => {
  const getScore = () => {
    if (level === 'Chef Mode') return 90;
    if (level === 'Medium') return 50;
    return 20;
  };
  const score = getScore();
  const color = level === 'Chef Mode' ? '#ef4444' : level === 'Medium' ? '#f59e0b' : '#10b981';

  return (
    <div className="flex items-center gap-4">
      <div className="w-24 h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          whileInView={{ width: `${score}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
          style={{ backgroundColor: color }}
          className="h-full shadow-lg"
        />
      </div>
      <span className="text-[10px] font-black uppercase tracking-widest" style={{ color }}>{level}</span>
    </div>
  );
};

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
  
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["0 1", "1 1"]
  });

  const scaleProgress = useSpring(useTransform(scrollYProgress, [0, 0.8], [0.85, 1]), {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const opacityProgress = useTransform(scrollYProgress, [0, 0.4], [0, 1]);

  return (
    <motion.article 
      ref={ref}
      style={{ scale: scaleProgress, opacity: opacityProgress }}
      className="bg-white rounded-[4rem] shadow-2xl border border-gray-50 overflow-hidden flex flex-col group relative"
    >
      <div className="p-12 space-y-8 flex-grow">
        <div className="flex justify-between items-center">
          <div className="bg-orange-100 text-orange-600 px-6 py-2 rounded-full text-[11px] font-black uppercase tracking-widest">{time}</div>
          <motion.button 
            whileTap={HAPTIC_TAP}
            disabled={isSwapping}
            aria-label={`Swap ${time} for Day ${day}`}
            onClick={() => { triggerHardwareHaptic(10); onSwap(day, time.toLowerCase()); }}
            className="text-[12px] font-black text-indigo-600 uppercase tracking-widest hover:text-orange-500 transition-colors disabled:opacity-30"
          >
            {isSwapping ? 'Swapping...' : '🔄 Swap'}
          </motion.button>
        </div>
        
        <header className="space-y-6">
          <h4 className="font-brand font-black text-3xl text-gray-900 leading-tight transition-colors group-hover:text-orange-600 duration-500">{meal.name}</h4>
          <div className="flex items-center justify-between border-t-2 border-gray-50 pt-6">
            <p className="text-[11px] font-black text-green-600 uppercase tracking-[0.2em] flex items-center gap-2">
              <span className="text-xl">🍗</span> {meal.proteinSource}
            </p>
            <EffortGauge level={meal.effortLevel} />
          </div>
        </header>
        
        <p className="text-lg text-gray-500 font-medium leading-relaxed opacity-80">{meal.description}</p>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
          {meal.substitutions.map((sub, idx) => (
            <div key={idx} className="bg-gray-50 p-6 rounded-[2.5rem] border border-gray-100 transition-all hover:bg-white hover:shadow-xl hover:-translate-y-1">
              <p className="text-[10px] font-black text-gray-300 uppercase mb-2">Jugaad {sub.original}</p>
              <p className="text-[13px] font-black text-orange-600">{sub.alternative}</p>
            </div>
          ))}
        </section>
      </div>

      <footer className="p-8 bg-gray-50/50 border-t border-gray-50 mt-auto">
        <motion.a 
          whileTap={HAPTIC_TAP}
          href={gcUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          aria-label={`Add ${meal.name} to Google Calendar`}
          className="block w-full text-center text-[11px] font-black uppercase tracking-[0.4em] text-gray-400 hover:text-orange-600 transition-colors"
        >
          Schedule Meal 📅
        </motion.a>
      </footer>
    </motion.article>
  );
};

const MealPlanCard: React.FC<Props> = ({ plan, userState, reminders, onUpdatePlan, onReset }) => {
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'meals' | 'grocery'>('meals');
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollY = useRef(0);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current && currentScrollY > 200) {
        setNavVisible(false);
      } else {
        setNavVisible(true);
      }
      lastScrollY.current = currentScrollY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSwap = async (day: number, type: string) => {
    const id = `${day}-${type}`;
    setSwappingId(id);
    try {
      const newMeal = await swapMeal({
        day,
        mealType: type as any,
        existingPlan: plan.plan,
        userState
      });
      const newDayPlans = plan.plan.map(d => {
        if (d.day === day) return { ...d, [type]: newMeal };
        return d;
      });
      onUpdatePlan({ ...plan, plan: newDayPlans });
      triggerHardwareHaptic(15);
    } catch (e) {
      triggerHardwareHaptic([50, 50, 50]);
    } finally {
      setSwappingId(null);
    }
  };

  return (
    <div className="space-y-24">
      {/* 120fps Inertia Saffron Progress */}
      <motion.div 
        className="fixed top-0 left-0 right-0 h-2 bg-gradient-to-r from-orange-500 via-orange-600 to-red-600 z-[100] origin-left"
        style={{ scaleX }}
      />

      <motion.section 
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-[5rem] p-16 shadow-2xl border border-gray-50 overflow-hidden relative"
      >
        {/* Parallax Background Accent */}
        <motion.div 
          style={{ y: useTransform(scrollYProgress, [0, 0.3], [0, -50]) }}
          className="absolute -top-20 -right-20 text-[20rem] opacity-[0.03] font-black pointer-events-none select-none"
        >
          THALI
        </motion.div>

        <div className="flex flex-col md:flex-row justify-between items-start mb-16 gap-10 relative z-10">
          <div className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-[0.6em] text-gray-300">Strategy Negotiated</h3>
            <p className="text-2xl font-brand font-black text-gray-800 max-w-xl leading-relaxed">{plan.personaInsight}</p>
            <div className="flex flex-wrap gap-4 mt-6">
              <motion.div 
                whileHover={{ scale: 1.05 }}
                className="inline-flex items-center px-8 py-3 bg-orange-50 text-orange-600 rounded-full text-xs font-black uppercase border-2 border-orange-100 shadow-sm"
              >
                {plan.budgetStatus === 'Within Budget' ? '💰 Ambani Mode' : plan.budgetStatus === 'Tight' ? '🤏 Paisa Vasool' : '🚫 Abba Nahi Maanenge'}
              </motion.div>
              <motion.div 
                className="inline-flex items-center px-8 py-3 bg-indigo-50 text-indigo-600 rounded-full text-xs font-black uppercase border-2 border-indigo-100 shadow-sm"
              >
                ♻️ {plan.reusedIngredients.length} Component Loops
              </motion.div>
            </div>
          </div>
          <motion.button 
            whileHover={{ scale: 1.05, rotate: -2, backgroundColor: '#f97316' }}
            whileTap={HAPTIC_TAP}
            onClick={() => { triggerHardwareHaptic(20); downloadICS(generateCalendarICS(plan.plan), 'JugaaduThali.ics'); }}
            className="bg-black text-white px-12 py-6 rounded-[3rem] text-sm font-black uppercase tracking-[0.3em] shadow-2xl transition-all"
          >
            Export All (.ICS) 📅
          </motion.button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {reminders.map((r, i) => (
            <motion.article 
              key={i} 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.2 }}
              className="bg-gray-50/50 p-10 rounded-[4rem] border-2 border-transparent hover:border-orange-100 hover:bg-white transition-all cursor-default group"
            >
              <div className="flex justify-between items-center mb-6">
                <span className="text-orange-600 font-black text-3xl">{r.time}</span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300 group-hover:text-orange-500 transition-colors">{r.type}</span>
              </div>
              <p className="text-xl font-black text-gray-900 leading-tight">{r.label}</p>
              <p className="text-sm text-gray-400 mt-6 font-medium italic leading-relaxed opacity-60">“{r.justification}”</p>
            </motion.article>
          ))}
        </div>
      </motion.section>

      {/* Floating Tab Switcher with Smart-Hide */}
      <AnimatePresence>
        {navVisible && (
          <motion.nav 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[90] pointer-events-none"
          >
            <div className="bg-black/95 backdrop-blur-2xl p-2.5 rounded-full shadow-[0_30px_60px_rgba(0,0,0,0.5)] border border-white/10 flex gap-2 pointer-events-auto">
              <motion.button 
                whileTap={HAPTIC_TAP}
                onClick={() => { triggerHardwareHaptic(5); setActiveTab('meals'); }} 
                className={`px-14 py-5 rounded-full text-xs font-black uppercase tracking-[0.3em] transition-all duration-500 ${activeTab === 'meals' ? 'bg-white text-black' : 'text-gray-400 hover:text-white'}`}
              >
                Strategy
              </motion.button>
              <motion.button 
                whileTap={HAPTIC_TAP}
                onClick={() => { triggerHardwareHaptic(5); setActiveTab('grocery'); }} 
                className={`px-14 py-5 rounded-full text-xs font-black uppercase tracking-[0.3em] transition-all duration-500 ${activeTab === 'grocery' ? 'bg-white text-black' : 'text-gray-400 hover:text-white'}`}
              >
                Grocery
              </motion.button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {activeTab === 'meals' ? (
          <motion.div 
            key="meals"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-48"
          >
            {plan.plan.map((day, dayIndex) => (
              <section key={day.day} className="space-y-16">
                <motion.div 
                  initial={{ opacity: 0, x: -50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="flex items-center gap-10"
                >
                  <h3 className="text-7xl font-brand font-black text-gray-900 tracking-tighter">Day {day.day}</h3>
                  <div className="h-0.5 flex-grow bg-gradient-to-r from-orange-500/50 to-transparent" />
                </motion.div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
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
          </motion.div>
        ) : (
          <motion.section 
            key="grocery"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bg-white rounded-[5rem] p-24 shadow-2xl border border-gray-50"
          >
            <div className="max-w-5xl mx-auto space-y-24">
              <header className="text-center space-y-6">
                <h3 className="text-7xl font-brand font-black text-gray-900 tracking-tighter">Procurement</h3>
                <p className="text-xl text-gray-400 font-medium max-w-xl mx-auto">Consolidated thali essentials adjusted for market grounding.</p>
              </header>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-20">
                {['Vegetables', 'Staples', 'Proteins', 'Others'].map(cat => {
                  const items = plan.shoppingList.filter(i => i.category === cat);
                  return items.length > 0 && (
                    <motion.article 
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      key={cat} 
                      className="space-y-8"
                    >
                      <h4 className="text-[13px] font-black text-orange-500 uppercase tracking-[0.5em] border-l-4 border-orange-500 pl-6">{cat}</h4>
                      <ul className="space-y-6">
                        {items.map((it, idx) => (
                          <li key={idx} className="flex justify-between items-center border-b-2 border-gray-50 pb-4 group cursor-default">
                            <span className="text-lg font-bold text-gray-700 group-hover:text-orange-600 transition-colors duration-300">{it.name}</span>
                            <span className="text-xs font-black text-gray-300 bg-gray-50 px-3 py-1 rounded-full group-hover:text-gray-900 duration-300">{it.quantity}</span>
                          </li>
                        ))}
                      </ul>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="text-center pt-32">
        <motion.button 
          whileHover={{ color: '#ef4444', scale: 1.1 }}
          whileTap={HAPTIC_TAP}
          onClick={() => { triggerHardwareHaptic(30); onReset(); }} 
          className="bg-gray-100 text-gray-300 px-20 py-8 rounded-full text-xs font-black uppercase tracking-[0.6em] transition-all hover:bg-red-50 hover:shadow-xl"
        >
          Destruct All Strategy
        </motion.button>
      </div>
    </div>
  );
};

export default MealPlanCard;
