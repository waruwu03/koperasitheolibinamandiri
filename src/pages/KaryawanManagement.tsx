import React, { useState } from 'react';
import {
  Plus,
  MapPin,
  Edit2,
  Trash2
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export default function KaryawanManagement() {
  const { karyawans, loading, loadData } = useAppContext();

  // Add/Edit Karyawan Modal
  const [showAddKaryawanModal, setShowAddKaryawanModal] = useState(false);
  const [editingKaryawanId, setEditingKaryawanId] = useState<string | null>(null);
  const [newKarName, setNewKarName] = useState('');
  const [newKarUsername, setNewKarUsername] = useState('');
  const [newKarRole, setNewKarRole] = useState<'admin' | 'karyawan'>('karyawan');
  const [newKarRoutes, setNewKarRoutes] = useState<string>('Gg. Kelapa, Jl. Merdeka');

  const handleEditClick = (k: any) => {
    setEditingKaryawanId(k.id);
    setNewKarName(k.name);
    setNewKarUsername(k.username);
    setNewKarRole(k.role);
    setNewKarRoutes(k.routes.join(', '));
    setShowAddKaryawanModal(true);
  };

  const handleDeleteKaryawan = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus petugas ini?')) return;
    try {
      const response = await fetch(`/api/karyawan/${id}`, { method: 'DELETE' });
      if (response.ok) {
        loadData();
      } else {
        alert('Gagal menghapus petugas.');
      }
    } catch (err) {
      alert('Koneksi terputus.');
    }
  };

  const handleAddKaryawanWeb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKarName) return;

    try {
      const response = await fetch('/api/karyawan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingKaryawanId || undefined,
          name: newKarName,
          username: newKarUsername || undefined,
          role: newKarRole,
          routes: newKarRoutes.split(',').map(s => s.trim()).filter(Boolean)
        })
      });

      if (response.ok) {
        setNewKarName('');
        setNewKarUsername('');
        setNewKarRoutes('Gg. Kelapa, Jl. Merdeka');
        setEditingKaryawanId(null);
        setShowAddKaryawanModal(false);
        loadData();
      } else {
        alert('Gagal menyimpan data karyawan.');
      }
    } catch (err) {
      alert('Koneksi terputus.');
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-slate-400 text-sm">Menyinkronkan data koperasi...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-slate-950 p-4 rounded-xl border border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-white">Daftar Akun Karyawan & Pembagian Wilayah</h3>
          <p className="text-xs text-slate-400">Petugas lapangan masuk ke aplikasi mobile menggunakan username mereka.</p>
        </div>
        <button
          onClick={() => {
            setEditingKaryawanId(null);
            setNewKarName('');
            setNewKarUsername('');
            setNewKarRole('karyawan');
            setNewKarRoutes('Gg. Kelapa, Jl. Merdeka');
            setShowAddKaryawanModal(true);
          }}
          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Registrasi Petugas Baru
        </button>
      </div>

      {showAddKaryawanModal && (
        <form onSubmit={handleAddKaryawanWeb} className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4 animate-fadeIn">
          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
            <h3 className="text-sm font-bold text-white">
              {editingKaryawanId ? 'Edit Data Petugas' : 'Registrasi Petugas / Karyawan'}
            </h3>
            <button type="button" onClick={() => setShowAddKaryawanModal(false)} className="text-slate-400 hover:text-white">✕</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Nama Lengkap</label>
              <input
                type="text"
                required
                placeholder="Contoh: Ahmad"
                value={newKarName}
                onChange={(e) => {
                  setNewKarName(e.target.value);
                  setNewKarUsername(e.target.value.toLowerCase().replace(/\s+/g, ''));
                }}
                className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Username Login</label>
              <input
                type="text"
                required
                value={newKarUsername}
                onChange={(e) => setNewKarUsername(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Hak Akses</label>
              <select
                value={newKarRole}
                onChange={(e) => setNewKarRole(e.target.value as any)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="karyawan">Karyawan / Kolektor Lapangan</option>
                <option value="admin">Administrator / Back Office</option>
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2 md:col-span-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Wilayah Tugas (Pisahkan Koma)</label>
              <input
                type="text"
                value={newKarRoutes}
                onChange={(e) => setNewKarRoutes(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-900">
            <button type="button" onClick={() => setShowAddKaryawanModal(false)} className="bg-slate-900 hover:bg-slate-800 text-slate-300 px-4 py-1.5 rounded text-xs">Batal</button>
            <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-1.5 rounded text-xs">
              {editingKaryawanId ? 'Simpan Perubahan' : 'Daftarkan Petugas'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {karyawans.map(k => (
          <div key={k.id} className="bg-slate-950 p-5 rounded-xl border border-slate-800 flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-bold text-sm">
                  {k.name[0]}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{k.name}</h4>
                  <p className="text-[11px] text-slate-400 font-mono">ID: {k.id} | Username: {k.username}</p>
                </div>
              </div>

              <div className="space-y-1 pt-1.5">
                <span className="text-[10px] uppercase text-slate-500 block font-semibold">Wilayah Tugas Penagihan:</span>
                <div className="flex flex-wrap gap-1">
                  {k.routes.length > 0 ? (
                    k.routes.map(r => (
                      <span key={r} className="text-[10px] bg-slate-900 text-slate-300 px-2 py-0.5 rounded border border-slate-800">
                        {r}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-rose-400 italic">Tidak ada wilayah tugas (Akses Admin)</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                k.role === 'admin' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              }`}>
                {k.role === 'admin' ? 'ADMIN' : 'FIELD STAFF'}
              </span>
              <div className="flex gap-2 mt-auto pt-2">
                <button
                  onClick={() => handleEditClick(k)}
                  className="text-slate-400 hover:text-emerald-400 transition-colors p-1"
                  title="Edit Petugas"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteKaryawan(k.id)}
                  className="text-slate-400 hover:text-rose-400 transition-colors p-1"
                  title="Hapus Petugas"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
