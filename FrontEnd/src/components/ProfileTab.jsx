import { useState } from 'react';
import { formatCurrency, formatCurrencyExact } from '../api';

export default function ProfileTab({ dashboard, onUpdateProfile, busy }) {
  const { profile, financialHealth, creditReadiness, documents } = dashboard;
  const s = financialHealth.summary;
  const currency = profile.currency || 'GHS';

  const [form, setForm] = useState(profile);
  const [editing, setEditing] = useState(false);

  function toggleEditor() {
    if (!editing) {
      setForm(profile);
    }
    setEditing((v) => !v);
  }

  async function handleSave(e) {
    e.preventDefault();
    await onUpdateProfile({
      ...form,
      // Registration number is managed on the Business Verification page only.
      registrationNumber: profile.registrationNumber,
      yearsInOperation: Number(form.yearsInOperation) || 0,
      employees: Number(form.employees) || 0,
      targetLoanAmount: Number(form.targetLoanAmount) || 0,
      startingCashBalance: Number(form.startingCashBalance) || 0,
    });
    setEditing(false);
  }

  function printPdf() {
    window.print();
  }

  return (
    <div className="tab-stack">
      {/* Action Bar (hidden when printing) */}
      <div className="card no-print">
        <div className="card-header-row wrap-gap">
          <div>
            <h2 className="card-title">Downloadable Lender Financial Profile</h2>
            <p className="muted-text">
              Share a standardized, lender-ready financial profile backed by your records and verified documents.
            </p>
          </div>
          <div className="btn-row">
            <button
              className="btn btn-secondary btn-sm"
              onClick={toggleEditor}
            >
              {editing ? 'Close Editor' : 'Edit Business Details'}
            </button>
            <button className="btn btn-primary btn-sm" onClick={printPdf}>
              Print / Save as PDF
            </button>
          </div>
        </div>

        {editing && (
          <form className="inline-form" onSubmit={handleSave}>
            <div className="form-grid">
              <label className="span-2">
                Business Name
                <input
                  type="text"
                  value={form.businessName || ''}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  required
                />
              </label>
              <label>
                Industry
                <input
                  type="text"
                  value={form.industry || ''}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                />
              </label>
              <label>
                Registration No.
                <input
                  type="text"
                  value={
                    profile.registrationNumber === 'PENDING'
                      ? ''
                      : profile.registrationNumber || ''
                  }
                  disabled
                  readOnly
                  title="Set on the Business Verification page"
                />
                <span className="muted-text">Set during Business Verification</span>
              </label>
              <label>
                Years in Operation
                <input
                  type="number"
                  step="0.5"
                  value={form.yearsInOperation ?? 0}
                  onChange={(e) =>
                    setForm({ ...form, yearsInOperation: e.target.value })
                  }
                />
              </label>
              <label>
                Employees
                <input
                  type="number"
                  value={form.employees ?? 0}
                  onChange={(e) => setForm({ ...form, employees: e.target.value })}
                />
              </label>
              <label>
                Target Loan Amount ({currency})
                <input
                  type="number"
                  value={form.targetLoanAmount ?? 0}
                  onChange={(e) =>
                    setForm({ ...form, targetLoanAmount: e.target.value })
                  }
                />
              </label>
              <label>
                Starting Cash Balance ({currency})
                <input
                  type="number"
                  value={form.startingCashBalance ?? 0}
                  onChange={(e) =>
                    setForm({ ...form, startingCashBalance: e.target.value })
                  }
                />
              </label>
              <label className="span-2">
                Loan Purpose
                <input
                  type="text"
                  value={form.loanPurpose || ''}
                  onChange={(e) => setForm({ ...form, loanPurpose: e.target.value })}
                />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? 'Saving...' : 'Save Business Profile'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Printable Lender-Ready Report */}
      <div className="card report-sheet">
        <div className="report-header">
          <div>
            <div className="report-brand">CREDITREADY VERIFIED FINANCIAL PROFILE</div>
            <h1 className="report-title">{profile.businessName}</h1>
            <p className="report-meta">
              {profile.industry} • Reg: {profile.registrationNumber} •{' '}
              {profile.yearsInOperation} yrs in operation • {profile.employees} employees
            </p>
          </div>
          <div className="report-score-box">
            <span className="report-score-label">CreditReady Score</span>
            <strong className="report-score-val">{creditReadiness.score} / 100</strong>
            <span className={`badge badge-${creditReadiness.tierColor}`}>
              {creditReadiness.tier}
            </span>
          </div>
        </div>

        <div className="report-section">
          <h3>1. Credit Facility Request</h3>
          <div className="report-kv-grid">
            <div>
              <span>Requested Amount</span>
              <strong>{formatCurrency(profile.targetLoanAmount, currency)}</strong>
            </div>
            <div>
              <span>Purpose</span>
              <strong>{profile.loanPurpose}</strong>
            </div>
            <div>
              <span>Annualized Revenue</span>
              <strong>{formatCurrency(s.annualizedRevenue, currency)}</strong>
            </div>
            <div>
              <span>Loan-to-Revenue Ratio</span>
              <strong>{s.loanToRevenuePct}%</strong>
            </div>
          </div>
        </div>

        <div className="report-section">
          <h3>2. Financial Performance &amp; Health Summary ({s.monthsCovered} Months)</h3>
          <div className="report-kv-grid">
            <div>
              <span>Total Recorded Revenue</span>
              <strong>{formatCurrencyExact(s.totalRevenue, currency)}</strong>
            </div>
            <div>
              <span>Total Recorded Expenses</span>
              <strong>{formatCurrencyExact(s.totalExpenses, currency)}</strong>
            </div>
            <div>
              <span>Net Operating Income</span>
              <strong>{formatCurrencyExact(s.netOperatingIncome, currency)}</strong>
            </div>
            <div>
              <span>Net Profit Margin</span>
              <strong>{s.profitMarginPct}%</strong>
            </div>
            <div>
              <span>Debt Service Coverage (DSCR)</span>
              <strong>{s.dscr}x</strong>
            </div>
            <div>
              <span>Cash Balance</span>
              <strong>{formatCurrencyExact(s.currentCashBalance, currency)}</strong>
            </div>
            <div>
              <span>Cash Runway</span>
              <strong>{s.cashRunwayMonths} months</strong>
            </div>
            <div>
              <span>Verified Records</span>
              <strong>
                {s.verifiedRecordCount} / {s.recordCount} transactions
              </strong>
            </div>
          </div>
        </div>

        <div className="report-section">
          <h3>3. Monthly Cash Flow History</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Month</th>
                <th className="num-col">Revenue</th>
                <th className="num-col">Expenses</th>
                <th className="num-col">Net Cash Flow</th>
                <th className="num-col">Cash Balance</th>
              </tr>
            </thead>
            <tbody>
              {financialHealth.monthlySeries.map((m) => (
                <tr key={m.month}>
                  <td className="mono">{m.month}</td>
                  <td className="num-col mono">{formatCurrencyExact(m.revenue, currency)}</td>
                  <td className="num-col mono">{formatCurrencyExact(m.expense, currency)}</td>
                  <td className="num-col mono">{formatCurrencyExact(m.netCashFlow, currency)}</td>
                  <td className="num-col mono">{formatCurrencyExact(m.endingCash, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="report-section">
          <h3>4. Supporting Documents &amp; Verification</h3>
          <ul className="report-doc-list">
            {documents.map((doc) => (
              <li key={doc.id}>
                <strong>{doc.fileName}</strong> — {doc.docCategory} (
                {doc.extraction?.issuer || 'Uploaded'}) • Period:{' '}
                {doc.extraction?.period || 'N/A'} • Status:{' '}
                <span className="uppercase">{doc.status}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="report-footer">
          <span>Generated by CreditReady on {new Date().toLocaleDateString()}</span>
          <span>Standardized SME Underwriting Package v1.0</span>
        </div>
      </div>
    </div>
  );
}
