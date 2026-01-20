
import React, { useState, useEffect } from 'react';

const messages = [
  "Bargaining with the local Sabzi Wala... 🥦",
  "Optimizing your Dal-to-Rice ratio... 🍛",
  "Calculating the exact cost of one strand of Kesar... 💸",
  "Ensuring your pressure cooker doesn't lose its whistle... 🔔",
  "Thinking of ways to reuse Day 1's Aloo... ♻️",
  "Checking if your induction stove can handle the 'vibe'... ✨",
  "Applying 100% pure Indian Jugaad to your budget... 🧠",
  "Polishing the steel plates (thali) for you... 🍽️",
  "Waking up the sleeping masalas... 🌶️",
  "Confirming if Dhaniya is really free today... 🌿"
];

const LoadingScreen: React.FC = () => {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-[75vh] text-center p-8 overflow-hidden">
      <div className="relative w-48 h-48 mb-12 flex items-center justify-center">
        {/* Outer shadow/glow ring */}
        <div className="absolute inset-0 bg-orange-100/30 rounded-full blur-3xl animate-pulse"></div>
        
        {/* Static Diamond Frame (Background) */}
        <div className="absolute w-36 h-36 border-[12px] border-orange-50 rounded-[2.5rem] rotate-45 transition-transform duration-700"></div>
        
        {/* Spinning Interactive Ring - Container handles the spin to prevent rotation conflicts */}
        <div className="absolute w-40 h-40 animate-spin">
           <div className="w-full h-full border-[12px] border-orange-500 rounded-[3rem] border-t-transparent border-r-transparent"></div>
        </div>
        
        {/* Floating Thali Emoji */}
        <div className="relative z-10 text-6xl animate-bounce drop-shadow-xl select-none" role="img" aria-label="Cooking Thali">
          🥘
        </div>

        {/* Small spice accents spinning around for extra 'jugaad' vibe */}
        <div className="absolute inset-0 animate-[spin_4s_linear_infinite]">
            <span className="absolute top-0 left-1/2 -translate-x-1/2 text-lg">🌶️</span>
        </div>
        <div className="absolute inset-0 animate-[spin_6s_linear_infinite_reverse]">
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-lg">🧅</span>
        </div>
      </div>

      <div className="space-y-4 max-w-sm">
        <h2 className="text-4xl font-brand font-black text-gray-900 tracking-tighter">Wait for it...</h2>
        <div className="h-16 flex items-center justify-center">
          <p className="text-xl text-orange-600 font-bold animate-in fade-in slide-in-from-bottom-2 duration-500" key={msgIndex}>
            {messages[msgIndex]}
          </p>
        </div>
      </div>

      <div className="mt-12 flex space-x-3">
        <div className="w-3 h-3 bg-orange-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
        <div className="w-3 h-3 bg-orange-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
        <div className="w-3 h-3 bg-orange-400 rounded-full animate-bounce"></div>
      </div>
    </div>
  );
};

export default LoadingScreen;
