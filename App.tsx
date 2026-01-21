
import React, { useState, useEffect, useRef } from 'react';
import { Restaurant, SyncEvent } from './types';
import Wheel from './components/Wheel';
import ChatBot from './components/ChatBot';
import ImageAnalyzer from './components/ImageAnalyzer';
import { io, Socket } from 'socket.io-client';

const App: React.FC = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([
    { id: '1', name: 'Hot Pot', weight: 1, addedBy: 'Me' },
    { id: '2', name: 'Sushi Bar', weight: 1, addedBy: 'Her' },
    { id: '3', name: 'Pizza Place', weight: 1, addedBy: 'Me' },
    { id: '4', name: 'Korean BBQ', weight: 1, addedBy: 'Her' },
  ]);
  const [newResName, setNewResName] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<Restaurant | null>(null);
  const [syncCode, setSyncCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') || 'SWEETHEARTS-123';
  });
  
  // User identity state
  const [myNickname, setMyNickname]  = useState(() => localStorage.getItem('myNickname') || 'Hao Ge');
  const [partnerNickname, setPartnerNickname] = useState(() => localStorage.getItem('partnerNickname') || 'Li Xiao Nan');
  const [isEditingNames, setIsEditingNames] = useState(false);
  
  // AI Config State
  const [aiConfig, setAiConfig] = useState(() => {
    const saved = localStorage.getItem('aiConfig');
    return saved ? JSON.parse(saved) : { provider: 'gemini', apiKey: '', baseUrl: '', modelName: '' };
  });

  const socketRef = useRef<Socket | null>(null);

  // Save nicknames to local storage
  useEffect(() => {
    localStorage.setItem('myNickname', myNickname);
    localStorage.setItem('partnerNickname', partnerNickname);
  }, [myNickname, partnerNickname]);

  const saveAIConfig = () => {
    localStorage.setItem('aiConfig', JSON.stringify(aiConfig));
    alert('AI Settings Saved!');
  };

  // Initialize sync channel
  useEffect(() => {
    // Connect to the server
    // In development: http://localhost:3001
    // In production (served by same origin): /
    const socketUrl = import.meta.env.PROD ? '/' : 'http://localhost:3001';
    socketRef.current = io(socketUrl);

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Connected to server with ID:', socket.id);
      socket.emit('join_room', syncCode);
    });

    socket.on('init_state', (state: any) => {
      if (state.restaurants) setRestaurants(state.restaurants);
      if (state.winner) setWinner(state.winner);
    });

    socket.on('spin', (data: { rotation: number }) => {
      handleSpin(data.rotation, false);
    });

    socket.on('update_restaurants', (data: Restaurant[]) => {
      setRestaurants(data);
    });

    socket.on('result', (data: Restaurant) => {
      setWinner(data);
    });

    return () => {
      socket.disconnect();
    };
  }, [syncCode]);

  const broadcast = (type: SyncEvent['type'], payload: any) => {
    if (!socketRef.current) return;

    switch (type) {
      case 'SPIN':
        socketRef.current.emit('spin', { roomId: syncCode, rotation: payload.rotation });
        break;
      case 'UPDATE_RESTAURANTS':
        socketRef.current.emit('update_restaurants', { roomId: syncCode, restaurants: payload });
        break;
      case 'RESULT':
        socketRef.current.emit('result', { roomId: syncCode, winner: payload });
        break;
    }
  };

  const handleSpin = (customRotation?: number, shouldBroadcast = true) => {
    if (isSpinning) return;
    
    setWinner(null);
    const newRotation = customRotation ?? (rotation + 3600 + Math.random() * 3600);
    setRotation(newRotation);
    setIsSpinning(true);

    if (shouldBroadcast) {
      broadcast('SPIN', { rotation: newRotation });
    }

    // Determine result based on rotation
    setTimeout(() => {
      setIsSpinning(false);
      const normalizedRotation = (newRotation % 360);
      // Logic for selecting winner based on normalized rotation (D3 specifics)
      // For simplicity, we choose a random one for the result if not pre-synced
      const totalWeight = restaurants.reduce((sum, r) => sum + r.weight, 0);
      let cumulative = 0;
      const targetWeight = (1 - normalizedRotation / 360) * totalWeight;
      
      let found = restaurants[0];
      for (const res of restaurants) {
        cumulative += res.weight;
        if (cumulative >= targetWeight) {
          found = res;
          break;
        }
      }
      
      setWinner(found);
      if (shouldBroadcast) {
        broadcast('RESULT', found);
      }
    }, 5000);
  };

  const addRestaurant = () => {
    if (!newResName.trim()) return;
    const newList = [
      ...restaurants,
      { id: Date.now().toString(), name: newResName, weight: 1, addedBy: 'Me' } // 'Me' represents the current user logically
    ];
    setRestaurants(newList);
    setNewResName('');
    broadcast('UPDATE_RESTAURANTS', newList);
  };

  const removeRestaurant = (id: string) => {
    const newList = restaurants.filter(r => r.id !== id);
    setRestaurants(newList);
    broadcast('UPDATE_RESTAURANTS', newList);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
      <header className="text-center mb-10 relative">
        <button 
          onClick={() => setIsEditingNames(!isEditingNames)}
          className="absolute top-0 right-0 z-50 bg-white/50 backdrop-blur-sm px-4 py-2 rounded-full border border-rose-200 text-rose-500 hover:bg-rose-500 hover:text-white transition-all shadow-sm text-sm font-bold flex items-center gap-2"
        >
          <i className="fas fa-cog"></i> Setup
        </button>

        {isEditingNames && (
          <div className="absolute top-12 right-0 bg-white p-5 rounded-2xl shadow-2xl border border-rose-100 z-50 w-80 text-left max-h-[80vh] overflow-y-auto">
            <h3 className="text-sm font-bold text-gray-700 mb-2 border-b pb-1">Set Nicknames</h3>
            <div className="space-y-2 mb-4">
              <div>
                <label className="text-xs text-gray-500">My Name (You)</label>
                <input 
                  value={myNickname}
                  onChange={e => setMyNickname(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded p-1"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Partner's Name</label>
                <input 
                  value={partnerNickname}
                  onChange={e => setPartnerNickname(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded p-1"
                />
              </div>
            </div>

            <h3 className="text-sm font-bold text-gray-700 mb-2 border-b pb-1">AI Settings (Optional)</h3>
            <div className="space-y-2">
              <div>
                <label className="text-xs text-gray-500">Provider</label>
                <select 
                  value={aiConfig.provider}
                  onChange={e => {
                    const provider = e.target.value as any;
                    let newConfig = { ...aiConfig, provider };
                    if (provider === 'deepseek') {
                      newConfig.baseUrl = 'https://api.deepseek.com';
                      newConfig.modelName = 'deepseek-chat';
                    }
                    setAiConfig(newConfig);
                  }}
                  className="w-full text-sm border border-gray-200 rounded p-1"
                >
                  <option value="gemini">Google Gemini</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="openai">OpenAI / Other</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">API Key</label>
                <input 
                  type="password"
                  value={aiConfig.apiKey}
                  onChange={e => setAiConfig({...aiConfig, apiKey: e.target.value})}
                  placeholder="sk-..."
                  className="w-full text-sm border border-gray-200 rounded p-1"
                />
              </div>
              {(aiConfig.provider === 'openai' || aiConfig.provider === 'deepseek') && (
                <>
                  <div>
                    <label className="text-xs text-gray-500">Base URL</label>
                    <input 
                      value={aiConfig.baseUrl}
                      onChange={e => setAiConfig({...aiConfig, baseUrl: e.target.value})}
                      placeholder="https://api.deepseek.com"
                      className="w-full text-sm border border-gray-200 rounded p-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Model Name</label>
                    <input 
                      value={aiConfig.modelName}
                      onChange={e => setAiConfig({...aiConfig, modelName: e.target.value})}
                      placeholder="deepseek-chat"
                      className="w-full text-sm border border-gray-200 rounded p-1"
                    />
                  </div>
                </>
              )}
              <button 
                onClick={saveAIConfig}
                className="w-full bg-rose-500 text-white text-xs font-bold py-2 rounded mt-2 hover:bg-rose-600"
              >
                Save Settings
              </button>
            </div>
          </div>
        )}

        <h1 className="text-4xl md:text-6xl font-black mb-2 drop-shadow-sm tracking-tight">
          <span className="text-blue-500">Hao</span><span className="text-rose-500">Nan</span> <span className="text-gray-800">选</span>
        </h1>
        <p className="text-rose-400 font-medium italic">"好难选？交给转盘吧！"</p>
        
        <div className="mt-6 flex justify-center items-center gap-3 text-xs">
          {!aiConfig.apiKey && (
            <span className="px-3 py-1 bg-red-100 rounded-full border border-red-200 text-red-600 animate-pulse font-bold">
              <i className="fas fa-exclamation-circle"></i> AI Key Missing
            </span>
          )}
          <span className="px-3 py-1 bg-white/50 rounded-full border border-rose-200 text-rose-600">
            Room: <strong>{syncCode}</strong>
          </span>
          <span className="flex items-center gap-1 text-green-500 font-bold">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-ping"></span>
            Synced
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Management */}
        <div className="lg:col-span-3 space-y-6">
          <div className="glass p-6 rounded-3xl shadow-xl">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <i className="fas fa-list-ul text-rose-500"></i> Options
            </h2>
            <div className="space-y-3 mb-6">
              {restaurants.map(res => (
                <div key={res.id} className="group flex justify-between items-center bg-white/80 p-3 rounded-2xl border border-rose-50 hover:border-rose-200 transition shadow-sm">
                  <span className="text-sm font-medium text-gray-700">{res.name}</span>
                  <button 
                    onClick={() => removeRestaurant(res.id)}
                    className="text-gray-300 group-hover:text-rose-400 transition"
                  >
                    <i className="fas fa-times-circle"></i>
                  </button>
                </div>
              ))}
            </div>
            
            <div className="flex gap-2">
              <input 
                type="text" 
                value={newResName}
                onChange={e => setNewResName(e.target.value)}
                placeholder="New place..."
                className="flex-1 text-xs bg-white rounded-xl border-rose-100 focus:ring-rose-400 focus:border-rose-400 p-2"
              />
              <button 
                onClick={addRestaurant}
                className="bg-rose-500 text-white w-8 h-8 rounded-xl flex items-center justify-center shadow-lg shadow-rose-200"
              >
                <i className="fas fa-plus"></i>
              </button>
            </div>
          </div>

          <ImageAnalyzer />
        </div>

        {/* Center Column: The Wheel */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center space-y-8">
          <div className="relative">
            <Wheel 
              restaurants={restaurants} 
              onResult={setWinner} 
              isSpinning={isSpinning}
              targetRotation={rotation}
            />
            {winner && !isSpinning && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-white/90 p-8 rounded-full shadow-2xl border-4 border-rose-400 animate-bounce flex flex-col items-center">
                  <span className="text-rose-600 font-black text-2xl uppercase tracking-tighter">Winner!</span>
                  <span className="text-gray-800 font-bold text-xl">{winner.name}</span>
                </div>
              </div>
            )}
          </div>

          <button 
            disabled={isSpinning || restaurants.length === 0}
            onClick={() => handleSpin()}
            className={`px-12 py-4 rounded-full text-xl font-bold shadow-2xl transition-all active:scale-95 ${
              isSpinning 
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                : 'bg-gradient-to-r from-rose-500 to-pink-500 text-white hover:shadow-rose-300 transform hover:-translate-y-1'
            }`}
          >
            {isSpinning ? 'SPINNING...' : 'GO EAT!'}
          </button>
        </div>

        {/* Right Column: AI & Interaction */}
        <div className="lg:col-span-3 space-y-6">
          <ChatBot />
          
          <div className="glass p-5 rounded-3xl shadow-lg border border-rose-100">
            <h3 className="text-sm font-bold text-rose-500 mb-3 flex items-center gap-2 uppercase tracking-widest">
              Couple Stats
            </h3>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-rose-50 rounded-2xl p-3">
                <div className="text-xl font-bold text-rose-600">
                  {restaurants.filter(r => r.addedBy === 'Me').length}
                </div>
                <div className="text-[10px] text-gray-500 font-bold uppercase">{myNickname}</div>
              </div>
              <div className="bg-pink-50 rounded-2xl p-3">
                <div className="text-xl font-bold text-pink-600">
                  {restaurants.filter(r => r.addedBy === 'Her').length}
                </div>
                <div className="text-[10px] text-gray-500 font-bold uppercase">{partnerNickname}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-16 text-center text-gray-400 text-xs">
        <p>© 2024 DateNight Roulette. Powered by Gemini 3.0 Pro.</p>
        <p className="mt-1">Handcrafted with love for every indecisive couple.</p>
      </footer>
    </div>
  );
};

export default App;
