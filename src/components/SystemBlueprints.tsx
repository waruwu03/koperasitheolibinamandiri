import React, { useState } from 'react';
import { 
  FileText, 
  Database, 
  Map, 
  Activity, 
  GitCommit, 
  Code2, 
  Layers, 
  Palette, 
  Compass, 
  Workflow, 
  Terminal,
  Server,
  BookOpen,
  Milestone,
  Check,
  Copy
} from 'lucide-react';

export default function SystemBlueprints() {
  const [activeSubTab, setActiveSubTab] = useState<'diagrams' | 'db' | 'api' | 'ux' | 'roadmap'>('diagrams');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const sqlSchema = `--- SQL SCHEMA DATABASE KOPERASI & PINJAMAN MIKRO (PostgreSQL) ---

-- 1. Tabel Users & Autentikasi
CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('admin', 'karyawan')) DEFAULT 'karyawan',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Employees (Profil Tambahan Karyawan Lapangan)
CREATE TABLE employees (
    id VARCHAR(50) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    routes TEXT[] DEFAULT '{}', -- Daftar nama jalan/rute tugas
    status VARCHAR(20) DEFAULT 'Active',
    is_online BOOLEAN DEFAULT false,
    last_gps_latitude NUMERIC(10, 8),
    last_gps_longitude NUMERIC(11, 8),
    last_active_at TIMESTAMP
);

-- 3. Tabel Customers (Master Data Nasabah)
CREATE TABLE customers (
    id VARCHAR(50) PRIMARY KEY,
    contract_number VARCHAR(50) UNIQUE NOT NULL,
    nik CHAR(16) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    gender CHAR(1) CHECK (gender IN ('L', 'P')),
    birth_date DATE,
    address TEXT NOT NULL,
    phone VARCHAR(20),
    occupation VARCHAR(100),
    income NUMERIC(15, 2),
    gps_latitude NUMERIC(10, 8),
    gps_longitude NUMERIC(11, 8),
    photo_url TEXT,
    house_photo_url TEXT,
    ktp_photo_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tabel Loans (Data Pinjaman Aktif)
CREATE TABLE loans (
    id VARCHAR(50) PRIMARY KEY,
    loan_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE RESTRICT,
    employee_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    route_name VARCHAR(100) NOT NULL,
    amount_borrowed NUMERIC(15, 2) NOT NULL, -- Plafon
    interest_rate NUMERIC(5, 2) DEFAULT 10.00, -- Persentase Bunga
    tenor_weeks INT DEFAULT 10, -- 10 Minggu default untuk M
    installment_per_period NUMERIC(15, 2) NOT NULL,
    total_to_pay NUMERIC(15, 2) NOT NULL, -- (Plafon + Bunga)
    remaining_balance NUMERIC(15, 2) NOT NULL, -- Sisa Saldo
    savings_deposit NUMERIC(15, 2) DEFAULT 0.00, -- Simpanan awal dipotong
    admin_fee NUMERIC(15, 2) DEFAULT 0.00, -- Biaya Admin
    status VARCHAR(20) CHECK (status IN ('Lancar', 'Macet', 'Lunas')) DEFAULT 'Lancar',
    start_date DATE NOT NULL,
    due_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Tabel Savings (Data Rekening Tabungan)
CREATE TABLE savings (
    id VARCHAR(50) PRIMARY KEY,
    customer_id VARCHAR(50) UNIQUE REFERENCES customers(id) ON DELETE CASCADE,
    balance NUMERIC(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Tabel Savings Transactions (Histori Mutasi Tabungan)
CREATE TABLE saving_transactions (
    id VARCHAR(50) PRIMARY KEY,
    savings_id VARCHAR(50) REFERENCES savings(id) ON DELETE CASCADE,
    employee_id VARCHAR(50) REFERENCES users(id),
    transaction_type VARCHAR(10) CHECK (transaction_type IN ('deposit', 'withdraw')),
    amount NUMERIC(15, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Tabel Payments / Transactions (Rekap Log Transaksi Keuangan)
CREATE TABLE transactions (
    id VARCHAR(50) PRIMARY KEY,
    loan_id VARCHAR(50) REFERENCES loans(id) ON DELETE SET NULL,
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE SET NULL,
    customer_name VARCHAR(100) NOT NULL,
    employee_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    employee_name VARCHAR(100) NOT NULL,
    transaction_type VARCHAR(20) CHECK (transaction_type IN ('storting', 'dropan', 'adm', 'tabungan', 'kasbon')),
    amount NUMERIC(15, 2) NOT NULL,
    payment_method VARCHAR(20) CHECK (payment_method IN ('Tunai', 'Transfer')) DEFAULT 'Tunai',
    transfer_proof_url TEXT,
    gps_latitude NUMERIC(10, 8),
    gps_longitude NUMERIC(11, 8),
    photo_evidence_url TEXT,
    signature_url TEXT,
    status VARCHAR(20) CHECK (status IN ('Pending', 'Approved')) DEFAULT 'Approved',
    created_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Tabel Daily Reports (Tabel Storting Konsolidasi)
CREATE TABLE daily_reports (
    report_date DATE PRIMARY KEY,
    m_customer_count INT DEFAULT 0,
    t_customer_count INT DEFAULT 0,
    total_dropan NUMERIC(15, 2) DEFAULT 0.00,
    total_admin NUMERIC(15, 2) DEFAULT 0.00,
    total_savings NUMERIC(15, 2) DEFAULT 0.00,
    total_storting NUMERIC(15, 2) DEFAULT 0.00,
    total_kasbon NUMERIC(15, 2) DEFAULT 0.00,
    received_cash NUMERIC(15, 2) DEFAULT 0.00,
    received_transfer NUMERIC(15, 2) DEFAULT 0.00,
    old_cash_balance NUMERIC(15, 2) NOT NULL,
    new_cash_balance NUMERIC(15, 2) NOT NULL,
    discrepancy NUMERIC(15, 2) DEFAULT 0.00,
    status VARCHAR(10) CHECK (status IN ('Open', 'Closed')) DEFAULT 'Open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`;

  const apiDocs = `### REST API DOCUMENTATION — ENDPOINT UTAMA

Base URL: /api

1. AUTENTIKASI
   - POST /api/auth/login
     Mengautentikasi pengguna (Admin/Karyawan) menggunakan username dan kata sandi.
     Request Body:
     {
       "username": "budi",
       "password": "..."
     }
     Response Success (200 OK):
     {
       "success": true,
       "user": { "id": "kary-1", "name": "Budi Saputra", "role": "karyawan" }
     }

2. TRANSAKSI (STORTING, DROPAN & TABUNGAN)
   - POST /api/transactions
     Memasukkan transaksi baru dari lapangan (mobile app) yang langsung mengupdate sisa saldo nasabah.
     Request Body (Storting/Angsuran):
     {
       "customerId": "NSB-001",
       "karyawanId": "kary-1",
       "tipe": "storting",
       "jumlah": 200000,
       "metode": "Tunai",
       "tanggal": "2026-07-09"
     }
     Response Success (200 OK):
     {
       "success": true,
       "message": "Transaksi berhasil disimpan dan sisa saldo terupdate.",
       "transactions": [...]
     }

   - POST /api/transactions (Dropan Pinjaman Baru)
     Request Body:
     {
       "karyawanId": "kary-1",
       "tipe": "dropan",
       "jumlah": 2000000,
       "metode": "Tunai",
       "adm": 200000,
       "tabungan": 50000,
       "newCustomerName": "Nasabah Baru",
       "newCustomerAlamat": "Gg. Kelapa",
       "newCustomerTipe": "M"
     }

3. NASABAH & DATA PINJAMAN (TABEL ANSURAN)
   - GET /api/nasabah
     Mengambil seluruh master data nasabah berserta sisa saldo dan tabungannya.
   - GET /api/nasabah/:id
     Mengambil data spesifik nasabah beserta semua log mutasi historis pembayaran.
   - POST /api/nasabah
     Mendaftarkan nasabah baru secara manual dari sisi Web Admin.

4. LAPORAN & REKAP HARIAN (TABEL STORTING)
   - GET /api/daily-reports
     Mengambil daftar rekap keuangan harian terotomatisasi.
   - POST /api/daily-reports/:tanggal/close
     Digunakan oleh Admin sore hari untuk memvalidasi uang fisik, mencatat selisih, dan menutup buku hari itu.`;

  return (
    <div className="space-y-6">
      
      {/* Sub Menu */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'diagrams', label: 'UML & Desain Sistem', icon: Workflow },
          { id: 'db', label: 'Skema Database (ERD / SQL)', icon: Database },
          { id: 'api', label: 'Dokumentasi API', icon: Code2 },
          { id: 'ux', label: 'Sitemap & User Flow', icon: Compass },
          { id: 'roadmap', label: 'Roadmap Pengembangan', icon: Milestone }
        ].map(st => {
          const Icon = st.icon;
          return (
            <button
              key={st.id}
              onClick={() => setActiveSubTab(st.id as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeSubTab === st.id 
                  ? 'bg-emerald-500 text-slate-950 font-bold' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {st.label}
            </button>
          );
        })}
      </div>

      {/* CONTENT SWITCHER */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 min-h-[400px]">
        
        {/* SUBTAB 1: DIAGRAMS (UML) */}
        {activeSubTab === 'diagrams' && (
          <div className="space-y-8 animate-fadeIn">
            <div>
              <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                <Workflow className="w-4.5 h-4.5 text-emerald-400" />
                Arsitektur Alur & Integrasi Data Real-Time
              </h3>
              <p className="text-xs text-slate-400">Cara data mengalir dari lapangan langsung ke dashboard admin dan mengotomatisasi hitungan saldo.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <span className="bg-emerald-400/20 px-1.5 py-0.5 rounded text-[10px]">Langkah 1</span>
                  <span>Petugas Lapangan (Mobile)</span>
                </div>
                <p className="text-xs text-slate-300">Petugas menagih storting ke nasabah di wilayah kerjanya. Melalui aplikasi mobile, petugas memilih nama nasabah dan menginput nominal angsuran.</p>
                <div className="bg-slate-950 p-2 rounded text-[10px] font-mono text-slate-400">
                  POST /api/transactions
                </div>
              </div>

              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <span className="bg-amber-400/20 px-1.5 py-0.5 rounded text-[10px]">Langkah 2</span>
                  <span>Backend Engine (Express / API)</span>
                </div>
                <p className="text-xs text-slate-300">API memproses transaksi secara ACID: mengurangi sisa saldo di master nasabah (Tabel Ansuran), menyimpan log mutasi, dan memicu kalkulasi ulang rekap harian (Tabel Storting).</p>
                <div className="bg-slate-950 p-2 rounded text-[10px] font-mono text-slate-400">
                  UPDATE nasabah SET sisaSaldo = sisaSaldo - jumlah
                </div>
              </div>

              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-400">
                  <span className="bg-teal-400/20 px-1.5 py-0.5 rounded text-[10px]">Langkah 3</span>
                  <span>Super Admin Web (Kantor)</span>
                </div>
                <p className="text-xs text-slate-300">Kasir/Admin di kantor melihat pembaruan data secara real-time pada monitor. Di sore hari petugas datang menyetorkan fisik uang, dicocokkan dengan angka sistem, dan ditutup (Closed).</p>
                <div className="bg-slate-950 p-2 rounded text-[10px] font-mono text-slate-400">
                  STATUS: Closed (Selesai Hari Ini)
                </div>
              </div>
            </div>

            {/* UML Diagrams Rendered Beautifully as Mockups/ASCII */}
            <div className="space-y-6 pt-4 border-t border-slate-900">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">UML Sequence Diagram (Alur Input Storting)</h4>
              <div className="bg-slate-900 p-4 rounded-lg font-mono text-[11px] text-slate-300 overflow-x-auto whitespace-pre leading-relaxed border border-slate-850">
{`[Karyawan Mobile]             [Express API Server]            [Database PostgreSQL]           [Super Admin Web]
        |                              |                               |                                |
        |--- 1. Input Storting ------->|                               |                                |
        |    (Nominal, ID Nasabah)     |                               |                                |
        |                              |--- 2. Validasi & Cari --------|                                |
        |                              |       Data Nasabah & Hari ini>|                                |
        |                              |<-- 3. Data valid -------------|                                |
        |                              |                               |                                |
        |                              |--- 4. Mulai Transaksi DB ---->|                                |
        |                              |    - Tambah log payment       |                                |
        |                              |    - Kurangi sisa saldo       |                                |
        |                              |    - Update rekap harian      |                                |
        |                              |<-- 5. ACID Success -----------|                                |
        |                              |                               |                                |
        |                              |------------------------------------------------ 6. Kirim ------>|
        |                              |                                                 real-time update|
        |<-- 7. Response OK (Sukses) --|                                                                 |
        |                              |                                                                |`}
              </div>
            </div>

            {/* Use Case Diagram */}
            <div className="space-y-4 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">UML Use Case Diagram</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                  <p className="text-xs font-bold text-emerald-400 mb-2">Aktor: Karyawan Lapangan (Mobile)</p>
                  <ul className="text-xs space-y-1.5 text-slate-300 list-disc pl-4">
                    <li>Melakukan login aplikasi mobile</li>
                    <li>Melihat daftar rute penagihan hari ini</li>
                    <li>Mencatat penerimaan angsuran (Storting)</li>
                    <li>Mengunggah foto bukti transfer nasabah</li>
                    <li>Menginput dropan pinjaman baru di lapangan</li>
                    <li>Melihat rincian kas pribadi di tangan</li>
                  </ul>
                </div>
                <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                  <p className="text-xs font-bold text-indigo-400 mb-2">Aktor: Super Admin (Web Dashboard)</p>
                  <ul className="text-xs space-y-1.5 text-slate-300 list-disc pl-4">
                    <li>Memantau total saldo kas & perputaran harian</li>
                    <li>Menambah/mengedit rute dan data nasabah baru</li>
                    <li>Mengelola pembagian wilayah kerja karyawan</li>
                    <li>Memvalidasi & mencocokkan uang fisik vs sistem</li>
                    <li>Menutup pembukuan harian koperasi</li>
                    <li>Mengekspor laporan keuangan terstruktur</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 2: DATABASE */}
        {activeSubTab === 'db' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Database className="w-4.5 h-4.5 text-emerald-400" />
                  Skema Tabel Database PostgreSQL Relasional
                </h3>
                <p className="text-xs text-slate-400">Struktur DDL ternormalisasi yang digunakan untuk menjamin integritas data koperasi.</p>
              </div>
              <button
                onClick={() => copyToClipboard(sqlSchema, 'sql')}
                className="bg-slate-900 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-slate-800"
              >
                {copiedId === 'sql' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin SQL</span>
                  </>
                )}
              </button>
            </div>

            {/* SQL Code Block */}
            <div className="relative">
              <pre className="bg-slate-900 text-emerald-300 p-5 rounded-lg font-mono text-xs overflow-x-auto whitespace-pre max-h-[500px] border border-slate-850">
                {sqlSchema}
              </pre>
            </div>

            {/* ERD Relationship mapping description */}
            <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Deskripsi Relasi Antar Tabel (ERD)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
                <div className="space-y-1">
                  <p><strong className="text-emerald-400">users ─── employees (1:1)</strong></p>
                  <p className="text-slate-400">Setiap user dengan role karyawan memiliki satu baris profil employee penugasan rute lapangan.</p>
                </div>
                <div className="space-y-1">
                  <p><strong className="text-emerald-400">customers ─── loans (1:N)</strong></p>
                  <p className="text-slate-400">Satu nasabah bisa memiliki riwayat beberapa pinjaman (tetapi hanya satu pinjaman berstatus aktif pada satu waktu).</p>
                </div>
                <div className="space-y-1">
                  <p><strong className="text-emerald-400">loans ─── transactions (1:N)</strong></p>
                  <p className="text-slate-400">Satu kontrak pinjaman diangsur berkali-kali (menciptakan banyak entitas transaksi bertipe storting).</p>
                </div>
                <div className="space-y-1">
                  <p><strong className="text-emerald-400">customers ─── savings (1:1)</strong></p>
                  <p className="text-slate-400">Setiap nasabah memiliki tepat satu akun tabungan untuk melacak setoran simpanan wajib.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 3: API */}
        {activeSubTab === 'api' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Code2 className="w-4.5 h-4.5 text-emerald-400" />
                  REST API Endpoints & Struktur Request-Response
                </h3>
                <p className="text-xs text-slate-400">Dokumentasi API lengkap untuk menjembatani komunikasi data frontend-backend.</p>
              </div>
              <button
                onClick={() => copyToClipboard(apiDocs, 'api')}
                className="bg-slate-900 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-slate-800"
              >
                {copiedId === 'api' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Dokumen API</span>
                  </>
                )}
              </button>
            </div>

            <div className="bg-slate-900 p-5 rounded-lg text-xs font-mono text-slate-300 border border-slate-850 whitespace-pre-wrap leading-relaxed max-h-[500px] overflow-y-auto">
              {apiDocs}
            </div>
          </div>
        )}

        {/* SUBTAB 4: SITEMAP & USER FLOW */}
        {activeSubTab === 'ux' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h3 className="text-sm font-bold text-white mb-1">Arsitektur Informasi & Aliran Navigasi Pengguna</h3>
              <p className="text-xs text-slate-400">Sitemap menu hierarki dan peta jalan aksi pengguna untuk kedua jenis peran.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Super Admin Web Sitemap */}
              <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  Sitemap Web Admin (Super Admin)
                </h4>
                <div className="font-mono text-xs text-slate-300 space-y-2 whitespace-pre leading-relaxed">
{`📁 WEB ADMIN DASHBOARD
 ├── 📊 1. Rekap Utama (Tabel Storting Harian)
 ├── 👥 2. Manajemen Nasabah (Tabel Ansuran)
 │    ├── 📝 Registrasi Nasabah Baru
 │    └── 🔍 Detail & Riwayat Pinjaman
 ├── 🛡️ 3. Manajemen Karyawan
 │    └── 🗺️ Pembagian Area Tugas / Rute
 ├── 🕒 4. Riwayat Transaksi (Log Global)
 └── 🔐 5. Validasi Setoran Sore Hari
      └── 🛑 Tutup Buku Harian`}
                </div>
              </div>

              {/* Mobile Staff Sitemap */}
              <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Compass className="w-4 h-4" />
                  Sitemap Mobile App (Karyawan)
                </h4>
                <div className="font-mono text-xs text-slate-300 space-y-2 whitespace-pre leading-relaxed">
{`📱 MOBILE PETUGAS LAPANGAN
 ├── 🔐 1. Login Petugas (Multi-rute)
 ├── 🏠 2. Beranda Petugas (Tagihan Hari Ini)
 │    ├── 📍 Filter Wilayah / Alamat Tugas
 │    └── 👤 Rincian Profil Nasabah
 ├── 💵 3. Input Storting (Pembayaran Angsuran)
 │    └── 📤 Upload Bukti Transfer (Non-Tunai)
 ├── 🤝 4. Input Dropan (Pinjaman Baru di Lapangan)
 └── 💼 5. Rekap Harian Pribadi (Kas di Tangan)`}
                </div>
              </div>
            </div>

            {/* Design System Tokens */}
            <div className="bg-slate-900/30 p-5 rounded-xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-emerald-400" />
                Design System & Pedoman Antarmuka
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="p-3 bg-slate-950 rounded border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-mono">PRIMARY COLOR</p>
                  <p className="font-bold text-white mt-1">Emerald Green</p>
                  <p className="text-[10px] font-mono text-emerald-400">#10b981 (Tailwind 500)</p>
                </div>
                <div className="p-3 bg-slate-950 rounded border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-mono">BACKGROUND</p>
                  <p className="font-bold text-white mt-1">Slate Obsidian</p>
                  <p className="text-[10px] font-mono text-slate-400">#020617 (Slate 950)</p>
                </div>
                <div className="p-3 bg-slate-950 rounded border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-mono">TYPOGRAPHY</p>
                  <p className="font-bold text-white mt-1">Sans-Serif Inter</p>
                  <p className="text-[10px] text-slate-400">UI Clean & Readability</p>
                </div>
                <div className="p-3 bg-slate-950 rounded border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-mono">ICONS SOURCE</p>
                  <p className="font-bold text-white mt-1">Lucide React Icons</p>
                  <p className="text-[10px] text-slate-400">Scalable Vector Icons</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 5: ROADMAP */}
        {activeSubTab === 'roadmap' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h3 className="text-sm font-bold text-white mb-1">Spesifikasi Arsitektur Mobile & Roadmap Pengembangan</h3>
              <p className="text-xs text-slate-400">Implementasi teknis rujukan berbasis React Native untuk mendukung operasi offline-first di wilayah minim sinyal.</p>
            </div>

            {/* React Native Technical Stack Details */}
            <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Code2 className="w-4.5 h-4.5 text-emerald-400" />
                Spesifikasi Paket React Native Mobile (Sesuai Kebutuhan Fitur)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-850 space-y-1">
                  <p className="font-bold text-amber-400">1. Offline First & Sync</p>
                  <p className="text-slate-300">Menggunakan <span className="font-mono text-emerald-400">WatermelonDB</span> atau <span className="font-mono text-emerald-400">@react-native-async-storage/async-storage</span> + SQLite local cache. Data disimpan lokal ketika offline dan otomatis sinkron via REST/JSON.</p>
                </div>
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-850 space-y-1">
                  <p className="font-bold text-amber-400">2. Kamera & Galeri</p>
                  <p className="text-slate-300">Menggunakan <span className="font-mono text-emerald-400">react-native-vision-camera</span> atau Expo ImagePicker untuk mengambil foto kuitansi/bukti fisik serta memilih file dari galeri ponsel.</p>
                </div>
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-850 space-y-1">
                  <p className="font-bold text-amber-400">3. GPS & Geolocation</p>
                  <p className="text-slate-300">Menggunakan <span className="font-mono text-emerald-400">react-native-geolocation-service</span> untuk melacak koordinat presisi petugas lapangan guna memverifikasi titik penagihan riil.</p>
                </div>
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-850 space-y-1">
                  <p className="font-bold text-amber-400">4. QR Code Scanner & Push Notif</p>
                  <p className="text-slate-300">Scan QR via <span className="font-mono text-emerald-400">vision-camera-code-scanner</span>. Push Alerts real-time ditenagai oleh <span className="font-mono text-emerald-400">Firebase Cloud Messaging (FCM)</span> untuk info plafon cair.</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex gap-4 items-start p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="bg-emerald-500 text-slate-950 rounded-full w-6 h-6 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">1</div>
                <div>
                  <h4 className="text-xs font-bold text-white">FASE 1: Penyempurnaan Basis Data & Backend API (Minggu 1-2)</h4>
                  <p className="text-xs text-slate-400 mt-1">Migrasi database lokal JSON ini ke database PostgreSQL relasional sesungguhnya di cloud (seperti Supabase/Cloud SQL). Penyiapan autentikasi JWT aman, setup log audit aktivitas, serta konektivitas Prisma ORM.</p>
                </div>
              </div>

              <div className="flex gap-4 items-start p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="bg-emerald-500 text-slate-950 rounded-full w-6 h-6 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">2</div>
                <div>
                  <h4 className="text-xs font-bold text-white">FASE 2: Inisiasi React Native Mobile & Offline-First (Minggu 3-5)</h4>
                  <p className="text-xs text-slate-400 mt-1">Pemisahan repository. Sektor web dipoles dengan Next.js. Sektor mobile diinisiasi menggunakan React Native CLI dengan local database WatermelonDB/SQLite untuk mendukung antrean storting secara offline.</p>
                </div>
              </div>

              <div className="flex gap-4 items-start p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="bg-slate-800 text-slate-400 rounded-full w-6 h-6 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">3</div>
                <div>
                  <h4 className="text-xs font-bold text-white">FASE 3: Fitur Spesifik Hardware (Kamera, GPS, & QR Nasabah) (Minggu 6-7)</h4>
                  <p className="text-xs text-slate-400 mt-1">Implementasi integrasi fungsional GPS pada HP petugas untuk mencatat lokasi rumah nasabah saat dropan dan lokasi saat storting. Integrasi modul kamera native untuk scan QR ID nasabah dan upload berkas bukti fisik.</p>
                </div>
              </div>

              <div className="flex gap-4 items-start p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="bg-slate-800 text-slate-400 rounded-full w-6 h-6 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">4</div>
                <div>
                  <h4 className="text-xs font-bold text-white">FASE 4: Uji Coba Lapangan (Pilot Testing) & Rilis Produksi (Minggu 8)</h4>
                  <p className="text-xs text-slate-400 mt-1">Uji coba tertutup (Closed Beta) dengan 2-3 petugas lapangan di satu wilayah kelurahan untuk menguji ketahanan offline-sync, sinkronisasi kas harian, dan validasi selisih kas fisik oleh admin kantor.</p>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
