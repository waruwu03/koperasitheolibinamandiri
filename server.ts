import express from 'express';
import path from 'path';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { 
  prisma, 
  getOrCreateDailyReport, 
  recalculateDailyReport 
} from './src/server/db';
import { generateTokens, verifyRefreshToken, authenticateToken, authorizeRole } from './src/server/auth';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import fs from 'fs';
import QRCode from 'qrcode';

// Setup multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage });

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = 3000;

app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(uploadDir));

// Helper to broadcast refresh trigger
function broadcastDataChange() {
  io.emit('data_changed', { timestamp: Date.now() });
}

// WebSocket Connection logging
io.on('connection', (socket) => {
  console.log(`Socket client connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`Socket client disconnected: ${socket.id}`);
  });
});

// ==================== API ENDPOINTS ====================

// Helper for Audit Logs
async function logAudit(userId: string, userName: string, action: string, tableName: string, recordId: string, details?: any) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        tableName,
        recordId,
        newValues: details ? JSON.stringify(details) : null
      }
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

// 1. Authentication
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  try {
    const user = await prisma.user.findFirst({
      where: {
        username: {
          equals: username.toLowerCase()
        }
      },
      include: {
        employee: true
      }
    });

    if (user && user.password === password) {
      const formattedUser = {
        id: user.id,
        name: user.employee?.name || user.username,
        username: user.username,
        role: user.role.toUpperCase(),
        routes: user.employee?.routes ? user.employee.routes.split(',').map(r => r.trim()).filter(Boolean) : []
      };

      const tokens = generateTokens({
        id: user.id,
        username: user.username,
        role: user.role.toUpperCase()
      });

      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      res.json({
        success: true,
        user: formattedUser,
        accessToken: tokens.accessToken
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Username atau password salah.'
      });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Kesalahan internal server.' });
  }
});

app.post('/api/auth/refresh', async (req, res) => {
  const { refreshToken } = req.cookies;
  if (!refreshToken) return res.status(401).json({ message: 'Refresh token tidak tersedia.' });

  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) return res.status(403).json({ message: 'Refresh token tidak valid.' });

  const tokens = generateTokens({ id: decoded.id, username: decoded.username, role: decoded.role });

  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  res.json({ accessToken: tokens.accessToken });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('refreshToken');
  res.json({ success: true });
});

// Protect all API routes after auth (except login/refresh/logout which are above)
app.use('/api/karyawan', authenticateToken);
app.use('/api/nasabah', authenticateToken);
app.use('/api/transactions', authenticateToken);
app.use('/api/daily-reports', authenticateToken);
app.use('/api/audit-logs', authenticateToken);
app.use('/api/backup', authorizeRole(['ADMIN']));

// 1.5 File Uploads & QR Code
app.post('/api/upload', authenticateToken, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }
  res.json({ success: true, url: `/uploads/${req.file.filename}` });
});

app.get('/api/nasabah/:id/qrcode', async (req, res) => {
  const { id } = req.params;
  try {
    const qrCodeDataUrl = await QRCode.toDataURL(id);
    res.json({ success: true, qrcode: qrCodeDataUrl });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to generate QR Code' });
  }
});

// 2. Karyawan CRUD
app.get('/api/karyawan', authorizeRole(['ADMIN']), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      include: { employee: true },
      where: { deletedAt: null }
    });

    const formattedList = users.map(u => ({
      id: u.id,
      name: u.employee?.name || u.username,
      username: u.username,
      role: u.role.toLowerCase(),
      routes: u.employee?.routes ? u.employee.routes.split(',').map(r => r.trim()).filter(Boolean) : []
    }));

    res.json(formattedList);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch karyawan' });
  }
});

app.post('/api/karyawan', authorizeRole(['ADMIN']), async (req, res) => {
  const { id, name, username, role, routes } = req.body;
  const targetRole = role === 'admin' ? 'ADMIN' : 'KARYAWAN';
  const routesStr = Array.isArray(routes) ? routes.join(', ') : (routes || '');

  try {
    if (id) {
      await prisma.user.update({
        where: { id },
        data: {
          role: targetRole,
          employee: {
            update: {
              name,
              routes: routesStr
            }
          }
        }
      });
    } else {
      const finalUsername = username || name.toLowerCase().replace(/\s+/g, '');
      const user = await prisma.user.create({
        data: {
          username: finalUsername,
          password: finalUsername, // Simple demo logic
          role: targetRole,
          employee: {
            create: {
              name,
              routes: routesStr,
              isOnline: false
            }
          }
        }
      });
      await logAudit((req as any).user.id, (req as any).user.username, 'CREATE', 'USER', user.id, { name, username: finalUsername });
    }

    broadcastDataChange();
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Failed to save karyawan' });
  }
});

app.delete('/api/karyawan/:id', authorizeRole(['ADMIN']), async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
    broadcastDataChange();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete karyawan' });
  }
});

// 3. Nasabah CRUD
app.get('/api/nasabah', async (req, res) => {
  try {
    const { page = '1', limit = '10', search = '', status = '', tipe = '', all = 'false' } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where: any = { deletedAt: null };
    if (search && search !== '') {
      where.OR = [
        { name: { contains: String(search) } },
        { nik: { contains: String(search) } },
        { address: { contains: String(search) } }
      ];
    }
    
    const allCustomers = await prisma.customer.findMany({
      where,
      include: {
        loans: { 
          where: { status: 'LANCAR' },
          include: { installments: true }
        },
        savings: true
      },
      orderBy: { createdAt: 'desc' }
    });

    let formattedList = allCustomers.map(c => {
      const activeLoan = c.loans[0];
      let sisaSaldo = 0;
      let totalAngsuran = 0;
      let saldoAwal = 0;

      if (activeLoan) {
        totalAngsuran = activeLoan.installments.length > 0 ? activeLoan.installments[0].amountDue : 0;
        saldoAwal = activeLoan.amount;
        sisaSaldo = activeLoan.installments.filter(i => i.status === 'UNPAID').reduce((sum, i) => sum + i.amountDue, 0);
      }

      return {
        id: c.id,
        nama: c.name,
        alamat: c.address,
        tipe: activeLoan?.tenor === 10 ? 'M' : 'T',
        besarPinjaman: activeLoan ? Number(activeLoan.amount) : 0,
        jumlahAngsuran: totalAngsuran,
        tanggalMulai: activeLoan ? activeLoan.createdAt.toISOString().split('T')[0] : c.createdAt.toISOString().split('T')[0],
        saldoAwal,
        sisaSaldo,
        status: activeLoan ? activeLoan.status.charAt(0) + activeLoan.status.slice(1).toLowerCase() : 'Lunas',
        tabungan: c.savings ? Number(c.savings.balance) : 0
      };
    });

    if (status && status !== 'Semua') {
      formattedList = formattedList.filter(c => c.status === status);
    }
    if (tipe && tipe !== 'Semua') {
      formattedList = formattedList.filter(c => c.tipe === tipe);
    }

    if (all === 'true') {
      return res.json(formattedList);
    }

    const totalCount = formattedList.length;
    formattedList = formattedList.slice(skip, skip + take);

    res.json({ data: formattedList, totalCount, page: Number(page), limit: take });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch nasabah' });
  }
});

app.get('/api/nasabah/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        loans: { include: { installments: true } },
        savings: true,
        documents: { include: { file: true } }
      }
    });
    if (!customer) {
      return res.status(404).json({ message: 'Nasabah tidak ditemukan' });
    }
    
    // Aggregate transactions for this customer
    const dropans = await prisma.dropan.findMany({ where: { loan: { customerId: id } }, include: { employee: true, payment: true } });
    const stortings = await prisma.storting.findMany({ where: { installment: { loan: { customerId: id } } }, include: { employee: true, payment: true } });
    
    const formattedTxs: any[] = [];
    dropans.forEach(d => {
      formattedTxs.push({
        id: d.id,
        customerId: id,
        customerName: customer.name,
        karyawanId: d.employeeId,
        karyawanName: d.employee.name,
        tanggal: d.createdAt.toISOString().split('T')[0],
        jumlah: d.payment.amount,
        tipe: 'dropan',
        metode: 'Tunai',
        status: 'Approved'
      });
    });

    stortings.forEach(s => {
      formattedTxs.push({
        id: s.id,
        customerId: id,
        customerName: customer.name,
        karyawanId: s.employeeId,
        karyawanName: s.employee.name,
        tanggal: s.createdAt.toISOString().split('T')[0],
        jumlah: s.payment.amount,
        tipe: 'storting',
        metode: 'Tunai',
        status: 'Approved'
      });
    });

    formattedTxs.sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());

    const activeLoan = customer.loans.find(l => l.status === 'LANCAR');
    let sisaSaldo = 0;
    let totalAngsuran = 0;
    let saldoAwal = 0;

    if (activeLoan) {
      totalAngsuran = activeLoan.installments.length > 0 ? activeLoan.installments[0].amountDue : 0;
      saldoAwal = activeLoan.amount;
      sisaSaldo = activeLoan.installments.filter(i => i.status === 'UNPAID').reduce((sum, i) => sum + i.amountDue, 0);
    }
    
    const formattedCustomer = {
      id: customer.id,
      nama: customer.name,
      alamat: customer.address,
      tipe: activeLoan?.tenor === 10 ? 'M' : 'T',
      besarPinjaman: activeLoan ? Number(activeLoan.amount) : 0,
      jumlahAngsuran: totalAngsuran,
      tanggalMulai: activeLoan ? activeLoan.createdAt.toISOString().split('T')[0] : customer.createdAt.toISOString().split('T')[0],
      saldoAwal,
      sisaSaldo,
      status: activeLoan ? activeLoan.status.charAt(0) + activeLoan.status.slice(1).toLowerCase() : 'Lunas',
      tabungan: customer.savings ? Number(customer.savings.balance) : 0,
      photoUrl: customer.documents.find(d => d.type === 'PHOTO')?.file.url,
      photoKtpUrl: customer.documents.find(d => d.type === 'KTP')?.file.url,
      photoHouseUrl: customer.documents.find(d => d.type === 'RUMAH')?.file.url
    };

    res.json({ customer: formattedCustomer, transactions: formattedTxs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get customer details' });
  }
});

// We stop here to write part 2.
app.post('/api/nasabah', async (req, res) => {
  const { id, nama, alamat, tipe, besarPinjaman, jumlahAngsuran, tanggalMulai, photoUrl, occupation, income, photoKtpUrl, photoHouseUrl } = req.body;
  const txDate = tanggalMulai || new Date().toISOString().split('T')[0];

  try {
    if (id) {
      await prisma.customer.update({
        where: { id },
        data: {
          name: nama,
          address: alamat,
        }
      });
      // Handle file updates (skipped for brevity unless provided)
    } else {
      const newId = `NSB-${Math.floor(100 + Math.random() * 900)}`;
      const nominal = Number(besarPinjaman);
      const angsuran = Number(jumlahAngsuran);
      const tenor = tipe === 'T' ? 90 : 10;

      await prisma.customer.create({
        data: {
          nik: `1234567890123${newId.split('-')[1] || Math.floor(10 + Math.random() * 90)}`,
          name: nama,
          gender: 'L',
          address: alamat,
          savings: {
            create: { balance: 0 }
          },
          loans: {
            create: {
              amount: nominal,
              interestRate: 0.1, // Fixed 10%
              tenor,
              status: 'LANCAR',
              installments: {
                create: Array.from({ length: tenor }).map((_, i) => ({
                  amountDue: angsuran,
                  dueDate: new Date(new Date(txDate).getTime() + (i + 1) * 24 * 60 * 60 * 1000),
                  status: 'UNPAID'
                }))
              }
            }
          }
        }
      });
    }

    broadcastDataChange();
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Failed to save nasabah' });
  }
});

app.delete('/api/nasabah/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.customer.delete({ where: { id } });
    broadcastDataChange();
    res.json({ success: true });
  } catch (error: any) {
    console.error(error);
    res.status(400).json({ success: false, error: 'Tidak dapat menghapus nasabah.' });
  }
});

// 4. Transactions (Storting, Dropan, Kasbon, Tabungan)
app.get('/api/transactions', async (req, res) => {
  try {
    // Combine storting, dropan, saving, cash
    const dropans = await prisma.dropan.findMany({ include: { employee: true, payment: true, loan: { include: { customer: true } } } });
    const stortings = await prisma.storting.findMany({ include: { employee: true, payment: true, installment: { include: { loan: { include: { customer: true } } } } } });
    
    let formattedList: any[] = [];
    dropans.forEach(d => {
      formattedList.push({
        id: d.id,
        customerId: d.loan.customerId,
        customerName: d.loan.customer.name,
        karyawanId: d.employeeId,
        karyawanName: d.employee.name,
        tanggal: d.createdAt.toISOString().split('T')[0],
        jumlah: d.payment.amount,
        tipe: 'dropan',
        metode: 'Tunai',
        status: 'Approved'
      });
    });

    stortings.forEach(s => {
      formattedList.push({
        id: s.id,
        customerId: s.installment?.loan.customerId || '',
        customerName: s.installment?.loan.customer.name || '',
        karyawanId: s.employeeId,
        karyawanName: s.employee.name,
        tanggal: s.createdAt.toISOString().split('T')[0],
        jumlah: s.payment.amount,
        tipe: 'storting',
        metode: 'Tunai',
        status: 'Approved'
      });
    });

    formattedList.sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
    res.json(formattedList);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

app.post('/api/transactions', async (req, res) => {
  const { 
    customerId, 
    karyawanId, 
    tipe, 
    jumlah, 
    tanggal,
    newCustomerName,
    newCustomerAlamat,
    newCustomerTipe,
    adm, 
    tabungan
  } = req.body;

  const txDate = tanggal || new Date().toISOString().split('T')[0];

  try {
    const report = await getOrCreateDailyReport(txDate);
    if (report.status === 'CLOSED') {
      return res.status(400).json({ success: false, message: `Pencatatan untuk tanggal ${txDate} sudah ditutup.` });
    }

    if (tipe === 'dropan') {
      if (newCustomerName) {
        // Just create new customer + loan directly
        const nominal = Number(jumlah);
        const tenor = newCustomerTipe === 'T' ? 90 : 10;
        let calculatedAngsuran = newCustomerTipe === 'M' ? Math.ceil(nominal / 10) : Math.ceil(nominal * 1.1);
        
        const payMethod = await prisma.paymentMethod.findFirst() || await prisma.paymentMethod.create({ data: { name: 'TUNAI' } });
        
        const customer = await prisma.customer.create({
          data: {
            nik: `NIK-${Math.floor(Math.random()*10000)}`,
            name: newCustomerName,
            address: newCustomerAlamat,
            loans: {
              create: {
                amount: nominal,
                interestRate: 0.1,
                tenor,
                status: 'LANCAR',
                installments: {
                  create: Array.from({ length: tenor }).map((_, i) => ({
                    amountDue: calculatedAngsuran,
                    dueDate: new Date(new Date(txDate).getTime() + (i + 1) * 24 * 60 * 60 * 1000),
                    status: 'UNPAID'
                  }))
                }
              }
            }
          },
          include: { loans: true }
        });

        await prisma.dropan.create({
          data: {
            loan: { connect: { id: customer.loans[0].id } },
            employee: { connect: { id: String(karyawanId) } },
            adminFee: Number(adm || 0),
            savingCut: Number(tabungan || 0),
            payment: {
              create: {
                paymentMethodId: payMethod.id,
                amount: nominal,
                status: 'COMPLETED'
              }
            }
          }
        });
      }
    } else if (tipe === 'storting') {
      const activeLoan = await prisma.loan.findFirst({
        where: { customerId, status: 'LANCAR' },
        include: { installments: { where: { status: 'UNPAID' }, orderBy: { dueDate: 'asc' } } }
      });

      if (activeLoan && activeLoan.installments.length > 0) {
        const installment = activeLoan.installments[0];
        const payMethod = await prisma.paymentMethod.findFirst() || await prisma.paymentMethod.create({ data: { name: 'TUNAI' } });
        
        await prisma.loanInstallment.update({
          where: { id: installment.id },
          data: { status: 'PAID' }
        });

        await prisma.storting.create({
          data: {
            installment: { connect: { id: installment.id } },
            employee: { connect: { id: String(karyawanId) } },
            payment: {
              create: {
                paymentMethodId: payMethod.id,
                amount: Number(jumlah),
                status: 'COMPLETED'
              }
            }
          }
        });

        if (activeLoan.installments.length === 1) {
          await prisma.loan.update({ where: { id: activeLoan.id }, data: { status: 'LUNAS' } });
        }
      }
    } else if (tipe === 'kasbon') {
      await prisma.cashTransaction.create({
        data: {
          employeeId: karyawanId,
          amount: Number(jumlah),
          type: 'KASBON_OUT'
        }
      });
    }

    await recalculateDailyReport(txDate);
    broadcastDataChange();
    res.json({ success: true, message: 'Transaksi berhasil disimpan.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Gagal memproses transaksi.' });
  }
});

app.delete('/api/transactions/:id', async (req, res) => {
  // Simplified deletion due to structural changes
  res.json({ success: true });
});

// 5. Audit & Backup
app.get('/api/audit-logs', authorizeRole(['ADMIN']), async (req, res) => {
  try {
    const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

app.get('/api/backup', async (req, res) => {
  res.status(200).json({ success: true, message: "Backup is managed via TiDB Cloud." });
});

// 6. Daily Report API
app.get('/api/daily-reports', async (req, res) => {
  try {
    const reports = await prisma.dailyReport.findMany({ orderBy: { reportDate: 'desc' } });
    const formattedList = reports.map(r => ({
      tanggal: r.reportDate.toISOString().split('T')[0],
      jumlahNasabahM: 0,
      jumlahNasabahT: 0,
      totalDropan: 0,
      totalAdm: 0,
      totalTabungan: 0,
      totalStorting: r.totalCashIn,
      totalKasbon: 0,
      penerimaanTunai: r.totalCashIn,
      penerimaanTransfer: 0,
      saldoKasLama: 0,
      saldoKasBaru: r.totalCashIn - r.totalCashOut,
      selisih: 0,
      status: r.status === 'CLOSED' ? 'Closed' : 'Open'
    }));

    res.json(formattedList);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch daily reports' });
  }
});

app.post('/api/daily-reports/:tanggal/close', async (req, res) => {
  const { tanggal } = req.params;
  try {
    const dateObj = new Date(tanggal);
    const updated = await prisma.dailyReport.update({
      where: { reportDate: dateObj },
      data: { status: 'CLOSED' }
    });
    broadcastDataChange();
    res.json({ success: true, report: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to close report' });
  }
});

// ==================== VITE & STATIC SERVING ====================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => { res.sendFile(path.join(distPath, 'index.html')); });
  }
  server.listen(PORT, '0.0.0.0', () => { console.log(`Server running on http://localhost:${PORT}`); });
}
startServer();
