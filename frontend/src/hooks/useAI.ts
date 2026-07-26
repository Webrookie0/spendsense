import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

function getAiHeaders() {
  const { aiApiKey, aiProvider } = useAuthStore.getState();
  const key = aiApiKey || (typeof window !== 'undefined' ? localStorage.getItem('spendsense_ai_key') : null);
  const provider = aiProvider || (typeof window !== 'undefined' ? localStorage.getItem('spendsense_ai_provider') : null);
  return key ? { 'X-AI-API-Key': key, 'X-AI-Provider': provider || 'gemini' } : {};
}

export const useInsights = () => {
  return useQuery({
    queryKey: ['ai', 'insights'],
    queryFn: async () => {
      try {
        const response = await api.get('/ai/insights', { headers: getAiHeaders() });
        return response.data;
      } catch (error) {
        console.error('Failed to fetch insights:', error);
        return { insights: [] };
      }
    },
  });
};

export const useCoach = () => {
  return useQuery({
    queryKey: ['ai', 'coach'],
    queryFn: async () => {
      const response = await api.get('/ai/coach', { headers: getAiHeaders() });
      return response.data;
    },
  });
};

export const useChat = () => {
  return useMutation({
    mutationFn: async (message: string) => {
      const response = await api.post('/ai/chat', { message }, { headers: getAiHeaders() });
      return response.data;
    },
  });
};
