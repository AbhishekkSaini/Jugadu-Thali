
import React, { useState, useRef, useEffect } from 'react';
import { chatWithAI } from '../services/geminiService';
import { ChatMessage } from '../types';

const ChatBot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // Map to Gemini format
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      
      const aiResponse = await chatWithAI(history, input);
      setMessages(prev => [...prev, { role: 'model', text: aiResponse || "Sorry, I lost my whistle. Try again?" }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'model', text: "Error connecting to the kitchen. Check your connection!" }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[60] font-sans">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open Jugaadu Chatbot"
          className="w-16 h-16 bg-orange-600 text-white rounded-full shadow-2xl flex items-center justify-center text-3xl hover:scale-110 transition-transform active:scale-95"
        >
          💬
        </button>
      ) : (
        <div 
          className="w-80 md:w-96 h-[500px] bg-white rounded-[2rem] shadow-2xl border border-gray-100 flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
          role="dialog"
          aria-label="Jugaadu Chat Assistant"
        >
          <header className="p-5 bg-orange-600 text-white flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🤖</span>
              <span className="font-bold tracking-tight">Thali Assistant</span>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              aria-label="Close Chat"
              className="text-white/80 hover:text-white"
            >
              ✕
            </button>
          </header>

          <div 
            ref={scrollRef}
            className="flex-grow overflow-y-auto p-4 space-y-4 bg-[#fcfcf7]/50"
          >
            {messages.length === 0 && (
              <p className="text-gray-400 text-sm text-center italic mt-10">Ask me anything about your thali logic or Indian cooking!</p>
            )}
            {messages.map((m, i) => (
              <div 
                key={i} 
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`max-w-[85%] p-3 rounded-2xl text-sm font-medium shadow-sm ${
                    m.role === 'user' 
                      ? 'bg-orange-500 text-white rounded-tr-none' 
                      : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-100 p-3 rounded-2xl rounded-tl-none animate-pulse flex gap-1">
                  <div className="w-1.5 h-1.5 bg-orange-300 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-orange-300 rounded-full animate-bounce delay-75"></div>
                  <div className="w-1.5 h-1.5 bg-orange-300 rounded-full animate-bounce delay-150"></div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="p-4 border-t border-gray-100 bg-white">
            <div className="flex gap-2">
              <label htmlFor="chat-input" className="sr-only">Type message</label>
              <input 
                id="chat-input"
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask Jugaadu AI..."
                className="flex-grow p-3 bg-gray-50 rounded-xl text-sm border-none focus:ring-2 focus:ring-orange-500 font-medium"
              />
              <button 
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
                className="bg-orange-600 text-white w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-50"
              >
                🚀
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ChatBot;
