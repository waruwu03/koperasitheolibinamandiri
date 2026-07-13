const xlsx = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, 'Dataset', 'Edisyah-Juli-2026.xlsx');
try {
  const workbook = xlsx.readFile(filePath);
  console.log('Sheet Names:', workbook.SheetNames);
  
  for (const sheetName of workbook.SheetNames) {
    console.log(`\n--- First 5 rows of sheet: ${sheetName} ---`);
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    console.log(data.slice(0, 5));
  }
} catch (e) {
  console.error('Error reading excel:', e.message);
}
