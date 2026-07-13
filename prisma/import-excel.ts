import { PrismaClient } from '@prisma/client';
import xlsx from 'xlsx';
import path from 'path';

const prisma = new PrismaClient();

// Helper to convert Excel serial date to YYYY-MM-DD
function excelDateToJSDate(serial: number) {
  if (!serial || isNaN(serial)) return new Date().toISOString().split('T')[0];
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;                                        
  const date_info = new Date(utc_value * 1000);
  return date_info.toISOString().split('T')[0];
}

export async function importExcelData() {
  console.log('--- Memulai Proses Import Excel ---');
  const filePath = path.join(process.cwd(), 'Dataset', 'Edisyah-Juli-2026.xlsx');
  
  let workbook;
  try {
    workbook = xlsx.readFile(filePath);
  } catch (e) {
    console.error('Gagal membaca file Excel:', filePath);
    return;
  }

  console.log('Menghapus data mock lama...');
  await prisma.auditLog.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.employeeSubmission.deleteMany();
  await prisma.savingTransaction.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.saving.deleteMany();
  await prisma.customerDocument.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.user.deleteMany();
  await prisma.dailyReport.deleteMany();

  console.log('Membuat akun Admin & Petugas Lapangan...');
  const userAdmin = await prisma.user.create({
    data: { username: 'admin', passwordHash: 'admin', role: 'ADMIN' }
  });
  const userPetugas = await prisma.user.create({
    data: { username: 'budi', passwordHash: 'budi', role: 'KARYAWAN' }
  });

  const petugas = await prisma.employee.create({
    data: {
      id: userPetugas.id,
      name: 'Petugas Lapangan',
      phone: '081234567890',
      routes: 'Palsigunung, Duku',
      isOnline: false
    }
  });

  // --- 1. Import Sheet 'Ansuran' (Nasabah) ---
  console.log('Mengimpor sheet Ansuran (Customer)...');
  const ansuranSheet = workbook.Sheets['Ansuran'];
  if (ansuranSheet) {
    const data = xlsx.utils.sheet_to_json<any[]>(ansuranSheet, { header: 1 });
    
    for (let i = 2; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0 || !row[0]) continue;
      if (typeof row[0] === 'string' && row[0].includes('Total')) continue; 

      const no = row[0]; 
      const nama = row[1] || `Nasabah-${no}`; 
      const alamat = row[2] || '-'; 
      const pinjamanAwal = Number(row[3]) || 0; 
      const tipe = row[4] === 'T' ? 'T' : 'M'; 
      const tglExcel = row[5]; 
      const sisaSaldo = Number(row[6]) || 0; 

      const contractNumber = `NSB-${String(no).padStart(3, '0')}`;
      const nik = `NIK-${String(no).padStart(6, '0')}`;
      const tanggalMulai = excelDateToJSDate(tglExcel);
      const isLunas = sisaSaldo <= 0;

      try {
        const customer = await prisma.customer.create({
          data: {
            contractNumber,
            nik,
            name: nama,
            gender: 'P', 
            address: alamat,
            status: isLunas ? 'LUNAS' : 'LANCAR'
          }
        });

        if (pinjamanAwal > 0) {
          const loan = await prisma.loan.create({
            data: {
              loanNumber: `LOAN-${contractNumber}`,
              customerId: customer.id,
              employeeId: petugas.id,
              routeName: alamat.substring(0, 20),
              amountBorrowed: pinjamanAwal,
              installmentPerPeriod: pinjamanAwal / 10,
              totalToPay: pinjamanAwal,
              remainingBalance: sisaSaldo,
              status: isLunas ? 'LUNAS' : 'LANCAR',
              startDate: new Date(tanggalMulai),
              dueDate: new Date(new Date(tanggalMulai).setDate(new Date(tanggalMulai).getDate() + 70))
            }
          });

          await prisma.transaction.create({
            data: {
              loanId: loan.id,
              customerId: customer.id,
              employeeId: petugas.id,
              customerName: customer.name,
              employeeName: petugas.name,
              transactionType: 'DROPAN',
              amount: pinjamanAwal,
              paymentMethod: 'TUNAI',
              status: 'APPROVED',
              createdDate: tanggalMulai
            }
          });
          
          const totalStortingMasuk = pinjamanAwal - sisaSaldo;
          if (totalStortingMasuk > 0) {
            await prisma.transaction.create({
              data: {
                loanId: loan.id,
                customerId: customer.id,
                employeeId: petugas.id,
                customerName: customer.name,
                employeeName: petugas.name,
                transactionType: 'STORTING',
                amount: totalStortingMasuk,
                paymentMethod: 'TUNAI',
                status: 'APPROVED',
                createdDate: new Date().toISOString().split('T')[0]
              }
            });
          }
        }

      } catch (err) {
        console.error(`Gagal insert nasabah baris ${i}: ${nama}`);
      }
    }
  }

  // --- 2. Import Sheet 'Storting' (Rekap Harian) ---
  console.log('Mengimpor sheet Storting (Rekap Harian)...');
  const stortingSheet = workbook.Sheets['Storting'];
  if (stortingSheet) {
    const data = xlsx.utils.sheet_to_json<any[]>(stortingSheet, { header: 1 });

    for (let i = 2; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0 || !row[1]) continue;
      
      const tglExcel = row[1];
      if (typeof tglExcel !== 'number') continue;
      
      const tanggal = excelDateToJSDate(tglExcel);
      
      const mCount = Number(row[2]) || 0;
      const kCount = Number(row[3]) || 0;
      const dropan = Number(row[4]) || 0;
      const adm = Number(row[5]) || 0;
      const tabungan = Number(row[6]) || 0;
      const storting = Number(row[7]) || 0;
      const kasbon = Number(row[8]) || 0;
      const tunai = Number(row[9]) || 0;
      const tf = Number(row[10]) || 0;
      
      try {
        await prisma.dailyReport.create({
          data: {
            reportDate: tanggal,
            mCustomerCount: mCount,
            tCustomerCount: kCount,
            totalDropan: dropan,
            totalAdmin: adm,
            totalSavings: tabungan,
            totalStorting: storting,
            totalKasbon: kasbon,
            receivedCash: tunai,
            receivedTransfer: tf,
            oldCashBalance: 0, 
            newCashBalance: (storting + tunai + adm) - (dropan + kasbon),
            status: 'CLOSED'
          }
        });
      } catch (e) {
      }
    }
  }

  console.log('--- Import Excel Berhasil Selesai ---');
}
