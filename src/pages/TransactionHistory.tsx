import React from 'react';
import {
  Upload
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { formatRupiah } from '../utils/formatters';

export default function TransactionHistory() {
  const { transactions, loading, loadData } = useAppContext();

  const handleDeleteTransaction = async (txId: string) => {
    if (!confirm('Apakah Anda yakin ingin membatalkan transaksi ini? Saldo nasabah akan dikembalikan.')) return;
    try {
      const response = await fetch(`/api/transactions/${txId}`, { method: 'DELETE' });
      if (response.ok) {
        loadData();
      } else {
        alert('Gagal membatalkan transaksi.');
      }
    } catch (err) {
      alert('Gagal menghapus transaksi.');
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-slate-400 text-sm">Menyinkronkan data koperasi...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex justify-between items-center">
        <div>
          <h3 className="text-sm font-bold text-white">Log Riwayat Transaksi Lapangan</h3>
          <p className="text-xs text-slate-400">Seluruh penagihan, pencairan, dan tabungan masuk real-time tercatat di sini.</p>
        </div>
      </div>

      <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px] bg-slate-900/50">
                <th className="py-3 px-4">ID Transaksi</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Nasabah</th>
                <th className="py-3 px-4">Kolektor Lapangan</th>
                <th className="py-3 px-4">Tipe Transaksi</th>
                <th className="py-3 px-4 text-right">Jumlah</th>
                <th className="py-3 px-4 text-center">Metode</th>
                <th className="py-3 px-4 text-center">Bukti / Status</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {transactions.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-900/30">
                  <td className="py-3 px-4 font-mono font-bold text-slate-400">{tx.id}</td>
                  <td className="py-3 px-4 font-mono">{tx.tanggal}</td>
                  <td className="py-3 px-4 font-bold text-white">{tx.customerName}</td>
                  <td className="py-3 px-4 text-slate-300">{tx.karyawanName}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      tx.tipe === 'storting' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      tx.tipe === 'dropan' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      tx.tipe === 'adm' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                      tx.tipe === 'tabungan' ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20' :
                      'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}>
                      {tx.tipe.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-white">
                    {formatRupiah(tx.jumlah)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] ${tx.metode === 'Tunai' ? 'bg-slate-800 text-slate-300' : 'bg-blue-500/15 text-blue-300'}`}>
                      {tx.metode}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {tx.buktiTransfer ? (
                      <a href={tx.buktiTransfer} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline flex items-center justify-center gap-1">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Lihat Bukti</span>
                      </a>
                    ) : (
                      <span className="text-slate-500 italic">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => handleDeleteTransaction(tx.id)}
                      className="text-rose-400 hover:text-rose-600 font-bold p-1 transition-colors"
                      title="Batalkan transaksi ini"
                    >
                      Batalkan
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
