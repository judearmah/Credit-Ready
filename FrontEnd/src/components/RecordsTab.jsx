import { useMemo, useRef, useState } from 'react';
import { Pencil, Trash2, Paperclip, X, FileText, Image } from 'lucide-react';
import { formatCurrencyExact } from '../api';

const CATEGORIES = [
  'Wholesale Sales',
  'Retail & Online',
  'Cash Sales',
  'Operating Revenue',
  'Inventory & COGS',
  'Payroll',
  'Rent & Utilities',
  'Debt Service',
  'Taxes & Compliance',
  'Operating Expense',
];

export default function RecordsTab({
  dashboard,
  onAddRecord,
  onUpdateRecord,
  onDeleteRecord,
  busy,
}) {
  const { records, profile } = dashboard;
  const currency = profile.currency || 'GHS';
  const fileInputRef = useRef(null);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [attachedFile, setAttachedFile] = useState(null);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'revenue',
    category: 'Wholesale Sales',
    description: '',
    amount: '',
    source: 'Manual Entry',
    verified: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (!q) return true;
      return (
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.source || '').toLowerCase().includes(q) ||
        r.date.includes(q)
      );
    });
  }, [records, search, typeFilter]);

  const totals = useMemo(() => {
    let rev = 0;
    let exp = 0;
    for (const r of filtered) {
      if (r.type === 'revenue') rev += Number(r.amount) || 0;
      else exp += Number(r.amount) || 0;
    }
    return { rev, exp, net: rev - exp };
  }, [filtered]);

  function startEdit(rec) {
    setEditingId(rec.id);
    setForm({
      date: rec.date,
      type: rec.type,
      category: rec.category,
      description: rec.description,
      amount: String(rec.amount),
      source: rec.source || 'Manual Entry',
      verified: Boolean(rec.verified),
    });
    setAttachedFile(rec.attachment || null);
    setShowAdd(true);
  }

  function resetForm() {
    setEditingId(null);
    setAttachedFile(null);
    setForm({
      date: new Date().toISOString().slice(0, 10),
      type: 'revenue',
      category: 'Wholesale Sales',
      description: '',
      amount: '',
      source: 'Manual Entry',
      verified: true,
    });
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Read file as data URL for images, or text for documents
    const reader = new FileReader();
    reader.onload = () => {
      setAttachedFile({
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        content: reader.result,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function removeAttachment() {
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  const needsAttachment = ['Bank Statement', 'Invoice', 'Tax Return'].includes(form.source);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.description.trim() || !form.amount) return;
    const payload = {
      ...form,
      amount: Number(form.amount),
      attachment: attachedFile,
    };
    if (editingId) {
      await onUpdateRecord(editingId, payload);
    } else {
      await onAddRecord(payload);
    }
    resetForm();
    setShowAdd(false);
  }

  return (
    <div className="tab-stack">
      <div className="card">
        <div className="card-header-row wrap-gap">
          <div>
            <h2 className="card-title">Financial Records Ledger</h2>
            <p className="muted-text">
              Maintain inflows and outflows to demonstrate repayment capacity to lenders.
            </p>
          </div>
          <div className="btn-row">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                if (showAdd) {
                  setShowAdd(false);
                  resetForm();
                } else {
                  resetForm();
                  setShowAdd(true);
                }
              }}
            >
              {showAdd ? 'Cancel' : '+ Add Financial Record'}
            </button>
          </div>
        </div>

        {showAdd && (
          <form className="inline-form" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>
                Date
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </label>
              <label>
                Type
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      type: e.target.value,
                      category:
                        e.target.value === 'revenue'
                          ? 'Wholesale Sales'
                          : 'Operating Expense',
                    })
                  }
                >
                  <option value="revenue">Revenue (Inflow)</option>
                  <option value="expense">Expense (Outflow)</option>
                </select>
              </label>
              <label>
                Category
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Amount ({currency})
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="2500.00"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </label>
              <label className="span-2">
                Description
                <input
                  type="text"
                  placeholder="e.g. Q4 wholesale invoice payment"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </label>
              <label>
                Source
                <select
                  value={form.source}
                  onChange={(e) => {
                    setForm({ ...form, source: e.target.value });
                    if (!['Bank Statement', 'Invoice', 'Tax Return'].includes(e.target.value)) {
                      setAttachedFile(null);
                    }
                  }}
                >
                  <option value="Manual Entry">Manual Entry</option>
                  <option value="Bank Statement">Bank Statement</option>
                  <option value="Invoice">Invoice</option>
                  <option value="Tax Return">Tax Return</option>
                </select>
              </label>

              {needsAttachment && (
                <label className="span-2">
                  Attach Supporting Document {form.source === 'Invoice' ? '(Invoice)' : form.source === 'Bank Statement' ? '(Bank Statement)' : '(Tax Return)'}
                  <div className="file-upload-area">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.pdf,.doc,.docx,.csv,.txt,.json"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    {attachedFile ? (
                      <div className="attached-file">
                        {attachedFile.fileType?.startsWith('image/') ? (
                          <Image size={18} />
                        ) : (
                          <FileText size={18} />
                        )}
                        <span className="attached-file-name">{attachedFile.fileName}</span>
                        <span className="muted-text">
                          ({Math.max(1, Math.round((attachedFile.fileSize || 0) / 1024))} KB)
                        </span>
                        <button
                          type="button"
                          className="btn-icon-danger"
                          onClick={removeAttachment}
                          title="Remove attachment"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm file-upload-btn"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Paperclip size={14} />
                        {form.source === 'Bank Statement' ? 'Attach Bank Statement' : form.source === 'Invoice' ? 'Attach Invoice' : 'Attach Tax Return'}
                      </button>
                    )}
                    <span className="muted-text" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                      Photo or document (PDF, image, DOC, CSV, TXT, JSON)
                    </span>
                  </div>
                </label>
              )}
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? 'Saving...' : editingId ? 'Update Record' : 'Save Record'}
              </button>
            </div>
          </form>
        )}

        <div className="filter-bar">
          <input
            type="search"
            className="search-input"
            placeholder="Search description, category, source, or YYYY-MM..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="pill-group">
            {['all', 'revenue', 'expense'].map((t) => (
              <button
                key={t}
                className={`pill ${typeFilter === t ? 'pill-active' : ''}`}
                onClick={() => setTypeFilter(t)}
              >
                {t === 'all' ? 'All' : t === 'revenue' ? 'Revenue' : 'Expenses'}
              </button>
            ))}
          </div>
        </div>

        <div className="summary-strip">
          <span>
            Showing <strong>{filtered.length}</strong> records
          </span>
          <span>
            Inflows: <strong className="text-emerald">{formatCurrencyExact(totals.rev, currency)}</strong>
          </span>
          <span>
            Outflows: <strong className="text-rose">{formatCurrencyExact(totals.exp, currency)}</strong>
          </span>
          <span>
            Net:{' '}
            <strong className={totals.net >= 0 ? 'text-emerald' : 'text-rose'}>
              {formatCurrencyExact(totals.net, currency)}
            </strong>
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Source</th>
                <th className="num-col">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-cell">
                    No matching financial records found.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr key={rec.id}>
                    <td className="mono">{rec.date}</td>
                    <td>
                      {rec.description}
                      {rec.attachment && (
                        <span className="attachment-indicator" title={`Attached: ${rec.attachment.fileName}`}>
                          <Paperclip size={12} />
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="tag">{rec.category}</span>
                    </td>
                    <td className="muted-text">{rec.source}</td>
                    <td
                      className={`num-col mono ${
                        rec.type === 'revenue' ? 'text-emerald' : 'text-slate'
                      }`}
                    >
                      {rec.type === 'revenue' ? '+' : '-'}
                      {formatCurrencyExact(rec.amount, currency)}
                    </td>
                    <td className="action-col">
                      <div className="row-actions">
                        <button
                          className="btn-link"
                          title="Edit record"
                          onClick={() => startEdit(rec)}
                          disabled={busy}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          className="btn-icon-danger"
                          title="Delete record"
                          onClick={() => onDeleteRecord(rec.id)}
                          disabled={busy}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
