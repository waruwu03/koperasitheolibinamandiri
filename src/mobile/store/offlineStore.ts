import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface OfflineTransaction {
  id: string; // temp id for queue
  type: 'STORTING' | 'DROPAN' | 'KASBON' | 'TABUNGAN';
  customerId?: string;
  amount: number;
  latitude?: number;
  longitude?: number;
  timestamp: string;
}

interface OfflineState {
  queue: OfflineTransaction[];
  addTransaction: (tx: Omit<OfflineTransaction, 'id' | 'timestamp'>) => void;
  removeTransaction: (id: string) => void;
  clearQueue: () => void;
}

export const useOfflineStore = create<OfflineState>()(
  persist(
    (set) => ({
      queue: [],
      addTransaction: (tx) => 
        set((state) => ({
          queue: [
            ...state.queue,
            {
              ...tx,
              id: Math.random().toString(36).substring(7),
              timestamp: new Date().toISOString(),
            },
          ],
        })),
      removeTransaction: (id) =>
        set((state) => ({
          queue: state.queue.filter((tx) => tx.id !== id),
        })),
      clearQueue: () => set({ queue: [] }),
    }),
    {
      name: 'offline-transactions',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
