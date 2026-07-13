import { Karyawan, Nasabah, Transaction, DailyReport } from '../types';

export const fetchKaryawan = async (): Promise<Karyawan[]> => {
  const res = await fetch('/api/karyawan');
  if (!res.ok) throw new Error('Gagal memuat data karyawan');
  return res.json();
};

export const fetchNasabah = async (): Promise<Nasabah[]> => {
  const res = await fetch('/api/nasabah');
  if (!res.ok) throw new Error('Gagal memuat data nasabah');
  return res.json();
};

export const fetchTransactions = async (): Promise<Transaction[]> => {
  const res = await fetch('/api/transactions');
  if (!res.ok) throw new Error('Gagal memuat data transaksi');
  return res.json();
};

export const fetchDailyReports = async (): Promise<DailyReport[]> => {
  const res = await fetch('/api/daily-reports');
  if (!res.ok) throw new Error('Gagal memuat data laporan harian');
  return res.json();
};

export const addNasabah = async (payload: Partial<Nasabah>) => {
  const res = await fetch('/api/nasabah', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Gagal menambah nasabah');
  return res.json();
};

export const addKaryawan = async (payload: Partial<Karyawan>) => {
  const res = await fetch('/api/karyawan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Gagal menambah karyawan');
  return res.json();
};

export const closeReport = async (tanggal: string, actualTunai: number, actualTransfer: number) => {
  const res = await fetch(`/api/daily-reports/${tanggal}/close`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actualTunai, actualTransfer })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Gagal menutup laporan');
  }
  return res.json();
};

export const createTransaction = async (payload: any) => {
  const res = await fetch('/api/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Gagal membuat transaksi');
  }
  return res.json();
};

export const deleteTransaction = async (txId: string) => {
  const res = await fetch(`/api/transactions/${txId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Gagal membatalkan transaksi');
  return res.json();
};
