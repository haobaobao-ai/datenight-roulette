
import React, { useState, useRef, useEffect } from 'react';
import { chatWithGemini } from '../services/geminiService';
import { ChatMessage } from '../types';

const ChatBot: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      
      const response = await chatWithGemini(input, history, useThinking);
      setMessages(prev => [...prev, { role: 'model', text: response, isThinking: useThinking }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', text: "Error connecting to AI. Please check your key." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[400px] bg-white rounded-2xl shadow-inner border border-rose-100 overflow-hidden">
      <div className="bg-rose-50 px-4 py-2 border-b border-rose-100 flex justify-between items-center">
        <span className="text-rose-600 font-bold flex items-center gap-2">
          <i className="fas fa-robot"></i> AI Dating Helper
        </span>
        <label className="flex items-center gap-2 text-xs font-semibold text-rose-400 cursor-pointer hover:text-rose-600 transition">
          <input 
            type="checkbox" 
            checked={useThinking} 
            onChange={e => setUseThinking(e.target.checked)}
            className="rounded text-rose-500 focus:ring-rose-500"
          />
          Thinking Mode
        </label>
      </div>
      
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-10">
            <p className="text-sm italic">"Don't know what to eat? Ask me for recommendations!"</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] px-4 py-2 rounded-2xl text-sm ${
              m.role === 'user' 
                ? 'bg-rose-500 text-white rounded-br-none' 
                : 'bg-gray-100 text-gray-800 rounded-bl-none'
            }`}>
              {m.isThinking && m.role === 'model' && (
                <div className="text-[10px] text-rose-400 mb-1 font-bold uppercase tracking-wider border-b border-rose-100 pb-1 mb-2">
                  <i className="fas fa-brain"></i> Thoughtful Response
                </div>
              )}
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-400 px-4 py-2 rounded-2xl animate-pulse">
              Gemini is thinking...
            </div>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-rose-100 flex gap-2">
        <input 
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder="Ask for suggestions..."
          className="flex-1 bg-gray-50 border-none focus:ring-2 focus:ring-rose-300 rounded-full px-4 py-2 text-sm"
        />
        <button 
          onClick={handleSend}
          disabled={loading}
          className="bg-rose-500 text-white w-10 h-10 rounded-full flex items-center justify-center hover:bg-rose-600 transition"
        >
          <i className="fas fa-paper-plane"></i>
        </button>
      </div>
    </div>
  );
};

export default ChatBot;
