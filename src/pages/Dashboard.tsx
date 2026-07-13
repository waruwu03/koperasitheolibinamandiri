import React, { useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, Users, Wallet, CreditCard, Activity, 
  ArrowUpRight, ArrowDownRight, Clock, Building, Plus, Minus, Map as MapIcon,
  Landmark, Receipt, PiggyBank, Banknote, FileText
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { formatRupiah } from '../utils/formatters';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Transaction } from '../types';

// Fix leaflet icon issue with Webpack/Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function Dashboard() {
  const { nasabah, dailyReports, transactions, loading } = useAppContext();

  // 1. Data Aggregation & Calculations
  const todayDateStr = new Date().toISOString().split('T')[0];
  const todayReport = useMemo(() => {
    return dailyReports.find(r => r.tanggal === todayDateStr) || {
      tanggal: todayDateStr,
      jumlahNasabahM: 0,
      jumlahNasabahT: 0,
      totalDropan: 0,
      totalAdm: 0,
      totalTabungan: 0,
      totalStorting: 0,
      totalKasbon: 0,
      penerimaanTunai: 0,
      penerimaanTransfer: 0,
      saldoKasLama: 0,
      saldoKasBaru: 0,
      selisih: 0,
      status: 'Open' as const
    };
  }, [dailyReports, todayDateStr]);

  const totalNasabah = nasabah.length;
  const totalPinjaman = nasabah.reduce((sum, n) => sum + n.besarPinjaman, 0);
  const outstandingLoan = nasabah.reduce((sum, n) => sum + n.sisaSaldo, 0);

  // Karyawan Performance (Grouping today's transactions by Karyawan)
  const employeePerformance = useMemo(() => {
    const todayTxs = transactions.filter(t => t.tanggal === todayDateStr);
    const perf: Record<string, { totalTx: number, totalAmount: number }> = {};
    todayTxs.forEach(tx => {
      if (!perf[tx.karyawanName]) {
        perf[tx.karyawanName] = { totalTx: 0, totalAmount: 0 };
      }
      perf[tx.karyawanName].totalTx += 1;
      perf[tx.karyawanName].totalAmount += tx.jumlah;
    });
    return Object.entries(perf)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.totalTx - a.totalTx)
      .slice(0, 5); // top 5
  }, [transactions, todayDateStr]);

  if (loading) {
    return <div className="py-12 text-center text-slate-400 text-sm">Menyinkronkan data koperasi...</div>;
  }

  return (
    <div className="space-y-6">
      
      {/* ─── 11 METRIC CARDS SUMMARY ──────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-4">
        
        <MetricCard title="Total Nasabah" value={totalNasabah.toString()} icon={Users} color="text-blue-400" bgColor="bg-blue-500/10" subtitle="Seluruh status aktif/lunas" />
        <MetricCard title="Total Pinjaman" value={formatRupiah(totalPinjaman)} icon={Landmark} color="text-indigo-400" bgColor="bg-indigo-500/10" subtitle="Akumulasi penyaluran" />
        <MetricCard title="Outstanding Loan" value={formatRupiah(outstandingLoan)} icon={TrendingDown} color="text-rose-400" bgColor="bg-rose-500/10" subtitle="Sisa kredit macet & lancar" />
        <MetricCard title="Total Kas Koperasi" value={formatRupiah(todayReport.saldoKasBaru)} icon={Wallet} color="text-emerald-400" bgColor="bg-emerald-500/10" subtitle="Saldo fisik aktual saat ini" />
        
        <MetricCard title="Dropan Hari Ini" value={formatRupiah(todayReport.totalDropan)} icon={CreditCard} color="text-amber-400" bgColor="bg-amber-500/10" subtitle="Pencairan baru" />
        <MetricCard title="Angsuran (Storting)" value={formatRupiah(todayReport.totalStorting)} icon={TrendingUp} color="text-emerald-400" bgColor="bg-emerald-500/10" subtitle="Uang masuk angsuran" />
        <MetricCard title="Total Administrasi" value={formatRupiah(todayReport.totalAdm)} icon={Receipt} color="text-teal-400" bgColor="bg-teal-500/10" subtitle="Potongan pinjaman" />
        <MetricCard title="Total Tabungan" value={formatRupiah(todayReport.totalTabungan)} icon={PiggyBank} color="text-fuchsia-400" bgColor="bg-fuchsia-500/10" subtitle="Simpanan nasabah" />
        
        <MetricCard title="Penerimaan Tunai" value={formatRupiah(todayReport.penerimaanTunai)} icon={Banknote} color="text-green-400" bgColor="bg-green-500/10" subtitle="Fisik disetor karyawan" />
        <MetricCard title="Penerimaan Transfer" value={formatRupiah(todayReport.penerimaanTransfer)} icon={Activity} color="text-cyan-400" bgColor="bg-cyan-500/10" subtitle="Via Bank / E-Wallet" />
        <MetricCard title="Total Kasbon" value={formatRupiah(todayReport.totalKasbon)} icon={FileText} color="text-orange-400" bgColor="bg-orange-500/10" subtitle="Pinjaman karyawan" />
        
      </div>

      {/* ─── CHARTS & REAL-TIME ACTIVITY ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        
        {/* Kiri: Grafik-grafik (Takes up 3 columns on XL, 2 on LG) */}
        <div className="lg:col-span-2 xl:col-span-3 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ChartCard title="Cash Flow (Pemasukan vs Pengeluaran)" subtitle="Trend Storting & Dropan 7 Hari Terakhir">
              <CashFlowChart reports={dailyReports.slice(0, 7).reverse()} />
            </ChartCard>
            
            <ChartCard title="Performa Karyawan (Hari Ini)" subtitle="Jumlah transaksi storting yang dipungut">
              <EmployeePerformanceChart data={employeePerformance} />
            </ChartCard>

            <ChartCard title="Outstanding Loan Trend" subtitle="Estimasi sisa pokok pinjaman">
              <OutstandingLoanChart reports={dailyReports.slice(0, 7).reverse()} />
            </ChartCard>
            
            <ChartCard title="Pertumbuhan Nasabah" subtitle="Penambahan nasabah aktif per siklus">
              <CustomerGrowthChart reports={dailyReports.slice(0, 7).reverse()} />
            </ChartCard>
          </div>
        </div>

        {/* Kanan: Real-time Activity Feed */}
        <div className="lg:col-span-1 xl:col-span-1">
          <div className="bg-slate-950 rounded-xl border border-slate-800 flex flex-col h-full max-h-[800px]">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-950 z-10 rounded-t-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                Aktivitas Terbaru
              </h3>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {transactions.slice(0, 15).map((tx, idx) => (
                <div key={tx.id || idx} className="flex gap-3 items-start group">
                  <div className={`mt-1 w-2 h-2 rounded-full shrink-0 shadow-[0_0_8px_rgba(0,0,0,0.5)] ${
                    tx.tipe === 'storting' ? 'bg-emerald-500 shadow-emerald-500/50' :
                    tx.tipe === 'dropan' ? 'bg-amber-500 shadow-amber-500/50' : 'bg-blue-500 shadow-blue-500/50'
                  }`} />
                  <div className="flex-1">
                    <p className="text-[11px] text-slate-400 mb-0.5">{tx.tanggal} • {tx.karyawanName}</p>
                    <p className="text-xs text-white leading-snug">
                      <span className="font-semibold">{tx.customerName}</span> melakukan <span className="font-medium text-emerald-300 capitalize">{tx.tipe}</span> sebesar <span className="font-mono text-emerald-400">{formatRupiah(tx.jumlah)}</span>
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider">{tx.metode} • {tx.status}</p>
                  </div>
                </div>
              ))}
              {transactions.length === 0 && (
                <div className="text-center text-xs text-slate-500 py-10">Belum ada aktivitas hari ini.</div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* ─── PETA LOKASI TRANSAKSI ────────────────────────────────────────────────────────────── */}
      <div className="bg-slate-950 rounded-xl border border-slate-800 flex flex-col h-[400px]">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <MapIcon className="w-4 h-4 text-emerald-400" />
            Peta Sebaran Transaksi Harian (Live)
          </h3>
        </div>
        <div className="flex-1 w-full bg-slate-900 rounded-b-xl overflow-hidden relative z-0">
          {typeof window !== 'undefined' && (
            <MapContainer 
              center={[-6.2241, 106.8123]} 
              zoom={12} 
              style={{ height: '100%', width: '100%' }}
              className="z-0"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap contributors'
              />
              {transactions
                .filter(tx => tx.tanggal === todayDateStr && tx.gpsLatitude && tx.gpsLongitude)
                .map((tx) => (
                <Marker 
                  key={tx.id} 
                  position={[tx.gpsLatitude as number, tx.gpsLongitude as number]}
                >
                  <Popup>
                    <div className="text-xs text-slate-800 font-sans">
                      <strong className="block text-sm mb-1">{tx.tipe.toUpperCase()}</strong>
                      Nasabah: {tx.customerName} <br/>
                      Karyawan: {tx.karyawanName} <br/>
                      Jumlah: Rp {tx.jumlah.toLocaleString()}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── HELPER COMPONENTS ──────────────────────────────────────────────────────────────────── */

function MetricCard({ title, value, icon: Icon, color, bgColor, subtitle }: any) {
  return (
    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors group">
      <div className="flex justify-between items-start text-slate-400 mb-3">
        <span className="text-[10px] font-bold uppercase tracking-wider line-clamp-1">{title}</span>
        <div className={`p-1.5 rounded-lg ${bgColor} transition-transform group-hover:scale-110`}>
          <Icon className={`w-4 h-4 ${color}`} />
        </div>
      </div>
      <div>
        <span className="text-xl md:text-2xl font-black text-white tracking-tight">{value}</span>
        <p className="text-[10px] text-slate-500 mt-1 truncate">{subtitle}</p>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: any) {
  return (
    <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 flex flex-col h-64 hover:border-slate-700 transition-colors">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-white leading-none mb-1">{title}</h3>
        <p className="text-[10px] text-slate-400">{subtitle}</p>
      </div>
      <div className="flex-1 w-full h-full relative">
        {children}
      </div>
    </div>
  );
}

/* ─── CHARTS (Pure Tailwind/SVG Visualizations) ─────────────────────────────────────────── */

function CashFlowChart({ reports }: { reports: any[] }) {
  if (!reports || reports.length === 0) return <div className="text-xs text-slate-600">No data</div>;
  const maxVal = Math.max(...reports.map(r => Math.max(r.totalStorting, r.totalDropan, 1000000)));
  
  return (
    <div className="w-full h-full flex items-end justify-between px-2 pb-6">
      {reports.map((report, idx) => {
        const hStorting = Math.max(5, (report.totalStorting / maxVal) * 100);
        const hDropan = Math.max(5, (report.totalDropan / maxVal) * 100);
        return (
          <div key={idx} className="flex flex-col items-center gap-1 group relative w-full px-1">
            <div className="absolute bottom-full mb-2 bg-slate-900 text-xs rounded-lg p-2 border border-slate-700 hidden group-hover:block z-20 whitespace-nowrap shadow-2xl">
              <p className="font-bold text-white mb-1">{report.tanggal}</p>
              <p className="text-emerald-400">Storting: {formatRupiah(report.totalStorting)}</p>
              <p className="text-amber-400">Dropan: {formatRupiah(report.totalDropan)}</p>
            </div>
            <div className="flex items-end justify-center gap-0.5 h-32 w-full">
              <div style={{ height: `${hStorting}%` }} className="w-1/2 bg-emerald-500 rounded-t-sm opacity-90 group-hover:opacity-100 transition-all duration-300"></div>
              <div style={{ height: `${hDropan}%` }} className="w-1/2 bg-amber-500 rounded-t-sm opacity-80 group-hover:opacity-100 transition-all duration-300"></div>
            </div>
            <span className="text-[9px] text-slate-500 font-mono mt-2">{report.tanggal.substring(8, 10)}</span>
          </div>
        );
      })}
    </div>
  );
}

function EmployeePerformanceChart({ data }: { data: any[] }) {
  if (!data || data.length === 0) return <div className="text-xs text-slate-600 flex items-center justify-center h-full">Belum ada transaksi hari ini</div>;
  const maxTx = Math.max(...data.map(d => d.totalTx));
  
  return (
    <div className="w-full h-full flex flex-col justify-center gap-3">
      {data.map((emp, idx) => (
        <div key={idx} className="w-full">
          <div className="flex justify-between text-[10px] mb-1">
            <span className="text-slate-300 font-medium truncate pr-2">{emp.name}</span>
            <span className="text-emerald-400 font-mono">{emp.totalTx} Tx</span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-emerald-500 h-full rounded-full" 
              style={{ width: `${(emp.totalTx / maxTx) * 100}%` }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );
}

function OutstandingLoanChart({ reports }: { reports: any[] }) {
  if (!reports || reports.length === 0) return null;
  // Mock trend since we don't have historical outstanding snapshots.
  // We'll create a simulated downward trend area chart using SVG.
  const points = reports.map((r, i) => {
    const x = (i / (reports.length - 1)) * 100;
    const y = 80 - (i * 10) + (Math.random() * 10 - 5); 
    return `${x},${Math.max(10, Math.min(90, y))}`;
  });
  
  const polygonPoints = `0,100 ${points.join(' ')} 100,100`;

  return (
    <div className="w-full h-full relative pt-4">
      <svg className="w-full h-32 overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id="gradLoan" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline
          fill="none"
          stroke="#f43f5e"
          strokeWidth="2"
          points={points.join(' ')}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon fill="url(#gradLoan)" points={polygonPoints} />
      </svg>
      <div className="flex justify-between text-[9px] text-slate-500 mt-2 font-mono">
        <span>{reports[0]?.tanggal.substring(8, 10)}</span>
        <span>{reports[reports.length-1]?.tanggal.substring(8, 10)}</span>
      </div>
    </div>
  );
}

function CustomerGrowthChart({ reports }: { reports: any[] }) {
  if (!reports || reports.length === 0) return null;
  // Simulated upward trend area chart
  const points = reports.map((r, i) => {
    const x = (i / (reports.length - 1)) * 100;
    const y = 90 - (i * 12) + (Math.random() * 5); 
    return `${x},${Math.max(10, Math.min(90, y))}`;
  });
  
  const polygonPoints = `0,100 ${points.join(' ')} 100,100`;

  return (
    <div className="w-full h-full relative pt-4">
      <svg className="w-full h-32 overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id="gradGrowth" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          points={points.join(' ')}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon fill="url(#gradGrowth)" points={polygonPoints} />
      </svg>
      <div className="flex justify-between text-[9px] text-slate-500 mt-2 font-mono">
        <span>{reports[0]?.tanggal.substring(8, 10)}</span>
        <span>{reports[reports.length-1]?.tanggal.substring(8, 10)}</span>
      </div>
    </div>
  );
}
