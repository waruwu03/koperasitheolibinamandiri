import React, { useState, useEffect } from 'react';
import {
  Search,
  UserPlus,
  MapPin,
  Edit2,
  Trash2,
  Upload,
  QrCode
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { formatRupiah } from '../utils/formatters';
import { Nasabah } from '../types';

export default function NasabahList() {
  const { nasabah, loading, loadData, fetchWithAuth } = useAppContext();

  // Search & Filter & Pagination (Server-side)
  const [nasabahSearch, setNasabahSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [nasabahFilterStatus, setNasabahFilterStatus] = useState<'Semua' | 'Lancar' | 'Macet' | 'Lunas'>('Semua');
  const [nasabahFilterTipe, setNasabahFilterTipe] = useState<'Semua' | 'M' | 'T'>('Semua');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [serverNasabah, setServerNasabah] = useState<Nasabah[]>([]);
  const [isFetching, setIsFetching] = useState(false);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(nasabahSearch);
      setPage(1); // Reset page on search change
    }, 500);
    return () => clearTimeout(handler);
  }, [nasabahSearch]);

  const fetchNasabah = async () => {
    setIsFetching(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search: debouncedSearch,
        status: nasabahFilterStatus,
        tipe: nasabahFilterTipe,
        all: 'false'
      });
      const res = await fetchWithAuth(`/api/nasabah?${qs.toString()}`);
      const data = await res.json();
      if (data.data) {
        setServerNasabah(data.data);
        setTotalPages(Math.ceil(data.totalCount / limit) || 1);
      }
    } catch (e) {
      console.error('Failed fetching nasabah paginated', e);
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchNasabah();
  }, [page, debouncedSearch, nasabahFilterStatus, nasabahFilterTipe]);

  // Add/Edit Customer Modal
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [editingNasabahId, setEditingNasabahId] = useState<string | null>(null);
  const [newCustName, setNewCustName] = useState('');
  const [newCustAlamat, setNewCustAlamat] = useState('');
  const [newCustTipe, setNewCustTipe] = useState<'M' | 'T'>('M');
  const [newCustPinjaman, setNewCustPinjaman] = useState('');
  const [newCustAngsuran, setNewCustAngsuran] = useState('');
  const [photoKtp, setPhotoKtp] = useState<File | null>(null);
  const [photoHouse, setPhotoHouse] = useState<File | null>(null);
  const [qrCodes, setQrCodes] = useState<Record<string, string>>({});

  useEffect(() => {
    serverNasabah.forEach(async (n) => {
      if (n.id && !qrCodes[n.id]) {
        try {
          const res = await fetchWithAuth(`/api/nasabah/${n.id}/qrcode`);
          const data = await res.json();
          if (data.success) {
            setQrCodes(prev => ({ ...prev, [n.id]: data.qrcode }));
          }
        } catch (e) {
          console.error('Failed fetching QR Code for', n.id);
        }
      }
    });
  }, [serverNasabah]);

  const handleEditClick = (cust: Nasabah) => {
    setEditingNasabahId(cust.id);
    setNewCustName(cust.nama);
    setNewCustAlamat(cust.alamat);
    setNewCustTipe(cust.tipe);
    setNewCustPinjaman(String(cust.besarPinjaman));
    setNewCustAngsuran(String(cust.jumlahAngsuran));
    setShowAddCustomerModal(true);
  };

  const handleDeleteNasabah = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus nasabah ini?')) return;
    try {
      const response = await fetchWithAuth(`/api/nasabah/${id}`, { method: 'DELETE' });
      if (response.ok) {
        loadData(); // Update global dashboard state
        fetchNasabah(); // Update local table state
      } else {
        const resData = await response.json();
        alert(resData.error || 'Gagal menghapus nasabah.');
      }
    } catch (err) {
      alert('Koneksi terputus.');
    }
  };



  const handleAddCustomerWeb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newCustAlamat || !newCustPinjaman || !newCustAngsuran) return;

    const uploadFile = async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetchWithAuth('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      return data.url;
    };

    try {
      let ktpUrl = '';
      let houseUrl = '';
      if (photoKtp) ktpUrl = await uploadFile(photoKtp);
      if (photoHouse) houseUrl = await uploadFile(photoHouse);

      const response = await fetchWithAuth('/api/nasabah', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingNasabahId || undefined,
          nama: newCustName,
          alamat: newCustAlamat,
          tipe: newCustTipe,
          besarPinjaman: Number(newCustPinjaman),
          jumlahAngsuran: Number(newCustAngsuran),
          tanggalMulai: new Date().toISOString().split('T')[0],
          photoKtpUrl: ktpUrl,
          photoHouseUrl: houseUrl
        })
      });

      if (response.ok) {
        setNewCustName('');
        setNewCustAlamat('');
        setNewCustPinjaman('');
        setNewCustAngsuran('');
        setPhotoKtp(null);
        setPhotoHouse(null);
        setEditingNasabahId(null);
        setShowAddCustomerModal(false);
        loadData(); // Update global
        fetchNasabah(); // Update local table
      } else {
        alert('Gagal menyimpan nasabah.');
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-950 p-4 rounded-xl border border-slate-800">
        <div className="flex flex-1 items-center gap-2 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Cari ID, nama, alamat nasabah..."
              value={nasabahSearch}
              onChange={(e) => setNasabahSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400">Tipe:</span>
            <select
              value={nasabahFilterTipe}
              onChange={(e) => setNasabahFilterTipe(e.target.value as any)}
              className="bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-300 focus:outline-none"
            >
              <option value="Semua">Semua Tipe</option>
              <option value="M">M (Mingguan)</option>
              <option value="T">T (Tempo)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400">Status:</span>
            <select
              value={nasabahFilterStatus}
              onChange={(e) => setNasabahFilterStatus(e.target.value as any)}
              className="bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-300 focus:outline-none"
            >
              <option value="Semua">Semua Status</option>
              <option value="Lancar">Lancar</option>
              <option value="Macet">Macet</option>
              <option value="Lunas">Lunas</option>
            </select>
          </div>

          <button
            onClick={() => {
              setEditingNasabahId(null);
              setNewCustName('');
              setNewCustAlamat('');
              setNewCustPinjaman('');
              setNewCustAngsuran('');
              setShowAddCustomerModal(true);
            }}
            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Registrasi Nasabah
          </button>
        </div>
      </div>

      {showAddCustomerModal && (
        <form onSubmit={handleAddCustomerWeb} className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
            <h3 className="text-sm font-bold text-white">
              {editingNasabahId ? 'Edit Data Nasabah' : 'Form Registrasi Nasabah Baru'}
            </h3>
            <button type="button" onClick={() => setShowAddCustomerModal(false)} className="text-slate-400 hover:text-white">✕</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Nama Lengkap</label>
              <input
                type="text"
                required
                value={newCustName}
                onChange={(e) => setNewCustName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Foto KTP</label>
              <input type="file" onChange={(e) => setPhotoKtp(e.target.files?.[0] || null)} className="w-full text-xs text-slate-400" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Foto Rumah</label>
              <input type="file" onChange={(e) => setPhotoHouse(e.target.files?.[0] || null)} className="w-full text-xs text-slate-400" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Wilayah Alamat</label>
              <select value={newCustAlamat} onChange={(e) => setNewCustAlamat(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white">
                <option value="">Pilih Alamat</option>
                <option value="Gg. Kelapa">Gg. Kelapa</option>
                <option value="Jl. Merdeka">Jl. Merdeka</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Besar Pinjaman</label>
              <input type="number" required value={newCustPinjaman} onChange={(e) => setNewCustPinjaman(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block font-semibold">Angsuran</label>
              <input type="number" required value={newCustAngsuran} onChange={(e) => setNewCustAngsuran(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowAddCustomerModal(false)} className="bg-slate-900 px-4 py-1.5 rounded text-xs">Batal</button>
            <button type="submit" className="bg-emerald-500 text-slate-950 font-bold px-4 py-1.5 rounded text-xs">Simpan</button>
          </div>
        </form>
      )}

      <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[10px] bg-slate-900/50">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Nama</th>
                <th className="py-3 px-4">Alamat</th>
                <th className="py-3 px-4 text-center">QR</th>
                <th className="py-3 px-4 text-right">Saldo</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 relative">
              {isFetching && (
                <tr className="absolute inset-0 bg-slate-950/50 flex items-center justify-center z-10">
                  <td className="text-emerald-400 text-sm">Memuat data...</td>
                </tr>
              )}
              {serverNasabah.map((cust) => (
                <tr key={cust.id} className="hover:bg-slate-900/30">
                  <td className="py-3 px-4 font-mono">{cust.id}</td>
                  <td className="py-3 px-4 font-bold text-white">{cust.nama}</td>
                  <td className="py-3 px-4">
                    <span className="flex items-center gap-1 text-slate-300">
                      <MapPin className="w-3 h-3 text-emerald-400" />
                      {cust.alamat}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {qrCodes[cust.id] ? (
                      <img src={qrCodes[cust.id]} alt="QR" className="w-8 h-8 rounded-sm inline-block" />
                    ) : (
                      <QrCode className="w-4 h-4 text-slate-600 inline-block" />
                    )}
                  </td>
                  <td className={`py-3 px-4 text-right font-bold ${cust.sisaSaldo === 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatRupiah(cust.sisaSaldo)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => handleEditClick(cust)}
                        className="text-slate-400 hover:text-emerald-400 transition-colors"
                        title="Edit Data"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteNasabah(cust.id)}
                        className="text-slate-400 hover:text-rose-400 transition-colors"
                        title="Hapus Data"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-400">
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex gap-2">
            <button 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 bg-slate-900 text-slate-300 rounded hover:bg-slate-800 disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <button 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 bg-slate-900 text-slate-300 rounded hover:bg-slate-800 disabled:opacity-50"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
