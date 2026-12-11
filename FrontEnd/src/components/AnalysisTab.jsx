import { formatCurrency, formatCurrencyExact } from '../api';
import { CategoryBreakdownBars, MonthlyCashFlowChart } from './Charts';

export default function AnalysisTab({ dashboard }) {
  const { profile, financialHealth } = dashboard;
  const s = financialHealth.summary;
  const currency = profile.currency || 'GHS';

  const ratios = [
    {
      label: 'Net Profit Margin',
      value: `${s.profitMarginPct}%`,
      benchmark: 'Target: ≥ 10%',
      healthy: s.profitMarginPct >= 10,
      note: 'Share of revenue retained as net operating income.',
    },
    {
      label: 'Debt Service Coverage (DSCR)',
      value: `${s.dscr}x`,
      benchmark: 'Target: ≥ 1.25x',
      healthy: s.dscr >= 1.25,
      note: 'Operating cash flow relative to existing debt payments.',
    },
    {
      label: 'Estimated Cash Runway',
      value: `${s.cashRunwayMonths} mos`,
      benchmark: 'Target: ≥ 3.0 mos',
      healthy: s.cashRunwayMonths >= 3,
      note: 'Months of average operating expenses covered by cash.',
    },
    {
      label: 'Revenue Growth (Period-over-Period)',
      value: `${s.revenueGrowthPct >= 0 ? '+' : ''}${s.revenueGrowthPct}%`,
      benchmark: 'Target: > 0%',
      healthy: s.revenueGrowthPct > 0,
      note: 'Recent half of recorded months vs. earlier half.',
    },
    {
      label: 'Cash Flow Volatility',
      value: `${s.volatilityPct}%`,
      benchmark: 'Target: ≤ 30%',
      healthy: s.volatilityPct <= 30,
      note: 'Month-to-month net cash flow dispersion vs. avg revenue.',
    },
    {
      label: 'Requested Loan / Annualized Revenue',
      value: `${s.loanToRevenuePct}%`,
      benchmark: 'Target: ≤ 35%',
      healthy: s.loanToRevenuePct <= 35,
      note: 'Measures requested credit size against annual revenue.',
    },
  ];

  return (
    <div className="tab-stack">
      <div className="card">
        <div className="card-header-row">
          <div>
            <h2 className="card-title">Financial-Health Ratio Analysis</h2>
            <p className="muted-text">
              Key underwriting ratios calculated directly from your verified financial records.
            </p>
          </div>
          <span className="muted-text">
            Cash Balance: <strong>{formatCurrency(s.currentCashBalance, currency)}</strong>
          </span>
        </div>

        <div className="ratios-grid">
          {ratios.map((r) => (
            <div key={r.label} className="ratio-card">
              <div className="ratio-top">
                <span className="ratio-label">{r.label}</span>
                <span className={`badge ${r.healthy ? 'badge-emerald' : 'badge-amber'}`}>
                  {r.healthy ? 'Healthy' : 'Monitor'}
                </span>
              </div>
              <strong className="ratio-val">{r.value}</strong>
              <span className="ratio-bench">{r.benchmark}</span>
              <p className="ratio-note">{r.note}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Cash Flow &amp; Liquidity Trend</h3>
        <MonthlyCashFlowChart
          series={financialHealth.monthlySeries}
          currency={currency}
        />
      </div>

      <div className="two-col-grid">
        <div className="card">
          <h3 className="card-title">Expense Breakdown</h3>
          <CategoryBreakdownBars
            items={financialHealth.expenseBreakdown}
            currency={currency}
            color="#334155"
          />
        </div>
        <div className="card">
          <h3 className="card-title">Revenue Mix</h3>
          <CategoryBreakdownBars
            items={financialHealth.revenueBreakdown}
            currency={currency}
            color="#059669"
          />
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Monthly Cash Flow Statement</h3>
        <div className="table-wrap">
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
                  <td className="num-col mono text-emerald">
                    {formatCurrencyExact(m.revenue, currency)}
                  </td>
                  <td className="num-col mono">
                    {formatCurrencyExact(m.expense, currency)}
                  </td>
                  <td
                    className={`num-col mono ${
                      m.netCashFlow >= 0 ? 'text-emerald' : 'text-rose'
                    }`}
                  >
                    {formatCurrencyExact(m.netCashFlow, currency)}
                  </td>
                  <td className="num-col mono">
                    {formatCurrencyExact(m.endingCash, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
