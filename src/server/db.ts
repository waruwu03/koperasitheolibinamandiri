import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

// Recalculate today's daily report based on approved transactions
export async function getOrCreateDailyReport(tanggal: string): Promise<any> {
  const dateObj = new Date(tanggal);
  let report = await prisma.dailyReport.findUnique({
    where: { reportDate: dateObj }
  });

  if (!report) {
    // Get last closed report's final balance to set as oldCashBalance
    const lastClosedReport = await prisma.dailyReport.findFirst({
      where: { status: 'CLOSED' },
      orderBy: { reportDate: 'desc' }
    });

    const oldCashBalance = lastClosedReport ? lastClosedReport.totalCashIn - lastClosedReport.totalCashOut : 10000000;

    report = await prisma.dailyReport.create({
      data: {
        reportDate: dateObj,
        totalCashIn: 0,
        totalCashOut: 0,
        status: 'OPEN'
      }
    });
  }

  return report;
}

export async function recalculateDailyReport(tanggal: string): Promise<void> {
  const dateObj = new Date(tanggal);
  const nextDay = new Date(dateObj);
  nextDay.setDate(dateObj.getDate() + 1);

  const report = await getOrCreateDailyReport(tanggal);
  if (report.status === 'CLOSED') return;

  const dateFilter = {
    gte: dateObj,
    lt: nextDay
  };

  // Fetch all transactions for this date
  const stortings = await prisma.storting.findMany({
    where: { createdAt: dateFilter },
    include: { payment: true }
  });

  const dropans = await prisma.dropan.findMany({
    where: { createdAt: dateFilter },
    include: { payment: true, loan: true }
  });

  const savingTxs = await prisma.savingTransaction.findMany({
    where: { createdAt: dateFilter }
  });

  const cashTxs = await prisma.cashTransaction.findMany({
    where: { createdAt: dateFilter }
  });

  // Calculate Cash IN
  const totalStorting = stortings.reduce((sum, s) => sum + s.payment.amount, 0);
  const totalDropanAdminFee = dropans.reduce((sum, d) => sum + d.adminFee, 0);
  const totalDropanSavingCut = dropans.reduce((sum, d) => sum + d.savingCut, 0);
  const totalSavingDeposit = savingTxs.filter(t => t.type === 'DEPOSIT').reduce((sum, t) => sum + t.amount, 0);
  const totalCashInKasbon = cashTxs.filter(t => t.type === 'KASBON_IN').reduce((sum, t) => sum + t.amount, 0);

  const totalCashIn = totalStorting + totalDropanAdminFee + totalDropanSavingCut + totalSavingDeposit + totalCashInKasbon;

  // Calculate Cash OUT
  const totalDropan = dropans.reduce((sum, d) => sum + d.loan.amount, 0); // or d.payment.amount based on how Dropan is structured
  const totalSavingWithdrawal = savingTxs.filter(t => t.type === 'WITHDRAWAL').reduce((sum, t) => sum + t.amount, 0);
  const totalCashOutKasbon = cashTxs.filter(t => t.type === 'KASBON_OUT').reduce((sum, t) => sum + t.amount, 0);

  const totalCashOut = totalDropan + totalSavingWithdrawal + totalCashOutKasbon;

  await prisma.dailyReport.update({
    where: { reportDate: dateObj },
    data: {
      totalCashIn,
      totalCashOut
    }
  });

  // Update setting cache of cooperative cash balance
  const currentCash = 10000000 + totalCashIn - totalCashOut; // simplified for example
  await prisma.setting.upsert({
    where: { key: 'kas_koperasi' },
    update: { value: String(currentCash) },
    create: { key: 'kas_koperasi', value: String(currentCash) }
  });
}
