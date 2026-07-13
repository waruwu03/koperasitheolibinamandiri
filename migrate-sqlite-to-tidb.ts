import Database from 'better-sqlite3';
import { PrismaClient } from '@prisma/client';

const db = new Database('./prisma/dev.db');
const prisma = new PrismaClient();

async function migrate() {
  console.log('Starting migration...');

  console.log('1. Wiping current TiDB...');
  await prisma.storting.deleteMany({});
  await prisma.dropan.deleteMany({});
  await prisma.savingTransaction.deleteMany({});
  await prisma.cashTransaction.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.loanInstallment.deleteMany({});
  await prisma.loan.deleteMany({});
  await prisma.saving.deleteMany({});
  await prisma.customerDocument.deleteMany({});
  await prisma.customer.deleteMany({});
  await prisma.employeeSubmission.deleteMany({});
  await prisma.employee.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.activityLog.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.dailyReport.deleteMany({});
  await prisma.paymentMethod.deleteMany({});
  
  console.log('2. create default payment method');
  const payMethod = await prisma.paymentMethod.create({
    data: { id: 'pm-tunai', name: 'TUNAI' }
  });

  console.log('Fetching from SQLite...');
  const users = db.prepare('SELECT * FROM users').all() as any[];
  const employees = db.prepare('SELECT * FROM employees').all() as any[];
  const customers = db.prepare('SELECT * FROM customers').all() as any[];
  const loans = db.prepare('SELECT * FROM loans').all() as any[];
  const transactions = db.prepare('SELECT * FROM transactions').all() as any[];
  const savings = db.prepare('SELECT * FROM savings').all() as any[];
  const daily_reports = db.prepare('SELECT * FROM daily_reports').all() as any[];

  console.log('3. Insert Users & Employees');
  await prisma.user.createMany({
    data: users.map(u => ({
      id: u.id,
      username: u.username,
      password: u.passwordHash,
      role: u.role,
      createdAt: new Date(u.createdAt)
    }))
  });

  await prisma.employee.createMany({
    data: employees.map(e => ({
      id: e.id,
      userId: e.id,
      name: e.name,
      phone: e.phone,
      routes: e.routes,
      isOnline: e.isOnline === 1,
      createdAt: new Date(e.createdAt)
    }))
  });

  console.log('4. Insert Customers & Savings');
  await prisma.customer.createMany({
    data: customers.map(c => ({
      id: c.id,
      nik: c.nik,
      name: c.name,
      gender: c.gender,
      address: c.address,
      createdAt: new Date(c.createdAt)
    }))
  });

  await prisma.saving.createMany({
    data: savings.map(s => ({
      id: s.id,
      customerId: s.customerId,
      balance: s.balance,
      createdAt: new Date(s.createdAt)
    }))
  });

  console.log('5. Insert Loans & Installments');
  await prisma.loan.createMany({
    data: loans.map(l => ({
      id: l.id,
      customerId: l.customerId,
      amount: l.amountBorrowed,
      interestRate: 0.1,
      tenor: l.installmentPerPeriod > 0 ? Math.ceil(l.totalToPay / l.installmentPerPeriod) : 0,
      status: l.status,
      createdAt: new Date(l.createdAt)
    }))
  });

  const installmentsData: any[] = [];
  for (const l of loans) {
    const tenor = l.installmentPerPeriod > 0 ? Math.ceil(l.totalToPay / l.installmentPerPeriod) : 0;
    const paidInstallments = l.installmentPerPeriod > 0 ? Math.floor((l.totalToPay - l.remainingBalance) / l.installmentPerPeriod) : 0;
    
    for (let i = 0; i < tenor; i++) {
      installmentsData.push({
        loanId: l.id,
        amountDue: l.installmentPerPeriod,
        dueDate: new Date(new Date(l.startDate).getTime() + (i + 1) * 24 * 60 * 60 * 1000),
        status: i < paidInstallments ? 'PAID' : 'UNPAID',
      });
    }
  }
  
  if (installmentsData.length > 0) {
    await prisma.loanInstallment.createMany({ data: installmentsData });
  }
  
  console.log('6. Insert Transactions');
  // Need to insert payments first, then dropans/stortings
  const paymentsData: any[] = [];
  const dropansData: any[] = [];
  const stortingsData: any[] = [];
  const savingTxData: any[] = [];
  const cashTxData: any[] = [];
  
  const usedLoansForDropans = new Set();
  
  // We need actual installment IDs for stortings, let's fetch them first
  const allPaidInstallments = await prisma.loanInstallment.findMany({
    where: { status: 'PAID' }
  });
  
  const installmentMapByLoan = new Map<string, any[]>();
  for (const inst of allPaidInstallments) {
    if (!installmentMapByLoan.has(inst.loanId)) installmentMapByLoan.set(inst.loanId, []);
    installmentMapByLoan.get(inst.loanId)!.push(inst);
  }

  for (const tx of transactions) {
    const txDate = new Date(tx.createdDate);
    const employeeId = tx.employeeId || employees[0]?.id;
    if (!employeeId) continue;
    
    paymentsData.push({
      id: tx.id, // reuse tx.id for payment id to link easily
      paymentMethodId: payMethod.id,
      amount: tx.amount,
      status: tx.status === 'APPROVED' ? 'COMPLETED' : 'PENDING',
      createdAt: txDate
    });

    if (tx.transactionType === 'DROPAN') {
      if (!usedLoansForDropans.has(tx.loanId)) {
        dropansData.push({
          id: tx.id,
          loanId: tx.loanId,
          employeeId: employeeId,
          paymentId: tx.id,
          adminFee: 0,
          savingCut: 0,
          createdAt: txDate
        });
        usedLoansForDropans.add(tx.loanId);
      }
    } else if (tx.transactionType === 'STORTING') {
      const insts = installmentMapByLoan.get(tx.loanId);
      const inst = insts && insts.length > 0 ? insts.shift() : null; // consume one paid installment
      
      stortingsData.push({
        id: tx.id,
        installmentId: inst?.id || null,
        employeeId: employeeId,
        paymentId: tx.id,
        createdAt: txDate
      });
    } else if (tx.transactionType === 'TABUNGAN') {
      const sId = savings.find(s => s.customerId === tx.customerId)?.id;
      if (sId) {
        savingTxData.push({
          savingId: sId,
          amount: tx.amount,
          type: 'DEPOSIT',
          createdAt: txDate
        });
      }
    } else if (tx.transactionType === 'KASBON') {
      cashTxData.push({
        employeeId: employeeId,
        amount: tx.amount,
        type: 'KASBON_OUT',
        createdAt: txDate
      });
    }
  }

  if (paymentsData.length > 0) await prisma.payment.createMany({ data: paymentsData });
  if (dropansData.length > 0) await prisma.dropan.createMany({ data: dropansData });
  if (stortingsData.length > 0) await prisma.storting.createMany({ data: stortingsData });
  if (savingTxData.length > 0) await prisma.savingTransaction.createMany({ data: savingTxData });
  if (cashTxData.length > 0) await prisma.cashTransaction.createMany({ data: cashTxData });

  console.log('7. Insert Daily Reports');
  await prisma.dailyReport.createMany({
    data: daily_reports.map(r => ({
      id: r.id,
      reportDate: new Date(r.reportDate),
      totalCashIn: r.totalStorting + r.totalAdmin + r.totalSavings,
      totalCashOut: r.totalDropan + r.totalKasbon,
      status: r.status,
      createdAt: new Date(r.createdAt)
    }))
  });

  console.log('Migration completed successfully!');
}

migrate().catch(e => {
  console.error(e);
  process.exit(1);
}).finally(() => {
  prisma.$disconnect();
});
