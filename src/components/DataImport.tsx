import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { Upload, Download, CheckCircle, AlertTriangle } from 'lucide-react';

const TEMPLATES: Record<string, string> = {
  products: 'name,sku,category,unit,purchasePrice,sellingPrice,stock,minStock\nSample Item,SKU001,General,Pcs,1.000,1.500,100,5',
  customers: 'name,mobile,email,address,openingBalance\nSample Customer,+965 90000000,customer@example.com,Kuwait City,0',
  suppliers: 'name,mobile,email,address,openingBalance\nSample Supplier,+965 90000001,supplier@example.com,Kuwait City,0',
};

export const DataImport: React.FC = () => {
  const [kind, setKind] = useState<'products'|'customers'|'suppliers'>('products');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATES[kind]], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${kind}-template.csv`;
    a.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setStatus('Reading file...');
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      const headers = lines[0].split(',').map(h => h.trim());
      let count = 0;
      for (const line of lines.slice(1)) {
        const values = line.split(',').map(v => v.trim());
        const row: any = {};
        headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
        if (!row.name) continue;
        if (kind === 'products') {
          await addDoc(collection(db, 'products'), {
            code: `PRD-${Date.now()}-${count}`, name: row.name, sku: row.sku || '',
            category: row.category || 'General', unit: row.unit || 'Pcs',
            purchasePrice: Number(row.purchasePrice) || 0, sellingPrice: Number(row.sellingPrice) || 0,
            openingStock: Number(row.stock) || 0, stock: Number(row.stock) || 0,
            minStock: Number(row.minStock) || 5, createdAt: new Date().toISOString(),
          });
        } else {
          await addDoc(collection(db, kind), {
            code: `${kind === 'customers' ? 'CUS' : 'SUP'}-${Date.now()}-${count}`,
            name: row.name, mobile: row.mobile || '', email: row.email || '',
            address: row.address || '', openingBalance: Number(row.openingBalance) || 0,
            outstanding: Number(row.openingBalance) || 0, createdAt: new Date().toISOString(),
          });
        }
        count++;
      }
      setStatus(`✅ ${count} ${kind} imported successfully.`);
    } catch (err: any) {
      setStatus(`⚠️ Import failed: ${err.message || err}`);
    } finally { setBusy(false); e.target.value = ''; }
  };

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <h2 className="text-xl font-bold text-white">Company Data Import</h2>
      <p className="text-sm text-slate-400">Upload your company data from Excel / CSV. Download the template, fill your data in Excel, save as CSV, then upload here.</p>
      <div className="flex gap-2 flex-wrap">
        {(['products','customers','suppliers'] as const).map(k => (
          <button key={k} onClick={() => setKind(k)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize cursor-pointer ${kind===k ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-300'}`}>{k}</button>
        ))}
      </div>
      <div className="flex gap-3 flex-wrap">
        <button onClick={downloadTemplate} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 cursor-pointer">
          <Download size={16}/> Download Template
        </button>
        <label className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 cursor-pointer">
          <Upload size={16}/> {busy ? 'Uploading...' : 'Upload CSV File'}
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleFile} disabled={busy}/>
        </label>
      </div>
      {status && <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 flex items-center gap-2">
        {status.startsWith('✅') ? <CheckCircle size={16} className="text-emerald-400"/> : <AlertTriangle size={16} className="text-amber-400"/>}{status}
      </div>}
    </div>
  );
};
