import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => {
    try {
      const saved = localStorage.getItem('koorakottai_customer_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('koorakottai_customer_token'));
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [bookingModalState, setBookingModalState] = useState({ open: false, initial: null });

  useEffect(() => {
    if (!token) return;
    api
      .get('/auth/me')
      .then((res) => {
        if (res.data?.success) {
          setCustomer(res.data.data);
          localStorage.setItem('koorakottai_customer_user', JSON.stringify(res.data.data));
        }
      })
      .catch(() => {
        localStorage.removeItem('koorakottai_customer_token');
        localStorage.removeItem('koorakottai_customer_user');
        setToken(null);
        setCustomer(null);
      });
  }, [token]);

  const setSession = useCallback((newToken, customerData) => {
    localStorage.setItem('koorakottai_customer_token', newToken);
    localStorage.setItem('koorakottai_customer_user', JSON.stringify(customerData));
    setToken(newToken);
    setCustomer(customerData);
  }, []);

  const logoutCustomer = useCallback(() => {
    localStorage.removeItem('koorakottai_customer_token');
    localStorage.removeItem('koorakottai_customer_user');
    setToken(null);
    setCustomer(null);
  }, []);

  const openOtpModal = useCallback(() => setOtpModalOpen(true), []);
  const closeOtpModal = useCallback(() => setOtpModalOpen(false), []);

  const openBookingModal = useCallback((initial = null) => {
    setBookingModalState({ open: true, initial });
  }, []);
  const closeBookingModal = useCallback(() => {
    setBookingModalState({ open: false, initial: null });
  }, []);

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        token,
        isCustomerLoggedIn: Boolean(token && customer),
        setSession,
        logoutCustomer,
        otpModalOpen,
        openOtpModal,
        closeOtpModal,
        bookingModalOpen: bookingModalState.open,
        bookingModalInitial: bookingModalState.initial,
        openBookingModal,
        closeBookingModal,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
  return ctx;
}
