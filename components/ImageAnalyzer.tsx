
import React, { useState } from 'react';
import { analyzeRestaurantImage } from '../services/geminiService';

const ImageAnalyzer: React.FC = () => {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(',')[1];
      setPreview(reader.result as string);
      setAnalyzing(true);
      setResult(null);
      
      try {
        const text = await analyzeRestaurantImage(base64);
        setResult(text);
      } catch (err) {
        setResult("Analysis failed. Try another image.");
      } finally {
        setAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-white p-4 rounded-2xl shadow-sm border border-rose-100">
      <h3 className="text-rose-600 font-bold mb-3 flex items-center gap-2">
        <i className="fas fa-camera"></i> Analyze Menu/Food
      </h3>
      
      <div className="space-y-4">
        <label className="block">
          <span className="sr-only">Choose photo</span>
          <input 
            type="file" 
            accept="image/*"
            onChange={handleUpload}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-rose-50 file:text-rose-700 hover:file:bg-rose-100 cursor-pointer"
          />
        </label>

        {preview && (
          <div className="relative group">
            <img src={preview} alt="Preview" className="w-full h-40 object-cover rounded-xl border border-rose-100" />
            {analyzing && (
              <div className="absolute inset-0 bg-white/60 flex items-center justify-center rounded-xl">
                <div className="text-rose-600 font-bold animate-bounce">Analyzing...</div>
              </div>
            )}
          </div>
        )}

        {result && (
          <div className="bg-rose-50 p-3 rounded-xl text-xs text-gray-700 leading-relaxed max-h-40 overflow-y-auto border border-rose-200">
            <p className="font-bold text-rose-800 mb-1">AI Recommendation:</p>
            {result}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageAnalyzer;
