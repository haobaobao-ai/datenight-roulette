
import { GoogleGenAI } from "@google/genai";

// AI Config Interface
interface AIConfig {
  provider: 'gemini' | 'openai' | 'deepseek';
  apiKey: string;
  baseUrl?: string;
  modelName?: string;
}

const getAIConfig = (): AIConfig => {
  const savedConfig = localStorage.getItem('aiConfig');
  if (savedConfig) {
    return JSON.parse(savedConfig);
  }
  return {
    provider: 'gemini',
    apiKey: import.meta.env.VITE_GEMINI_API_KEY || ''
  };
};

const getGeminiClient = (apiKey: string) => {
  return new GoogleGenAI({ apiKey });
};

export const chatWithGemini = async (
  message: string, 
  history: {role: 'user' | 'model', parts: {text: string}[]}[],
  useThinking: boolean = false
): Promise<string> => {
  const config = getAIConfig();

  // OpenAI / DeepSeek Compatible Implementation (via Proxy)
  if (config.provider === 'openai' || config.provider === 'deepseek') {
    try {
      const messages = history.map(h => ({
        role: h.role === 'model' ? 'assistant' : 'user',
        content: h.parts[0].text
      }));
      messages.push({ role: 'user', content: message });

      // Use local proxy to avoid CORS issues
      const backendUrl = import.meta.env.PROD ? '' : 'http://localhost:3001';
      
      // Handle DeepSeek Thinking Mode
      let model = config.modelName;
      if (config.provider === 'deepseek' && useThinking) {
        model = 'deepseek-reasoner';
      }

      const response = await fetch(`${backendUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          apiKey: config.apiKey,
          baseUrl: config.baseUrl,
          model: model,
          messages: [
            { role: 'system', content: "You are a romantic and helpful dating assistant. Help this couple choose a restaurant or give them fun food facts. Keep it sweet and supportive. IMPORTANT: Always answer in Chinese (Simplified)." },
            ...messages
          ]
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'API Error');
      return data.choices[0].message.content;
    } catch (error) {
      console.error("AI API Error:", error);
      throw error;
    }
  }

  // Gemini Implementation (Default)
  const ai = getGeminiClient(config.apiKey);
  
  const genConfig: any = {
    systemInstruction: "You are a romantic and helpful dating assistant. Help this couple choose a restaurant or give them fun food facts. Keep it sweet and supportive. IMPORTANT: Always answer in Chinese (Simplified).",
  };

  if (useThinking) {
    genConfig.thinkingConfig = { thinkingBudget: 32768 };
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash-thinking-exp-01-21', // Updated to a stable model name if needed, assuming user wants thinking
    contents: [
      ...history,
      { role: 'user', parts: [{ text: message }] }
    ],
    config: genConfig
  });

  return response.text || "Sorry, I couldn't think of anything.";
};

export const analyzeRestaurantImage = async (base64Image: string): Promise<string> => {
  const config = getAIConfig();
  const ai = getGeminiClient(config.apiKey);
  
  // Note: Image analysis is currently kept as Gemini-only for simplicity, 
  // as OpenAI vision payload structure differs slightly. 
  // If user switches to OpenAI, this might fail unless updated.
  // For now, we fallback to Gemini or show error if key is missing.
  
  if (config.provider === 'openai') {
     return "Image analysis is currently only available with Gemini. Please switch provider to use this feature.";
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image,
          },
        },
        {
          text: "Analyze this restaurant menu or food photo. Give us a brief, exciting review and tell us what you recommend we order!",
        },
      ],
    },
  });

  return response.text || "I can't see what's in this image clearly.";
};
