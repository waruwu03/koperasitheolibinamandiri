import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { formatRupiah } from '../utils/formatters';
import { DailyReport } from '../types';

export default function Validation() {
  const { dailyReports, loading, loadData } = useAppContext();

  const [selectedReportToClose, setSelectedReportToClose] = useState<DailyReport | null>(null);
  const [actualTunaiInput, setActualTunaiInput] = useState('');
  const [actualTransferInput, setActualTransferInput] = useState('');

  const handleCloseReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReportToClose) return;

    try {
      const response = await fetch(`/api/daily-reports/${selectedReportToClose.tanggal}/close`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actualTunai: Number(actualTunaiInput),
          actualTransfer: Number(actualTransferInput)
        })
      });

      if (response.ok) {
        setSelectedReportToClose(null);
        setActualTunaiInput('');
        setActualTransferInput('');
        loadData();
      } else {
        const d = await response.json();
        alert(d.message || 'Gagal menutup laporan.');
      }
    } catch (err) {
      alert('Gagal menghubungi server.');
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-slate-400 text-sm">Menyinkronkan data koperasi...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
        <h3 className="text-sm font-bold text-white">Validasi & Penutupan Kas Harian</h3>
        <p className="text-xs text-slate-400">
          Sore hari ketika kolektor kembali dari lapangan, mereka menyetor uang tunai. Admin melakukan verifikasi fisik dan transfer bank, lalu menandai status harian menjadi <b>Closed</b>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left List of Open/Closed Reports */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 lg:col-span-2 space-y-4">
          <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Status Buku Kas Harian</h4>

          <div className="space-y-3">
            {dailyReports.map(report => (
              <div
                key={report.tanggal}
                className={`p-4 rounded-xl border transition-all ${
                  selectedReportToClose?.tanggal === report.tanggal
                    ? 'bg-slate-800 border-emerald-500/50'
                    : 'bg-slate-900 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono font-bold text-sm text-white">{report.tanggal}</span>
                    <div className="text-[11px] text-slate-400 mt-1 space-y-0.5">
                      <p>Storting Masuk: <span className="text-emerald-400 font-bold">{formatRupiah(report.totalStorting)}</span> (Tunai: {formatRupiah(report.penerimaanTunai)}, Transfer: {formatRupiah(report.penerimaanTransfer)})</p>
                      <p>Dropan Keluar: <span className="text-amber-400 font-bold">{formatRupiah(report.totalDropan)}</span> | Tabungan: <span className="text-teal-400">{formatRupiah(report.totalTabungan)}</span></p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      report.status === 'Closed'
                        ? 'bg-slate-800 text-slate-400 border border-slate-700'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    }`}>
                      {report.status}
                    </span>

                    {report.status === 'Open' ? (
                      <button
                        onClick={() => {
                          setSelectedReportToClose(report);
                          setActualTunaiInput(String(report.penerimaanTunai));
                          setActualTransferInput(String(report.penerimaanTransfer));
                        }}
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-3 py-1 rounded text-xs transition-colors"
                      >
                        Verifikasi & Tutup Buku
                      </button>
                    ) : (
                      <div className="text-right text-[10px] text-emerald-400 font-semibold">
                        ✓ Cocok (Selesai)
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Form validation */}
        <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 h-fit space-y-4">
          <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Form Verifikasi Setoran</h4>

          {selectedReportToClose ? (
            <form onSubmit={handleCloseReportSubmit} className="space-y-4">
              <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-xs">
                <span className="text-slate-400 block">Tanggal Verifikasi:</span>
                <span className="font-mono text-white font-bold">{selectedReportToClose.tanggal}</span>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-slate-900/50 rounded-lg space-y-1">
                  <span className="text-[10px] text-emerald-400 font-bold block">Penerimaan Tunai Sistem:</span>
                  <span className="text-sm font-semibold text-white">{formatRupiah(selectedReportToClose.penerimaanTunai)}</span>
                  <div className="pt-2">
                    <label className="text-[11px] text-slate-400 block">Uang Fisik Diterima (Tunai)</label>
                    <input
                      type="number"
                      value={actualTunaiInput}
                      onChange={(e) => setActualTunaiInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-900/50 rounded-lg space-y-1">
                  <span className="text-[10px] text-blue-400 font-bold block">Penerimaan Transfer Sistem:</span>
                  <span className="text-sm font-semibold text-white">{formatRupiah(selectedReportToClose.penerimaanTransfer)}</span>
                  <div className="pt-2">
                    <label className="text-[11px] text-slate-400 block">Mutasi Rekening Diterima (Tf)</label>
                    <input
                      type="number"
                      value={actualTransferInput}
                      onChange={(e) => setActualTransferInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2.5 rounded-lg text-xs transition-colors shadow-lg"
              >
                Konfirmasi Kecocokan & Tutup Kas
              </button>
            </form>
          ) : (
            <div className="text-center py-12 text-xs text-slate-500 italic">
              Silakan pilih hari penagihan yang masih "Open" di sebelah kiri untuk memproses serah terima setoran lapangan.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
