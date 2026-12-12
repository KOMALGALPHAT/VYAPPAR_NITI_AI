import { PRODUCT_CATEGORIES } from '../types';

export interface ParsedCsvProductRow {
  rowNumber: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  stock: number;
  lowStockThreshold: number;
  minMarginPct: number;
  competitorPrice: number;
  competitorSource: string;
  supplierName: string;
  description: string;
}

export interface CsvParseResult {
  validRows: ParsedCsvProductRow[];
  errors: string[];
}

export const SAMPLE_CSV_CONTENT = `sku,name,category,unit,purchasePrice,sellingPrice,mrp,stock,lowStockThreshold,minMarginPct,competitorPrice,competitorSource,supplierName,description
VN-201,Organic Poha Thick,Atta & Rice,500 g,42,58,65,30,8,15,62,Demo Market Benchmark (Local Mart),Kisan Wholesale,Fresh indori thick poha daily breakfast ke liye
VN-202,Moong Dal Chilka,Dal & Pulses,1 kg,112,135,150,22,6,14,142,Demo Market Benchmark (Online Grocery),Agarwal Agro Traders,Unpolished green split moong dal
VN-203,Haldi Powder Pure,Spices & Masalas,200 g,48,64,75,40,10,18,68,Demo Market Benchmark (Local Mart),Bharat Spice Mill,High-curcumin pure turmeric powder`;

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseProductsCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      validRows: [],
      errors: ['CSV file mein header ke alawa kam se kam 1 product row honi chahiye.'],
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const requiredCols = ['sku', 'name', 'category', 'unit', 'purchaseprice', 'sellingprice', 'stock'];
  const missing = requiredCols.filter((c) => !headers.includes(c));
  if (missing.length > 0) {
    return {
      validRows: [],
      errors: [`Missing CSV columns: ${missing.join(', ')}. Sample CSV download karke format dekhein.`],
    };
  }

  const colIdx = (col: string) => headers.indexOf(col);
  const validRows: ParsedCsvProductRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length && i <= 51; i++) {
    const cols = splitCsvLine(lines[i]);
    const rowNum = i + 1;

    const getStr = (col: string, fallback = '') => {
      const idx = colIdx(col);
      return idx >= 0 && cols[idx] !== undefined ? cols[idx].trim() : fallback;
    };

    const sku = getStr('sku').slice(0, 40);
    const name = getStr('name').slice(0, 120);
    const rawCategory = getStr('category', 'Daily Essentials').slice(0, 60);
    const category = PRODUCT_CATEGORIES.includes(rawCategory as (typeof PRODUCT_CATEGORIES)[number])
      ? rawCategory
      : rawCategory.length >= 2
      ? rawCategory
      : 'Daily Essentials';
    const unit = getStr('unit', '1 pc').slice(0, 40);
    const purchasePrice = Number(getStr('purchaseprice'));
    const sellingPrice = Number(getStr('sellingprice'));
    const rawMrp = Number(getStr('mrp'));
    const mrp = Number.isFinite(rawMrp) && rawMrp >= sellingPrice ? rawMrp : Math.ceil(sellingPrice * 1.1);
    const stock = Number(getStr('stock'));
    const rawLowStock = Number(getStr('lowstockthreshold'));
    const lowStockThreshold = Number.isFinite(rawLowStock) && rawLowStock >= 0 ? rawLowStock : 5;
    const rawMinMargin = Number(getStr('minmarginpct'));
    const minMarginPct = Number.isFinite(rawMinMargin) && rawMinMargin >= 1 && rawMinMargin <= 80 ? rawMinMargin : 15;
    const rawComp = Number(getStr('competitorprice'));
    const competitorPrice = Number.isFinite(rawComp) && rawComp >= 0 ? rawComp : 0;
    const competitorSource = getStr('competitorsource', 'Demo Market Benchmark').slice(0, 100);
    const supplierName = getStr('suppliername', 'Local Wholesale Mandi').slice(0, 100);
    const description = getStr('description', `${name} (${unit}) — fresh daily quality.`).slice(0, 500);

    const rowErrors: string[] = [];
    if (sku.length < 1) rowErrors.push('SKU khali hai');
    if (name.length < 2) rowErrors.push('Product name kam se kam 2 letters ka hona chahiye');
    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) rowErrors.push('Purchase Price valid positive number hona chahiye');
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) rowErrors.push('Selling Price valid positive number hona chahiye');
    if (!Number.isFinite(stock) || stock < 0) rowErrors.push('Stock 0 ya usse zyada hona chahiye');

    if (rowErrors.length > 0) {
      errors.push(`Row ${rowNum}: ${rowErrors.join('; ')}`);
    } else {
      validRows.push({
        rowNumber: rowNum,
        sku,
        name,
        category,
        unit,
        purchasePrice,
        sellingPrice,
        mrp,
        stock,
        lowStockThreshold,
        minMarginPct,
        competitorPrice,
        competitorSource,
        supplierName,
        description,
      });
    }
  }

  return { validRows, errors };
}
