import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';

const ResortContext = createContext(null);

export function ResortProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [slots, setSlots] = useState([]);
  const [paymentMode, setPaymentMode] = useState('DEMO');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchResortData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await api.get('/resort');
      if (data?.success) {
        setSettings(data.data.settings);
        setGallery(data.data.gallery || []);
        setFacilities(data.data.facilities || []);
        setSlots(data.data.slots || []);
        setPaymentMode(data.data.paymentMode || 'DEMO');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to connect to resort server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResortData();
  }, [fetchResortData]);

  return (
    <ResortContext.Provider
      value={{
        settings,
        gallery,
        facilities,
        slots,
        paymentMode,
        loading,
        error,
        refresh: fetchResortData,
      }}
    >
      {children}
    </ResortContext.Provider>
  );
}

export function useResort() {
  const ctx = useContext(ResortContext);
  if (!ctx) throw new Error('useResort must be used within ResortProvider');
  return ctx;
}
