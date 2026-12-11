function inferCategory(description, type) {
  const d = (description || '').toLowerCase();
  if (type === 'revenue') {
    if (d.includes('wholesale') || d.includes('b2b') || d.includes('corporate')) {
      return 'Wholesale Sales';
    }
    if (d.includes('retail') || d.includes('online') || d.includes('pos')) {
      return 'Retail & Online';
    }
    return 'Operating Revenue';
  }
  if (d.includes('payroll') || d.includes('salary') || d.includes('wages')) return 'Payroll';
  if (d.includes('rent') || d.includes('lease') || d.includes('utility') || d.includes('power') || d.includes('electric')) {
    return 'Rent & Utilities';
  }
  if (d.includes('loan') || d.includes('interest') || d.includes('debt') || d.includes('installment')) {
    return 'Debt Service';
  }
  if (d.includes('tax') || d.includes('vat')) return 'Taxes & Compliance';
  if (d.includes('bean') || d.includes('inventory') || d.includes('stock') || d.includes('cogs') || d.includes('packaging') || d.includes('supply')) {
    return 'Inventory & COGS';
  }
  return 'Operating Expense';
}

function normalizeDate(rawDate) {
  if (!rawDate) return new Date().toISOString().slice(0, 10);
  const trimmed = String(rawDate).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function parseAmount(raw) {
  if (raw === undefined || raw === null) return 0;
  const cleaned = String(raw).replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return Number.isNaN(num) ? 0 : num;
}

function splitCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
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

function extractFromCsv(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const descIdx = headers.findIndex(
    (h) => h.includes('desc') || h.includes('memo') || h.includes('narration') || h.includes('item')
  );
  const typeIdx = headers.findIndex((h) => h.includes('type'));
  const catIdx = headers.findIndex((h) => h.includes('cat'));
  const amountIdx = headers.findIndex((h) => h.includes('amount') || h.includes('total') || h.includes('value'));
  const creditIdx = headers.findIndex((h) => h.includes('credit') || h.includes('inflow') || h.includes('deposit'));
  const debitIdx = headers.findIndex((h) => h.includes('debit') || h.includes('outflow') || h.includes('withdrawal'));

  const items = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 2) continue;

    const rawDate = dateIdx >= 0 ? cols[dateIdx] : '';
    const description = (descIdx >= 0 ? cols[descIdx] : cols[1]) || `Imported line ${i}`;

    let amount = 0;
    let type = 'expense';

    if (creditIdx >= 0 || debitIdx >= 0) {
      const creditVal = creditIdx >= 0 ? Math.abs(parseAmount(cols[creditIdx])) : 0;
      const debitVal = debitIdx >= 0 ? Math.abs(parseAmount(cols[debitIdx])) : 0;
      if (creditVal > 0) {
        amount = creditVal;
        type = 'revenue';
      } else if (debitVal > 0) {
        amount = debitVal;
        type = 'expense';
      }
    } else if (amountIdx >= 0) {
      const rawAmt = parseAmount(cols[amountIdx]);
      amount = Math.abs(rawAmt);
      if (typeIdx >= 0) {
        const t = (cols[typeIdx] || '').toLowerCase();
        type = t.includes('rev') || t.includes('cred') || t.includes('inc') ? 'revenue' : 'expense';
      } else {
        type = rawAmt >= 0 ? 'revenue' : 'expense';
      }
    }

    if (amount <= 0) continue;

    const category =
      catIdx >= 0 && cols[catIdx] ? cols[catIdx] : inferCategory(description, type);

    items.push({
      id: `ext-${Date.now()}-${i}`,
      date: normalizeDate(rawDate),
      type,
      category,
      description,
      amount: Math.round(amount * 100) / 100,
    });
  }
  return items;
}

function extractFromText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const items = [];
  const linePattern =
    /(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})?\s*([A-Za-z0-9\s,&'().\-/#]+?)\s+([+\-]?\$?\s*\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s*$/;

  lines.forEach((line, idx) => {
    const lower = line.toLowerCase();
    if (lower.startsWith('total') || lower.startsWith('balance') || lower.startsWith('subtotal')) {
      return;
    }
    const match = line.match(linePattern);
    if (!match) return;
    const rawDate = match[1] || '';
    const desc = (match[2] || '').trim();
    const rawAmtStr = (match[3] || '').replace(/\s+/g, '');
    const parsedAmt = parseAmount(rawAmtStr);
    if (!desc || Math.abs(parsedAmt) <= 0) return;

    const isCredit =
      rawAmtStr.startsWith('+') ||
      lower.includes('payment received') ||
      lower.includes('deposit') ||
      lower.includes('invoice #') ||
      lower.includes('sales') ||
      lower.includes('revenue');
    const type = parsedAmt < 0 ? 'expense' : isCredit ? 'revenue' : 'expense';

    items.push({
      id: `ext-${Date.now()}-${idx}`,
      date: normalizeDate(rawDate),
      type,
      category: inferCategory(desc, type),
      description: desc,
      amount: Math.round(Math.abs(parsedAmt) * 100) / 100,
    });
  });

  return items;
}

function extractDocument({ fileName, fileType, docCategory, content }) {
  const safeName = fileName || 'uploaded_document.txt';
  const ext = safeName.split('.').pop().toLowerCase();
  const rawText = typeof content === 'string' ? content : '';

  let items = [];
  let confidence = 0.88;
  let extractionMethod = 'Structured Text Parser';

  if (ext === 'csv' || (fileType || '').includes('csv')) {
    items = extractFromCsv(rawText);
    confidence = items.length > 0 ? 0.96 : 0.72;
    extractionMethod = 'CSV Ledger Parser';
  } else if (ext === 'json' || (fileType || '').includes('json')) {
    try {
      const parsed = JSON.parse(rawText);
      const arr = Array.isArray(parsed) ? parsed : parsed.transactions || parsed.records || [];
      items = arr
        .map((r, i) => ({
          id: `ext-${Date.now()}-${i}`,
          date: normalizeDate(r.date),
          type: (r.type || '').toLowerCase().includes('rev') ? 'revenue' : 'expense',
          category: r.category || inferCategory(r.description || '', r.type),
          description: r.description || `Record ${i + 1}`,
          amount: Math.abs(parseAmount(r.amount)),
        }))
        .filter((x) => x.amount > 0);
      confidence = items.length > 0 ? 0.98 : 0.7;
      extractionMethod = 'JSON Schema Extractor';
    } catch {
      items = extractFromText(rawText);
    }
  } else {
    items = extractFromText(rawText);
    confidence = items.length > 0 ? 0.89 : 0.68;
    extractionMethod = ext === 'pdf' ? 'PDF Text Stream Extractor' : 'Document Line-Item Extractor';
  }

  let totalCredits = 0;
  let totalDebits = 0;
  const dates = [];
  for (const item of items) {
    if (item.type === 'revenue') totalCredits += item.amount;
    else totalDebits += item.amount;
    if (item.date) dates.push(item.date);
  }
  dates.sort();

  const period =
    dates.length >= 2
      ? `${dates[0]} to ${dates[dates.length - 1]}`
      : dates.length === 1
      ? dates[0]
      : 'Current Reporting Period';

  // Detect issuer from first few lines if present
  const firstLines = rawText.split(/\r?\n/).slice(0, 4).join(' ');
  let issuer = docCategory || 'Uploaded Financial Document';
  if (/bank|zenith|chase|fidelity|commercial/i.test(firstLines)) {
    const bankMatch = firstLines.match(/([A-Z][A-Za-z\s]+Bank)/);
    issuer = bankMatch ? bankMatch[1].trim() : 'Commercial Bank Statement';
  } else if (/tax|revenue authority|irs/i.test(firstLines)) {
    issuer = 'Tax & Revenue Authority';
  } else if (/invoice/i.test(firstLines) || /invoice/i.test(safeName)) {
    issuer = 'Customer / Supplier Invoice';
  }

  return {
    confidence,
    extractionMethod,
    issuer,
    period,
    summary: {
      totalCredits: Math.round(totalCredits * 100) / 100,
      totalDebits: Math.round(totalDebits * 100) / 100,
      transactionCount: items.length,
    },
    items,
  };
}

module.exports = {
  extractDocument,
};
