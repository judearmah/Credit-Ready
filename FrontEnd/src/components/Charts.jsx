import { useState } from 'react';
import { formatCurrency } from '../api';

const DONUT_PALETTE = ['#0B150E', '#2E9B45', '#9CF0A6', '#D4D9D4', '#334137', '#6B786D'];

export function ScoreGauge({ score = 0, tierColor = 'emerald' }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    tierColor === 'emerald'
      ? '#2E9B45'
      : tierColor === 'amber'
      ? '#D97706'
      : '#D94E5C';

  return (
    <div className="score-gauge">
      <svg
        width="136"
        height="136"
        viewBox="0 0 136 136"
        aria-label={`CreditReady score ${clamped} out of 100`}
      >
        <circle
          cx="68"
          cy="68"
          r={radius}
          fill="none"
          stroke="#E5E9E4"
          strokeWidth="12"
        />
        <circle
          cx="68"
          cy="68"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 68 68)"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div className="score-gauge-center">
        <span className="score-number">{clamped}</span>
        <span className="score-max">/ 100</span>
      </div>
    </div>
  );
}

export function SpendingDonutChart({
  items = [],
  totalLabel = 'Top Category',
  topName = 'Expenses',
  activeCategory = null,
  onSelectCategory,
  currency = 'GHS',
}) {
  const size = 184;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  if (!items.length) {
    return (
      <div className="donut-wrap">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E5E9E4"
            strokeWidth={strokeWidth}
          />
        </svg>
        <div className="donut-center">
          <span>No data</span>
          <strong>--</strong>
        </div>
      </div>
    );
  }

  const total = items.reduce((sum, i) => sum + (Number(i.amount) || 0), 0) || 1;
  const segments = items.slice(0, 6).reduce((acc, item, idx) => {
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].endFraction : 0;
    const fraction = (Number(item.amount) || 0) / total;
    acc.push({
      key: item.category,
      amount: item.amount,
      sharePct: item.sharePct,
      fraction,
      startFraction: prevEnd,
      endFraction: prevEnd + fraction,
      color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
    });
    return acc;
  }, []);

  const focused = segments.find((s) => s.key === activeCategory) || null;

  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Category breakdown donut chart">
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {segments.map((seg) => {
            const dash = Math.max(seg.fraction * circumference - 3, 2);
            const offset = -seg.startFraction * circumference;
            const isDimmed = activeCategory && activeCategory !== seg.key;
            const isFocused = activeCategory === seg.key;
            return (
              <circle
                key={seg.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isFocused ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                style={{
                  opacity: isDimmed ? 0.35 : 1,
                  cursor: onSelectCategory ? 'pointer' : 'default',
                  transition: 'opacity 0.2s, stroke-width 0.2s',
                }}
                onMouseEnter={() => onSelectCategory && onSelectCategory(seg.key)}
                onMouseLeave={() => onSelectCategory && onSelectCategory(null)}
              />
            );
          })}
        </g>
      </svg>
      <div className="donut-center">
        <span>{focused ? `${focused.sharePct}% share` : totalLabel}</span>
        <strong>{focused ? focused.key : topName}</strong>
        {focused && (
          <small className="donut-center-amt">
            {formatCurrency(focused.amount, currency)}
          </small>
        )}
      </div>
    </div>
  );
}

export function MonthlyCashFlowChart({ series = [], currency = 'GHS' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const isEmpty = !series.length;

  const maxVal = isEmpty
    ? 10000
    : Math.max(...series.flatMap((m) => [m.revenue, m.expense]), 1000);
  const chartHeight = 200;
  const chartWidth = isEmpty ? 560 : Math.max(series.length * 84, 480);
  const padLeft = 56;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;
  const groupW = isEmpty ? plotW / 6 : plotW / series.length;
  const barW = Math.min(22, groupW * 0.28);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));

  return (
    <div className="chart-wrap">
      <div className="chart-legend">
        <span><i className="dot dot-rev" /> Revenue</span>
        <span><i className="dot dot-exp" /> Expenses</span>
      </div>
      <div className="svg-scroll">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="cashflow-svg"
          role="img"
          aria-label="Monthly revenue and expenses chart"
        >
          {ticks.map((tick, i) => {
            const y = padTop + plotH - (tick / maxVal) * plotH;
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  x2={chartWidth - padRight}
                  y1={y}
                  y2={y}
                  stroke="#E5E9E4"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#647066"
                >
                  {tick >= 1000 ? `${Math.round(tick / 1000)}k` : tick}
                </text>
              </g>
            );
          })}

          {isEmpty ? (
            // Empty graph placeholder - show 6 empty month slots
            Array.from({ length: 6 }).map((_, idx) => {
              const cx = padLeft + idx * groupW + groupW / 2;
              return (
                <g key={idx}>
                  <text
                    x={cx}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#9AA49C"
                  >
                    --
                  </text>
                </g>
              );
            })
          ) : (
            series.map((m, idx) => {
              const cx = padLeft + idx * groupW + groupW / 2;
              const revH = (m.revenue / maxVal) * plotH;
              const expH = (m.expense / maxVal) * plotH;
              const revY = padTop + plotH - revH;
              const expY = padTop + plotH - expH;
              const isHovered = hoveredIdx === idx;

              return (
                <g
                  key={m.month}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {isHovered && (
                    <rect
                      x={cx - groupW * 0.42}
                      y={padTop}
                      width={groupW * 0.84}
                      height={plotH}
                      rx="6"
                      fill="#F3F5F2"
                    />
                  )}
                  <rect
                    x={cx - barW - 2}
                    y={revY}
                    width={barW}
                    height={Math.max(revH, 2)}
                    rx="4"
                    fill="#2E9B45"
                  />
                  <rect
                    x={cx + 2}
                    y={expY}
                    width={barW}
                    height={Math.max(expH, 2)}
                    rx="4"
                    fill="#0B150E"
                  />
                  <text
                    x={cx}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={isHovered ? '700' : '500'}
                    fill="#334137"
                  >
                    {m.month}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      </div>
      {isEmpty && (
        <p className="muted-text" style={{ textAlign: 'center', marginTop: '8px', fontSize: '0.85rem' }}>
          Add financial records to visualize your cash flow trend
        </p>
      )}
      {hoveredIdx !== null && series[hoveredIdx] && (
        <div className="chart-tooltip">
          <strong>{series[hoveredIdx].month}</strong>
          <span>Revenue: {formatCurrency(series[hoveredIdx].revenue, currency)}</span>
          <span>Expenses: {formatCurrency(series[hoveredIdx].expense, currency)}</span>
          <span className={series[hoveredIdx].netCashFlow >= 0 ? 'text-emerald' : 'text-rose'}>
            Net: {formatCurrency(series[hoveredIdx].netCashFlow, currency)}
          </span>
        </div>
      )}
    </div>
  );
}

export function CategoryBreakdownBars({ items = [], currency = 'GHS', color = '#0B150E' }) {
  if (!items.length) {
    return <p className="muted-text">No categorized records yet.</p>;
  }
  return (
    <div className="breakdown-list">
      {items.map((item) => (
        <div key={item.category} className="breakdown-row">
          <div className="breakdown-meta">
            <span className="breakdown-label">{item.category}</span>
            <span className="breakdown-val">
              {formatCurrency(item.amount, currency)} ({item.sharePct}%)
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(item.sharePct, 100)}%`, backgroundColor: color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
