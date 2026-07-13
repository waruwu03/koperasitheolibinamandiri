import React, { useState, useMemo } from 'react';
import { Download, FileText, Calendar, Filter } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { formatRupiah } from '../utils/formatters';

export default function Laporan() {
  const { transactions, loading } = useAppContext();
  const [filterType, setFilterType] = useState<string>('semua');
  const [filterPeriode, setFilterPeriode] = useState<string>('harian');

  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      const matchType = filterType === 'semua' || tx.tipe === filterType;
      // Filter periode bisa dikembangkan di sini (misal filter berdasarkan rentang tanggal riil)
      // Untuk prototipe, kita tampilkan semua yang match type
      return matchType;
    });
  }, [transactions, filterType, filterPeriode]);

  const handleExport = (format: string) => {
    alert(`Mengekspor laporan dalam format ${format.toUpperCase()}...\n(Fitur ekspor akan memerlukan library eksternal pada versi final).`);
  };

  if (loading) {
    return <div className="py-12 text-center text-slate-400 text-sm">Menyiapkan data laporan...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-950 p-4 md:p-6 rounded-xl border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-500" />
            Laporan Koperasi Terpadu
          </h3>
          <p className="text-xs text-slate-400 mt-1">Ekspor laporan Dropan, Angsuran, Kas, dan Tabungan</p>
        </div>
        
        <div className="flex gap-2 w-full md:w-auto">
          <button onClick={() => handleExport('pdf')} className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-rose-500/10 text-rose-400 border border-rose-500/30 px-3 py-2 rounded-lg text-xs font-bold hover:bg-rose-500/20 transition-colors">
            <Download className="w-4 h-4" /> PDF
          </button>
          <button onClick={() => handleExport('excel')} className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3 py-2 rounded-lg text-xs font-bold hover:bg-emerald-500/20 transition-colors">
            <Download className="w-4 h-4" /> Excel
          </button>
          <button onClick={() => handleExport('csv')} className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-blue-500/10 text-blue-400 border border-blue-500/30 px-3 py-2 rounded-lg text-xs font-bold hover:bg-blue-500/20 transition-colors">
            <Download className="w-4 h-4" /> CSV
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 bg-slate-950 p-4 rounded-xl border border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 mb-3 uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5" /> Filter Kategori
          </div>
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
          >
            <option value="semua">Semua Transaksi</option>
            <option value="dropan">Pencairan Dropan</option>
            <option value="storting">Angsuran / Storting</option>
            <option value="tabungan">Tabungan Nasabah</option>
            <option value="kasbon">Kasbon Karyawan</option>
          </select>
        </div>
        
        <div className="flex-1 bg-slate-950 p-4 rounded-xl border border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 mb-3 uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5" /> Rentang Waktu
          </div>
          <select 
            value={filterPeriode} 
            onChange={(e) => setFilterPeriode(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
          >
            <option value="harian">Laporan Harian (Hari Ini)</option>
            <option value="mingguan">Laporan Mingguan</option>
            <option value="bulanan">Laporan Bulanan</option>
            <option value="tahunan">Laporan Tahunan</option>
          </select>
        </div>
      </div>

      {/* Preview Table */}
      <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
        <div className="bg-slate-900/50 p-4 border-b border-slate-800 flex justify-between items-center">
          <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Preview Laporan</h4>
          <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded font-mono">
            {filteredTransactions.length} Data
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px] bg-slate-900/20">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Nasabah</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Petugas</th>
                <th className="py-3 px-4 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredTransactions.length > 0 ? filteredTransactions.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-900/30">
                  <td className="py-3 px-4 font-mono">{tx.tanggal}</td>
                  <td className="py-3 px-4 font-bold text-white">{tx.customerName}</td>
                  <td className="py-3 px-4 text-emerald-400 font-bold uppercase text-[10px]">{tx.tipe}</td>
                  <td className="py-3 px-4 text-slate-400">{tx.karyawanName}</td>
                  <td className="py-3 px-4 text-right font-bold text-white">
                    {formatRupiah(tx.jumlah)}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 italic">
                    Tidak ada data untuk filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
