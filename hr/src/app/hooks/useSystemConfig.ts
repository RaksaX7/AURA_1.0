import { create } from 'zustand';
import axios from 'axios';

interface SystemConfig {
  enable_chat: boolean;
  enable_analytics: boolean;
  enable_advanced_rules: boolean;
  isLoading: boolean;
}

interface ConfigStore extends SystemConfig {
  fetchConfig: () => Promise<void>;
}

export const useSystemConfig = create<ConfigStore>((set) => ({
  enable_chat: false,
  enable_analytics: false,
  enable_advanced_rules: false,
  isLoading: true,
  fetchConfig: async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/system-config/');
      set({ ...response.data, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch system config:', error);
      set({ isLoading: false });
    }
  },
}));
