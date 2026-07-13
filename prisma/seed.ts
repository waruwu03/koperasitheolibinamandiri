import { importExcelData } from './import-excel';

async function main() {
  console.log('Menjalankan seeder: Membersihkan database dan mengimpor file Excel...');
  await importExcelData();
}

main().catch(console.error);
