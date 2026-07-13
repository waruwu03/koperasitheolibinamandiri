export interface Karyawan {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'karyawan';
  routes: string[];
}

export interface Transaction {
  id: string;
  customerId: string;
  customerName: string;
  karyawanId: string;
  karyawanName: string;
  tanggal: string;
  jumlah: number;
  tipe: 'storting' | 'dropan' | 'adm' | 'tabungan' | 'kasbon';
  metode: 'Tunai' | 'Transfer';
  buktiTransfer?: string;
  notes?: string;
  photoEvidenceUrl?: string;
  gpsLatitude?: number;
  gpsLongitude?: number;
  status: 'Pending' | 'Approved';
}

export interface Nasabah {
  id: string;
  nama: string;
  alamat: string;
  tipe: 'M' | 'T';
  besarPinjaman: number;
  jumlahAngsuran: number;
  tanggalMulai: string;
  saldoAwal: number;
  sisaSaldo: number;
  status: 'Lancar' | 'Macet' | 'Lunas';
  tabungan: number;
  photoUrl?: string;
  occupation?: string;
  income?: number;
  photoKtpUrl?: string;
  photoHouseUrl?: string;
}

export interface DailyReport {
  tanggal: string;
  jumlahNasabahM: number;
  jumlahNasabahT: number;
  totalDropan: number;
  totalAdm: number;
  totalTabungan: number;
  totalStorting: number;
  totalKasbon: number;
  penerimaanTunai: number;
  penerimaanTransfer: number;
  saldoKasLama: number;
  saldoKasBaru: number;
  selisih: number;
  status: 'Open' | 'Closed';
}
