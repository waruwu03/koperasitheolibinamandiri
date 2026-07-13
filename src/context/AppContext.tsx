import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { io } from 'socket.io-client';
import { Karyawan, Nasabah, Transaction, DailyReport } from '../types';

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  role: string;
  routes: string[];
}

interface AppContextProps {
  user: AuthUser | null;
  token: string | null;
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>;
  karyawans: Karyawan[];
  nasabah: Nasabah[];
  transactions: Transaction[];
  dailyReports: DailyReport[];
  loading: boolean;
  error: string | null;
  loadData: () => Promise<void>;
  setNasabah: React.Dispatch<React.SetStateAction<Nasabah[]>>;
}

const AppContext = createContext<AppContextProps | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('koperasi_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('koperasi_token') || null;
  });

  const [karyawans, setKaryawans] = useState<Karyawan[]>([]);
  const [nasabah, setNasabah] = useState<Nasabah[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [dailyReports, setDailyReports] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const login = (userData: AuthUser, accessToken: string) => {
    setUser(userData);
    setToken(accessToken);
    localStorage.setItem('koperasi_user', JSON.stringify(userData));
    localStorage.setItem('koperasi_token', accessToken);
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('koperasi_user');
    localStorage.removeItem('koperasi_token');
    await fetch('/api/auth/logout', { method: 'POST' });
  };

  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    let currentToken = localStorage.getItem('koperasi_token');
    const headers = new Headers(options.headers || {});
    if (currentToken) {
      headers.set('Authorization', `Bearer ${currentToken}`);
    }

    let response = await fetch(url, { ...options, headers });

    if (response.status === 401 || response.status === 403) {
      // Try to refresh token
      const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' });
      if (refreshRes.ok) {
        const data = await refreshRes.json();
        setToken(data.accessToken);
        localStorage.setItem('koperasi_token', data.accessToken);
        headers.set('Authorization', `Bearer ${data.accessToken}`);
        response = await fetch(url, { ...options, headers });
      } else {
        logout();
      }
    }
    return response;
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [resKaryawan, resNasabah, resTxs, resReports] = await Promise.all([
        fetchWithAuth('/api/karyawan'),
        fetchWithAuth('/api/nasabah'),
        fetchWithAuth('/api/transactions'),
        fetchWithAuth('/api/daily-reports')
      ]);

      if (resKaryawan.status === 401 || resKaryawan.status === 403) return; // Handled by fetchWithAuth logout

      if (!resKaryawan.ok || !resNasabah.ok || !resTxs.ok || !resReports.ok) {
        throw new Error('Gagal memuat beberapa data dari server.');
      }

      const dKaryawan = await resKaryawan.json();
      const dNasabah = await resNasabah.json();
      const dTxs = await resTxs.json();
      const dReports = await resReports.json();

      setKaryawans(dKaryawan);
      setNasabah(dNasabah);
      setTransactions(dTxs);
      setDailyReports(dReports);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Terjadi kesalahan saat menyinkronkan data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadData();
    } else {
      setLoading(false);
    }

    // Connect to WebSockets server for real-time automatic synchronization
    const socket = io();

    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
    });

    socket.on('data_changed', () => {
      console.log('Change detected in remote DB! Triggering real-time reload...');
      loadData();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Polling fallback every 60 seconds instead of 15 seconds to save resources
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      loadData();
    }, 60000);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <AppContext.Provider value={{
      user,
      token,
      login,
      logout,
      fetchWithAuth,
      karyawans,
      nasabah,
      transactions,
      dailyReports,
      loading,
      error,
      loadData,
      setNasabah
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
