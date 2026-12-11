function round2(val) {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function analyzeFinancialHealth(profile, records) {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));

  let totalRevenue = 0;
  let totalExpenses = 0;
  let debtServiceTotal = 0;
  let verifiedCount = 0;

  const monthlyMap = new Map();
  const expenseByCategoryMap = new Map();
  const revenueByCategoryMap = new Map();

  for (const rec of sorted) {
    const amt = Number(rec.amount) || 0;
    const month = (rec.date || '').slice(0, 7) || 'Unknown';
    if (!monthlyMap.has(month)) {
      monthlyMap.set(month, { month, revenue: 0, expense: 0, netCashFlow: 0 });
    }
    const mEntry = monthlyMap.get(month);

    if (rec.verified) verifiedCount += 1;

    if (rec.type === 'revenue') {
      totalRevenue += amt;
      mEntry.revenue += amt;
      revenueByCategoryMap.set(
        rec.category || 'Other Revenue',
        (revenueByCategoryMap.get(rec.category || 'Other Revenue') || 0) + amt
      );
    } else {
      totalExpenses += amt;
      mEntry.expense += amt;
      if ((rec.category || '').toLowerCase().includes('debt')) {
        debtServiceTotal += amt;
      }
      expenseByCategoryMap.set(
        rec.category || 'Operating Expense',
        (expenseByCategoryMap.get(rec.category || 'Operating Expense') || 0) + amt
      );
    }
  }

  let runningCash = Number(profile.startingCashBalance) || 0;
  const monthlySeries = Array.from(monthlyMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => {
      const net = m.revenue - m.expense;
      runningCash += net;
      return {
        month: m.month,
        revenue: round2(m.revenue),
        expense: round2(m.expense),
        netCashFlow: round2(net),
        endingCash: round2(runningCash),
      };
    });

  const monthCount = monthlySeries.length || 1;
  const netOperatingIncome = totalRevenue - totalExpenses;
  const profitMarginPct = totalRevenue > 0 ? (netOperatingIncome / totalRevenue) * 100 : 0;
  const avgMonthlyRevenue = totalRevenue / monthCount;
  const avgMonthlyExpense = totalExpenses / monthCount;
  const avgMonthlyNet = netOperatingIncome / monthCount;

  // Revenue growth: compare second half of months vs first half
  let revenueGrowthPct = 0;
  if (monthlySeries.length >= 2) {
    const mid = Math.floor(monthlySeries.length / 2);
    const firstHalf = monthlySeries.slice(0, mid);
    const secondHalf = monthlySeries.slice(mid);
    const avgFirst =
      firstHalf.reduce((s, m) => s + m.revenue, 0) / (firstHalf.length || 1);
    const avgSecond =
      secondHalf.reduce((s, m) => s + m.revenue, 0) / (secondHalf.length || 1);
    if (avgFirst > 0) {
      revenueGrowthPct = ((avgSecond - avgFirst) / avgFirst) * 100;
    }
  }

  // Cash flow volatility (std dev / avg monthly revenue)
  const netFlows = monthlySeries.map((m) => m.netCashFlow);
  const meanNet = netFlows.reduce((s, v) => s + v, 0) / (netFlows.length || 1);
  const variance =
    netFlows.reduce((s, v) => s + Math.pow(v - meanNet, 2), 0) / (netFlows.length || 1);
  const stdDevNet = Math.sqrt(variance);
  const volatilityPct =
    avgMonthlyRevenue > 0 ? (stdDevNet / avgMonthlyRevenue) * 100 : 100;

  // DSCR: Net Operating Income (before debt service) / Debt Service
  const ebitdaProxy = netOperatingIncome + debtServiceTotal;
  const dscr =
    debtServiceTotal > 0
      ? ebitdaProxy / debtServiceTotal
      : netOperatingIncome > 0
      ? 3.0
      : 0;

  // Cash runway in months based on current ending cash and avg monthly expense
  const currentCashBalance =
    monthlySeries.length > 0
      ? monthlySeries[monthlySeries.length - 1].endingCash
      : Number(profile.startingCashBalance) || 0;
  const cashRunwayMonths =
    avgMonthlyExpense > 0 ? currentCashBalance / avgMonthlyExpense : 0;

  // Loan-to-annualized-revenue ratio
  const annualizedRevenue = avgMonthlyRevenue * 12;
  const targetLoan = Number(profile.targetLoanAmount) || 0;
  const loanToRevenuePct =
    annualizedRevenue > 0 ? (targetLoan / annualizedRevenue) * 100 : 100;

  const expenseBreakdown = Array.from(expenseByCategoryMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: round2(amount),
      sharePct: totalExpenses > 0 ? round2((amount / totalExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const revenueBreakdown = Array.from(revenueByCategoryMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: round2(amount),
      sharePct: totalRevenue > 0 ? round2((amount / totalRevenue) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    summary: {
      totalRevenue: round2(totalRevenue),
      totalExpenses: round2(totalExpenses),
      netOperatingIncome: round2(netOperatingIncome),
      profitMarginPct: round2(profitMarginPct),
      avgMonthlyRevenue: round2(avgMonthlyRevenue),
      avgMonthlyExpense: round2(avgMonthlyExpense),
      avgMonthlyNet: round2(avgMonthlyNet),
      annualizedRevenue: round2(annualizedRevenue),
      revenueGrowthPct: round2(revenueGrowthPct),
      volatilityPct: round2(volatilityPct),
      dscr: round2(dscr),
      debtServiceTotal: round2(debtServiceTotal),
      currentCashBalance: round2(currentCashBalance),
      cashRunwayMonths: round2(cashRunwayMonths),
      loanToRevenuePct: round2(loanToRevenuePct),
      recordCount: sorted.length,
      verifiedRecordCount: verifiedCount,
      monthsCovered: monthlySeries.length,
    },
    monthlySeries,
    expenseBreakdown,
    revenueBreakdown,
  };
}

function computeCreditReadiness(profile, records, documents, health) {
  const s = health.summary;
  const docCount = documents.length;
  const verifiedDocs = documents.filter((d) => d.status === 'verified').length;
  const hasBankStatement = documents.some((d) =>
    (d.docCategory || '').toLowerCase().includes('bank')
  );
  const hasTaxDoc = documents.some((d) =>
    (d.docCategory || '').toLowerCase().includes('tax')
  );

  // If no financial records, all pillars score 0
  const hasNoRecords = s.recordCount === 0;
  const positiveMonths = health.monthlySeries.filter((m) => m.netCashFlow > 0).length;

  // Pillar 1: Profitability & Margin (max 25)
  let profitabilityScore = 0;
  if (hasNoRecords) {
    profitabilityScore = 0;
  } else if (s.profitMarginPct >= 20) profitabilityScore = 25;
  else if (s.profitMarginPct >= 10) profitabilityScore = 18 + ((s.profitMarginPct - 10) / 10) * 7;
  else if (s.profitMarginPct > 0) profitabilityScore = 8 + (s.profitMarginPct / 10) * 10;
  else profitabilityScore = 0;
  profitabilityScore = Math.round(clamp(profitabilityScore, 0, 25));

  // Pillar 2: Cash Flow Stability & Growth (max 20)
  let stabilityScore = 0;
  if (!hasNoRecords) {
    const posRatio = s.monthsCovered > 0 ? positiveMonths / s.monthsCovered : 0;
    stabilityScore += posRatio * 12;
    if (s.volatilityPct <= 25) stabilityScore += 5;
    else if (s.volatilityPct <= 45) stabilityScore += 3;
    else stabilityScore += 1;
    if (s.revenueGrowthPct > 0) stabilityScore += 3;
  }
  stabilityScore = Math.round(clamp(stabilityScore, 0, 20));

  // Pillar 3: Debt Coverage & Leverage (max 20)
  let debtScore = 0;
  if (!hasNoRecords) {
    if (s.dscr >= 1.5) debtScore = 20;
    else if (s.dscr >= 1.25) debtScore = 16;
    else if (s.dscr >= 1.0) debtScore = 11;
    else debtScore = 0;
    if (s.loanToRevenuePct > 60 && debtScore > 0) debtScore -= 3;
  }
  debtScore = Math.round(clamp(debtScore, 0, 20));

  // Pillar 4: Financial Record Completeness (max 20)
  let recordScore = 0;
  if (s.monthsCovered >= 6) recordScore += 10;
  else recordScore += (s.monthsCovered / 6) * 10;
  if (s.recordCount >= 15) recordScore += 6;
  else recordScore += (s.recordCount / 15) * 6;
  const verifiedRatio = s.recordCount > 0 ? s.verifiedRecordCount / s.recordCount : 0;
  recordScore += verifiedRatio * 4;
  recordScore = Math.round(clamp(recordScore, 0, 20));

  // Pillar 5: Document Verification Coverage (max 15)
  let documentScore = 0;
  if (hasBankStatement) documentScore += 6;
  if (hasTaxDoc) documentScore += 5;
  if (verifiedDocs >= 2) documentScore += 4;
  else if (docCount >= 1) documentScore += 2;
  documentScore = Math.round(clamp(documentScore, 0, 15));

  const score = clamp(
    profitabilityScore + stabilityScore + debtScore + recordScore + documentScore,
    0,
    100
  );

  let tier = 'Building Readiness';
  let tierColor = 'rose';
  let summaryHeadline =
    'Additional financial history and supporting documents are needed before formal credit underwriting.';
  if (score >= 80) {
    tier = 'Lender-Ready';
    tierColor = 'emerald';
    summaryHeadline =
      'Strong operating margins, consistent cash flow, and verified documentation position this business well for SME credit.';
  } else if (score >= 60) {
    tier = 'Near-Ready';
    tierColor = 'amber';
    summaryHeadline =
      'Solid financial foundation. Addressing a few documentation or coverage gaps will strengthen lender confidence.';
  }

  const pillars = [
    {
      key: 'profitability',
      label: 'Profitability & Margin',
      score: profitabilityScore,
      maxScore: 25,
      detail: `${s.profitMarginPct}% net operating margin`,
    },
    {
      key: 'stability',
      label: 'Cash Flow Stability',
      score: stabilityScore,
      maxScore: 20,
      detail: `${positiveMonths}/${s.monthsCovered} cash-positive months`,
    },
    {
      key: 'debtCoverage',
      label: 'Debt Service Coverage',
      score: debtScore,
      maxScore: 20,
      detail: `${s.dscr}x DSCR (lender target ≥ 1.25x)`,
    },
    {
      key: 'records',
      label: 'Record Completeness',
      score: recordScore,
      maxScore: 20,
      detail: `${s.monthsCovered} months, ${s.recordCount} transactions`,
    },
    {
      key: 'documents',
      label: 'Document Verification',
      score: documentScore,
      maxScore: 15,
      detail: `${verifiedDocs} verified of ${docCount} uploaded`,
    },
  ];

  // Actionable insights
  const insights = [];
  if (s.profitMarginPct >= 15) {
    insights.push({
      type: 'strength',
      title: 'Healthy Operating Margin',
      message: `Your ${s.profitMarginPct}% net operating margin exceeds the typical 10% SME lending threshold, demonstrating strong unit economics.`,
    });
  } else {
    insights.push({
      type: 'action',
      title: 'Improve Net Operating Margin',
      message: `Current net margin is ${s.profitMarginPct}%. Reviewing COGS or overhead categories can lift profitability above the 10–15% lender benchmark.`,
    });
  }

  if (s.dscr >= 1.25) {
    insights.push({
      type: 'strength',
      title: 'Strong Debt Service Coverage',
      message: `DSCR of ${s.dscr}x indicates operating cash flow comfortably covers existing debt obligations (minimum lender standard is 1.25x).`,
    });
  } else {
    insights.push({
      type: 'risk',
      title: 'Tight Debt Coverage Ratio',
      message: `DSCR is ${s.dscr}x, below the 1.25x lender comfort zone. Consider requesting a longer repayment tenor or lower loan principal.`,
    });
  }

  if (s.revenueGrowthPct > 0) {
    insights.push({
      type: 'strength',
      title: 'Positive Revenue Momentum',
      message: `Recent months show +${s.revenueGrowthPct}% revenue growth compared to the earlier period, supporting repayment capacity.`,
    });
  }

  if (!hasBankStatement || !hasTaxDoc) {
    insights.push({
      type: 'action',
      title: 'Upload Core Verification Documents',
      message: `Lenders typically require both a Bank Statement and a Tax Return/Clearance. Missing: ${
        !hasBankStatement ? 'Bank Statement' : ''
      }${!hasBankStatement && !hasTaxDoc ? ' and ' : ''}${!hasTaxDoc ? 'Tax Return' : ''}.`,
    });
  }

  if (s.monthsCovered < 6) {
    insights.push({
      type: 'action',
      title: 'Extend Historical Record Coverage',
      message: `You currently have ${s.monthsCovered} month(s) of records. Adding at least 6 months of continuous cash flow unlocks top-tier lender eligibility.`,
    });
  }

  if (s.loanToRevenuePct <= 35) {
    insights.push({
      type: 'strength',
      title: 'Conservative Loan Request Sizing',
      message: `Target loan of $${Number(profile.targetLoanAmount || 0).toLocaleString()} represents ${s.loanToRevenuePct}% of annualized revenue, a prudent leverage ratio.`,
    });
  } else {
    insights.push({
      type: 'risk',
      title: 'High Loan-to-Revenue Ratio',
      message: `Requested loan is ${s.loanToRevenuePct}% of annualized revenue. Lenders generally prefer requests under 35–40% of annual revenue.`,
    });
  }

  const checklist = [
    {
      label: 'Business profile & loan purpose completed',
      passed: Boolean(profile.businessName && profile.registrationNumber && profile.targetLoanAmount > 0),
    },
    {
      label: 'Business registration & Ghana Card verified',
      passed: profile.verificationStatus === 'verified',
    },
    {
      label: 'At least 6 months of financial records',
      passed: s.monthsCovered >= 6,
    },
    {
      label: 'Positive net operating income',
      passed: s.netOperatingIncome > 0,
    },
    {
      label: 'Debt Service Coverage Ratio (DSCR) ≥ 1.25x',
      passed: s.dscr >= 1.25,
    },
    {
      label: 'Bank statement uploaded & verified',
      passed: hasBankStatement,
    },
    {
      label: 'Tax clearance or return uploaded',
      passed: hasTaxDoc,
    },
  ];

  return {
    score,
    tier,
    tierColor,
    summaryHeadline,
    pillars,
    insights,
    checklist,
  };
}

module.exports = {
  analyzeFinancialHealth,
  computeCreditReadiness,
};
