import React, { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  Building,
  RefreshCw,
  FileText,
  Users,
  Shield,
  Clock,
  CheckCircle2,
  BookOpen,
  Download,
  LogOut,
  Lock
} from 'lucide-react';
import { AppProvider, useAppContext } from './context/AppContext';
import Dashboard from './pages/Dashboard';
import NasabahList from './pages/NasabahList';
import KaryawanManagement from './pages/KaryawanManagement';
import TransactionHistory from './pages/TransactionHistory';
import Validation from './pages/Validation';
import Laporan from './pages/Laporan';
import SystemBlueprints from './components/SystemBlueprints';
import SystemSettings from './pages/SystemSettings';

type WebTab = 'dashboard' | 'nasabah' | 'karyawan' | 'validasi' | 'transaksi' | 'laporan' | 'blueprints' | 'sistem';

/* ─── WEB ADMIN LAYOUT (halaman utama '/') ───────────────────────── */
function WebAdminPage() {
  const { loading, loadData, user } = useAppContext();
  const [webTab, setWebTab] = useState<WebTab>('dashboard');

  const renderWebContent = () => {
    switch (webTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'nasabah':
        return <NasabahList />;
      case 'karyawan':
        return <KaryawanManagement />;
      case 'transaksi':
        return <TransactionHistory />;
      case 'validasi':
        return <Validation />;
      case 'laporan':
        return <Laporan />;
      case 'sistem':
        return <SystemSettings />;
      case 'blueprints':
        return (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 md:p-6 space-y-6">
            <SystemBlueprints />
          </div>
        );
      default:
        return <Dashboard />;
    }
  };

  const tabConfig = [
    { id: 'dashboard', label: 'Rekap Harian', icon: FileText, desc: 'Tinjauan kas & storting', roles: ['ADMIN', 'KARYAWAN'] },
    { id: 'nasabah', label: 'Data Nasabah', icon: Users, desc: 'Manajemen data & angsuran', roles: ['ADMIN', 'KARYAWAN'] },
    { id: 'karyawan', label: 'Petugas Lapangan', icon: Shield, desc: 'Manajemen rute & akun', roles: ['ADMIN'] },
    { id: 'transaksi', label: 'Riwayat Transaksi', icon: Clock, desc: 'Log storting & dropan', roles: ['ADMIN', 'KARYAWAN'] },
    { id: 'validasi', label: 'Validasi Setoran', icon: CheckCircle2, desc: 'Pencocokan uang fisik', roles: ['ADMIN', 'KARYAWAN'] },
    { id: 'laporan', label: 'Cetak Laporan', icon: Download, desc: 'Export PDF, Excel, CSV', roles: ['ADMIN'] },
    { id: 'sistem', label: 'Sistem & Audit', icon: Shield, desc: 'Backup & Activity Log', roles: ['ADMIN'] },
    { id: 'blueprints', label: 'Dokumen Sistem', icon: BookOpen, desc: 'UML, SQL, ERD & API Docs', roles: ['ADMIN'] }
  ].filter(t => t.roles.includes(user?.role || ''));

  const tabTitles: Record<WebTab, string> = {
    dashboard: 'Rekapitulasi Keuangan Harian',
    nasabah: 'Database Nasabah & Angsuran',
    karyawan: 'Manajemen Petugas Lapangan',
    transaksi: 'Log Seluruh Riwayat Transaksi',
    validasi: 'Verifikasi & Validasi Kas Sore',
    laporan: 'Pusat Laporan & Rekapitulasi Data',
    sistem: 'Pengaturan Sistem & Keamanan',
    blueprints: 'Spesifikasi & Dokumen Arsitektur'
  };

  const tabDescriptions: Record<WebTab, string> = {
    dashboard: 'Kombinasi data dropan, storting, kasbon, dan sisa saldo kas.',
    nasabah: 'Monitor status pinjaman Lancar, Macet, atau Lunas serta kontribusi tabungan.',
    karyawan: 'Kelola penugasan rute/wilayah penagihan storting untuk petugas.',
    transaksi: 'Semua histori penerimaan setoran dan pencairan kredit riil.',
    validasi: 'Hitung dan tutup buku harian untuk menyelaraskan uang fisik vs sistem.',
    laporan: 'Unduh laporan Harian, Mingguan, Bulanan dalam format PDF atau Excel.',
    sistem: 'Pencadangan database SQLite dan log aktivitas audit.',
    blueprints: 'UML Diagrams, Database SQL Schema, REST API Docs, Sitemap, & Roadmap.'
  };

  return (
    <div className="flex-1 w-full bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl flex flex-col md:flex-row max-w-full">

      {/* Sidebar Vertikal */}
      <div className="w-full md:w-64 bg-slate-950 border-b md:border-b-0 md:border-r border-slate-800 p-4 md:p-5 flex flex-col gap-4 shrink-0">
        <div className="hidden md:flex items-center gap-2 px-2 pb-2 border-b border-slate-800/60">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Menu Navigasi</span>
        </div>

        <div className="flex flex-row md:flex-col gap-1.5 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 scrollbar-none">
          {tabConfig.map(t => {
            const Icon = t.icon;
            const isActive = webTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setWebTab(t.id as WebTab)}
                className={`flex items-center md:items-start gap-3 px-3 py-2.5 rounded-xl text-left transition-all shrink-0 md:shrink ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-lg'
                    : 'text-slate-400 hover:bg-slate-800/40 hover:text-white border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                <div className="hidden md:block">
                  <p className="text-xs font-bold leading-none">{t.label}</p>
                  <p className="text-[10px] text-slate-500 mt-1 font-normal line-clamp-1">{t.desc}</p>
                </div>
                <span className="text-xs font-bold md:hidden">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Status Card (Desktop Only) */}
        <div className="hidden md:block mt-auto bg-slate-900/60 border border-slate-800/80 rounded-xl p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <p className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Status Server</p>
          </div>
          <div className="space-y-1 text-[10px] text-slate-400">
            <p>User: <span className="text-white font-mono font-medium">{user?.name} ({user?.role})</span></p>
            <p>Sync: <span className="text-emerald-400 font-medium">Real-time Aktif</span></p>
            <p>Database: <span className="text-white font-mono">SQLite Prisma</span></p>
          </div>
        </div>
      </div>

      {/* Area Konten Utama Sebelah Kanan */}
      <div className="flex-1 flex flex-col bg-slate-900/40 overflow-hidden">
        {/* Header Informasi Halaman */}
        <div className="bg-slate-950/40 border-b border-slate-800/80 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white capitalize flex items-center gap-2">
              {tabTitles[webTab]}
            </h2>
            <p className="text-[11px] text-slate-400 mt-1">
              {tabDescriptions[webTab]}
            </p>
          </div>
          <div className="text-[10px] bg-slate-900 border border-slate-800 px-2.5 py-1 rounded font-mono text-slate-400 hidden sm:block">
            TAB: {webTab.toUpperCase()}
          </div>
        </div>

        {/* Admin Content Area */}
        <div className="p-6 overflow-y-auto max-h-[800px]">
          {renderWebContent()}
        </div>
      </div>
    </div>
  );
}

/* ─── APP SHELL (Header + Footer + Route Outlet) ─────────────────── */
function AppShell() {
  const { loading, loadData, user, logout } = useAppContext();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased">

      {/* HEADER / CONTROL CENTER */}
      <header className="bg-slate-900 border-b border-slate-800 py-3 px-4 md:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/30">
            <Building className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              Sistem Koperasi & Pinjaman Mikro
            </h1>
            <p className="text-xs text-slate-400">
              Portal Super Admin — Dashboard Keuangan & Manajemen Data
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Real-time Indicator */}
          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-full border border-slate-800 text-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-slate-300">Data Terkoneksi</span>
            <button
              onClick={loadData}
              disabled={loading}
              className="p-1 text-slate-400 hover:text-emerald-400 disabled:opacity-50 transition-colors"
              title="Refresh manual data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-full border border-slate-800 text-xs text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 transition-all"
            title="Keluar dari sistem"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* ROUTE CONTENT */}
      <main className="flex-1 p-4 md:p-6 flex flex-col items-center justify-start max-w-[1700px] mx-auto w-full">
        <Routes>
          <Route path="/" element={<WebAdminPage />} />
        </Routes>
      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900 border-t border-slate-800 py-4 px-6 text-center text-xs text-slate-500 mt-auto">
        <p>© 2026 Koperasi Terintegrasi Real-Time. Semua hak dilindungi.</p>
      </footer>

    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AuthWrapper />
    </AppProvider>
  );
}

function AuthWrapper() {
  const { user, login } = useAppContext();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      const data = await res.json();
      if (res.ok && data.success) {
        login(data.user, data.accessToken);
      } else {
        setError(data.message || 'Login gagal.');
      }
    } catch (err) {
      setError('Koneksi ke server terputus.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl max-w-sm w-full space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
              <Lock className="w-6 h-6 text-emerald-400" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">Login Portal Admin</h1>
            <p className="text-xs text-slate-400">Masuk untuk mengelola Koperasi</p>
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs p-3 rounded-lg text-center">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Username</label>
              <input 
                type="text" 
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                placeholder="Masukkan username"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Password</label>
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded-lg transition-colors"
          >
            {isLoading ? 'Memeriksa...' : 'Masuk Sistem'}
          </button>
        </form>
      </div>
    );
  }

  return <AppShell />;
}
