import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Database, ShieldAlert, Download, Activity, FileJson } from 'lucide-react';

interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export default function SystemSettings() {
  const { fetchWithAuth, user } = useAppContext();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const res = await fetchWithAuth('/api/audit-logs');
        if (res.ok) {
          const data = await res.json();
          setLogs(data);
        }
      } catch (err) {
        console.error('Failed to fetch audit logs', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [user]);

  const handleBackup = async () => {
    try {
      const res = await fetchWithAuth('/api/backup');
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-db-${new Date().toISOString().split('T')[0]}.sqlite`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } else {
        alert('Gagal mendownload backup database.');
      }
    } catch (err) {
      alert('Koneksi terputus.');
    }
  };

  if (user?.role !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <ShieldAlert className="w-12 h-12 mb-4 opacity-50" />
        <p>Akses ditolak. Halaman ini hanya untuk Administrator.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h3 className="text-white font-bold text-sm flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            Backup Database
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Unduh salinan database SQLite terkini untuk keamanan dan pencadangan.
          </p>
        </div>
        <button
          onClick={handleBackup}
          className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors"
        >
          <Download className="w-4 h-4" />
          Download .sqlite
        </button>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-slate-900/50">
          <h3 className="text-white font-bold text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            Audit & Activity Logs
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[10px] bg-slate-900/50">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Aksi</th>
                <th className="py-3 px-4">Entitas</th>
                <th className="py-3 px-4">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading && (
                <tr><td colSpan={5} className="text-center py-4 text-slate-400">Memuat log...</td></tr>
              )}
              {!loading && logs.length === 0 && (
                <tr><td colSpan={5} className="text-center py-4 text-slate-400">Tidak ada log aktivitas.</td></tr>
              )}
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-slate-900/30">
                  <td className="py-2 px-4 whitespace-nowrap text-slate-300">
                    {new Date(log.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td className="py-2 px-4 font-medium text-emerald-400">{log.userName}</td>
                  <td className="py-2 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.action === 'CREATE' ? 'bg-emerald-500/10 text-emerald-400' :
                      log.action === 'UPDATE' ? 'bg-blue-500/10 text-blue-400' :
                      'bg-rose-500/10 text-rose-400'
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="py-2 px-4 text-slate-300">
                    {log.entityType} <span className="text-slate-500 text-[10px]">({log.entityId})</span>
                  </td>
                  <td className="py-2 px-4">
                    {log.details ? (
                      <div className="group relative cursor-pointer flex items-center gap-1 text-slate-400 hover:text-white">
                        <FileJson className="w-3 h-3" />
                        <span className="truncate max-w-[150px] inline-block">{log.details}</span>
                        <div className="hidden group-hover:block absolute bottom-full mb-1 right-0 p-2 bg-slate-800 border border-slate-700 rounded text-xs text-white z-10 w-max max-w-xs whitespace-pre-wrap">
                          {log.details}
                        </div>
                      </div>
                    ) : '-'}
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
