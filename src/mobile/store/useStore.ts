import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';
import axios from 'axios';

// Interfaces for our app state
export interface User {
  id: string;
  name: string;
  username: string;
  role: string;
  routes: string[];
}

export interface OfflineTransaction {
  id: string; // local temporary id
  customerId: string;
  tipe: 'storting' | 'dropan' | 'kasbon' | 'tabungan';
  jumlah: number;
  metode: string;
  tanggal: string;
  karyawanId: string;
  gpsLatitude?: number;
  gpsLongitude?: number;
}

interface AppState {
  user: User | null;
  token: string | null;
  isOnline: boolean;
  offlineQueue: OfflineTransaction[];
  setUser: (user: User | null, token?: string | null) => void;
  logout: () => void;
  setOnlineStatus: (status: boolean) => void;
  addToQueue: (tx: OfflineTransaction) => void;
  removeFromQueue: (txId: string) => void;
  clearQueue: () => void;
  syncQueue: (apiUrl: string) => Promise<void>;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isOnline: true,
      offlineQueue: [],
      
      setUser: (user, token) => set({ user, token: token || null }),
      
      logout: () => set({ user: null, token: null }),
      
      setOnlineStatus: (status) => set({ isOnline: status }),
      
      addToQueue: (tx) => set((state) => ({ 
        offlineQueue: [...state.offlineQueue, tx] 
      })),
      
      removeFromQueue: (txId) => set((state) => ({ 
        offlineQueue: state.offlineQueue.filter(t => t.id !== txId) 
      })),
      
      clearQueue: () => set({ offlineQueue: [] }),

      // Sync offline data to the main server when online
      syncQueue: async (apiUrl: string) => {
        const { offlineQueue, removeFromQueue, isOnline, token } = get();
        if (!isOnline || offlineQueue.length === 0) return;

        for (const tx of offlineQueue) {
          try {
            // Strip the temporary 'id' and send to backend
            const { id, ...payload } = tx;
            await axios.post(`${apiUrl}/api/transactions`, payload, {
              headers: { Authorization: `Bearer ${token}` }
            });
            removeFromQueue(id); // success, remove from local queue
          } catch (error) {
            console.error('Failed to sync transaction', tx.id, error);
            // Will remain in queue to retry next time
          }
        }
      }
    }),
    {
      name: 'koperasi-storage', // unique name
      storage: createJSONStorage(() => AsyncStorage), 
    }
  )
);
