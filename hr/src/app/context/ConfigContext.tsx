import React, { createContext, useContext, useEffect, useState } from 'react';
import { adminApi } from '@/app/api/adminApi';

interface SystemConfig {
  company_name: string;
  timezone: string;
  date_format: string;
  work_start_time: string;
  work_end_time: string;
  late_threshold: number;
}

interface ConfigContextType {
  config: SystemConfig;
  loading: boolean;
  refreshConfig: () => Promise<void>;
}

const DEFAULT_CONFIG: SystemConfig = {
  company_name: 'ADMS Corp',
  timezone: 'UTC+7',
  date_format: 'DD/MM/YYYY',
  work_start_time: '09:00',
  work_end_time: '17:00',
  late_threshold: 15
};

const ConfigContext = createContext<ConfigContextType>({
  config: DEFAULT_CONFIG,
  loading: true,
  refreshConfig: async () => {}
});

export const ConfigProvider = ({ children }: { children: React.ReactNode }) => {
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  const fetchConfig = async () => {
    try {
      const data = await adminApi.systemSettingsManagement.getPublicConfig();
      setConfig(data);
    } catch (err) {
      console.error('Failed to fetch public config:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  return (
    <ConfigContext.Provider value={{ config, loading, refreshConfig: fetchConfig }}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => useContext(ConfigContext);
