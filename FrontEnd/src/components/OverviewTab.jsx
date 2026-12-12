import { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Award,
  Check,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  X,
} from 'lucide-react';
import { formatCurrency, formatCurrencyExact } from '../api';
import { SpendingDonutChart, MonthlyCashFlowChart } from './Charts';

const DONUT_COLORS = ['#0B150E', '#2E9B45', '#9CF0A6', '#D4D9D4', '#334137', '#6B786D'];

export default function OverviewTab({ dashboard, onNavigate }) {
  const { profile, financialHealth, creditReadiness, records } = dashboard;
  const s = financialHealth.summary;
  const currency = profile.currency || 'GHS';

  const [mixMode, setMixMode] = useState('expense');
  const [activeCat, setActiveCat] = useState(null);
  const [setupDismissed, setSetupDismissed] = useState(false);

  // New accounts start with 0/0 — prompt until both are set in Settings.
  const needsSetup =
    Number(profile.startingCashBalance || 0) === 0 &&
    Number(profile.targetLoanAmount || 0) === 0;

  const breakdownItems =
    mixMode === 'expense'
      ? financialHealth.expenseBreakdown || []
      : financialHealth.revenueBreakdown || [];
  const breakdownTotal = mixMode === 'expense' ? s.totalExpenses : s.totalRevenue;
  const topCategory = breakdownItems[0]?.category || (mixMode === 'expense' ? 'Expenses' : 'Revenue');

  const recentRecords = (records || []).slice(0, 4);

  return (
    <div className="bento-stack">
      {needsSetup && !setupDismissed && (
        <div className="setup-banner">
          <div>
            <strong>Finish setting up your workspace:</strong> Enter your starting cash
            balance and target loan amount in Settings so your Cash Balance and credit
            score are calculated correctly from day one.
          </div>
          <div className="btn-row">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate('settings')}
            >
              Go to Settings <ArrowRight size={13} />
            </button>
            <button
              type="button"
              className="btn-icon-danger"
              title="Dismiss"
              aria-label="Dismiss setup notification"
              onClick={() => setSetupDismissed(true)}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Row 1: 4-Card KPI Strip matching the template */}
      <div className="template-kpi-grid">
        {/* Dark Hero Balance / Net Cash Card */}
        <div className="hero-dark-card">
          <div className="hero-dark-top">
            <span>Cash Balance</span>
          </div>
          <div className="hero-dark-amount">
            {formatCurrency(s.currentCashBalance, currency)}
          </div>
          <div className="hero-dark-footer">
            <span className="trend-pill-dark">
              ↗ {s.profitMarginPct >= 0 ? `+${s.profitMarginPct}%` : `${s.profitMarginPct}%`}
            </span>
            <span className="muted-on-dark">Net Operating Margin</span>
          </div>
        </div>

        {/* Monthly Avg Revenue */}
        <div className="kpi-white-card">
          <div className="kpi-icon-row">
            <span className="kpi-dot-badge kpi-dot-green">
              <TrendingUp size={13} />
            </span>
            <span className="kpi-white-label">Monthly Revenue</span>
          </div>
          <strong className="kpi-white-val">
            {formatCurrency(s.avgMonthlyRevenue, currency)}
          </strong>
          <div className="kpi-white-foot">
            <span className="trend-pill-green">
              {s.revenueGrowthPct >= 0 ? `+${s.revenueGrowthPct}%` : `${s.revenueGrowthPct}%`}
            </span>
            <span className="muted-text">Growth Rate</span>
          </div>
        </div>

        {/* Monthly Avg Expenses */}
        <div className="kpi-white-card">
          <div className="kpi-icon-row">
            <span className="kpi-dot-badge kpi-dot-rose">
              <TrendingDown size={13} />
            </span>
            <span className="kpi-white-label">Monthly Expenses</span>
          </div>
          <strong className="kpi-white-val">
            {formatCurrency(s.avgMonthlyExpense, currency)}
          </strong>
          <div className="kpi-white-foot">
            <span className="trend-pill-rose">{s.cashRunwayMonths} mos</span>
            <span className="muted-text">Cash Runway</span>
          </div>
        </div>

        {/* CreditReady Score */}
        <div className="kpi-white-card">
          <div className="kpi-icon-row">
            <span className="kpi-dot-badge kpi-dot-green">
              <Award size={13} />
            </span>
            <span className="kpi-white-label">CreditReady Score</span>
          </div>
          <strong className="kpi-white-val">
            {creditReadiness.score} <span className="score-sub-inline">/ 100</span>
          </strong>
          <div className="kpi-white-foot">
            <span className={`badge badge-${creditReadiness.tierColor}`}>
              {creditReadiness.tier}
            </span>
            <span className="muted-text">{s.dscr}x DSCR</span>
          </div>
        </div>
      </div>

      {/* Row 2: Spending / Expense Overview Donut (Left) + Dark Smart Insight & Quick Actions (Right) */}
      <div className="template-mid-grid">
        <div className="card">
          <div className="card-header-row wrap-gap">
            <div>
              <h3 className="card-title">
                {mixMode === 'expense' ? 'Expense & Operating Breakdown' : 'Revenue Mix Breakdown'}
              </h3>
              <span className="muted-text">
                Total {mixMode === 'expense' ? 'expenses' : 'revenue'}:{' '}
                <strong>{formatCurrency(breakdownTotal, currency)}</strong>
              </span>
            </div>
            <div className="pill-group">
              <button
                type="button"
                className={`pill ${mixMode === 'expense' ? 'pill-active' : ''}`}
                onClick={() => {
                  setMixMode('expense');
                  setActiveCat(null);
                }}
              >
                Expenses
              </button>
              <button
                type="button"
                className={`pill ${mixMode === 'revenue' ? 'pill-active' : ''}`}
                onClick={() => {
                  setMixMode('revenue');
                  setActiveCat(null);
                }}
              >
                Revenue
              </button>
            </div>
          </div>

          <div className="donut-layout">
            <SpendingDonutChart
              items={breakdownItems}
              totalLabel="Top Category"
              topName={topCategory}
              activeCategory={activeCat}
              onSelectCategory={setActiveCat}
              currency={currency}
            />
            <div className="donut-legend-list">
              {breakdownItems.length === 0 ? (
                <p className="muted-text">No categorized records yet.</p>
              ) : (
                breakdownItems.slice(0, 6).map((item, idx) => (
                  <div
                    key={item.category}
                    className={`donut-legend-row ${
                      activeCat === item.category ? 'donut-legend-row-active' : ''
                    }`}
                    onMouseEnter={() => setActiveCat(item.category)}
                    onMouseLeave={() => setActiveCat(null)}
                  >
                    <div className="donut-legend-left">
                      <span
                        className="legend-swatch"
                        style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                      />
                      <span>{item.category}</span>
                    </div>
                    <div className="donut-legend-right">
                      <strong>{formatCurrency(item.amount, currency)}</strong>
                      <span className="muted-text">{item.sharePct}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header-row wrap-gap">
            <div>
              <h3 className="card-title">Cash Flow Trend</h3>
              <span className="muted-text">
                Monthly revenue vs expenses • Net:{' '}
                <strong className={s.netOperatingIncome >= 0 ? 'text-emerald' : 'text-rose'}>
                  {formatCurrency(s.netOperatingIncome, currency)}
                </strong>
              </span>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('analysis')}
            >
              View Analysis
            </button>
          </div>
          <MonthlyCashFlowChart series={financialHealth.monthlySeries} currency={currency} />
        </div>
      </div>

      {/* Row 3: Credit-Readiness Recommendations / Pillars (Left) + Recent Transactions (Right) */}
      <div className="template-bottom-grid">
        <div className="card">
          <div className="card-header-row">
            <h3 className="card-title">Credit-Readiness Recommendations</h3>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('analysis')}
            >
              View All
            </button>
          </div>
          <div className="rec-cards-grid">
            {creditReadiness.insights.slice(0, 3).map((ins, idx) => (
              <div
                key={idx}
                className="rec-mini-card rec-mini-clickable"
                onClick={() =>
                  onNavigate(
                    ins.title.toLowerCase().includes('document') ? 'documents' : 'analysis'
                  )
                }
              >
                <div className={`rec-icon-box rec-${ins.type}`}>
                  {ins.type === 'strength' ? (
                    <Check size={14} />
                  ) : ins.type === 'risk' ? (
                    <AlertTriangle size={14} />
                  ) : (
                    <ArrowRight size={14} />
                  )}
                </div>
                <h4>{ins.title}</h4>
                <p>{ins.message}</p>
              </div>
            ))}
          </div>

          {/* Compact Pillar Progress Strip */}
          <div className="pillar-strip">
            {creditReadiness.pillars.map((p) => (
              <div key={p.key} className="pillar-chip">
                <span className="pillar-chip-label">{p.label}</span>
                <strong>
                  {p.score}/{p.maxScore}
                </strong>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header-row">
            <h3 className="card-title">Recent Financial Records</h3>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('records')}
            >
              View All
            </button>
          </div>

          {recentRecords.length === 0 ? (
            <p className="muted-text">
              No records yet. Add a transaction or upload a bank statement.
            </p>
          ) : (
            <div className="recent-tx-list">
              {recentRecords.map((rec) => (
                <div key={rec.id} className="recent-tx-row">
                  <div className="recent-tx-left">
                    <div
                      className={`tx-avatar ${
                        rec.type === 'revenue' ? 'tx-avatar-in' : 'tx-avatar-out'
                      }`}
                    >
                      {rec.type === 'revenue' ? (
                        <ArrowUpRight size={16} />
                      ) : (
                        <ArrowDownRight size={16} />
                      )}
                    </div>
                    <div>
                      <strong className="tx-title">{rec.description}</strong>
                      <span className="tx-meta">
                        {rec.date} • {rec.category}
                      </span>
                    </div>
                  </div>
                  <strong
                    className={`mono ${
                      rec.type === 'revenue' ? 'text-emerald' : 'text-rose'
                    }`}
                  >
                    {rec.type === 'revenue' ? '+' : '-'}
                    {formatCurrencyExact(rec.amount, currency)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
