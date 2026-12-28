import { INSPECTION_CHECKLIST } from './checklist';
import { CheckStatus, Currency, NegotiationSummary, RiskAnalysis } from './types';

export function calculateNegotiationSummary(params: {
  askingPrice: number;
  currency: Currency;
  checklistState: Record<string, CheckStatus>;
  risk?: Pick<
    RiskAnalysis,
    'score' | 'estimatedUpcomingRepairMin' | 'estimatedUpcomingRepairMax' | 'odometerRollbackDetected'
  >;
}): NegotiationSummary {
  const { askingPrice, currency, checklistState, risk } = params;
  const safePrice = Number.isFinite(askingPrice) && askingPrice > 0 ? Math.round(askingPrice) : 0;

  let checkedCount = 0;
  let passCount = 0;
  let minorCount = 0;
  let majorCount = 0;
  let safetyIssuesCount = 0;
  let inspectionDefectCost = 0;

  for (const item of INSPECTION_CHECKLIST) {
    const status = checklistState[item.id] ?? 'UNCHECKED';
    if (status !== 'UNCHECKED') {
      checkedCount += 1;
    }
    if (status === 'PASS') {
      passCount += 1;
    } else if (status === 'MINOR') {
      minorCount += 1;
      inspectionDefectCost += currency === 'GBP' ? item.minorCostGbp : item.minorCostUsd;
    } else if (status === 'MAJOR') {
      majorCount += 1;
      inspectionDefectCost += currency === 'GBP' ? item.majorCostGbp : item.majorCostUsd;
      if (item.safetyCritical) {
        safetyIssuesCount += 1;
      }
    }
  }

  // Factor in 50% of history-based upcoming repair midpoint as negotiation leverage
  const riskHistoryBuffer = risk
    ? Math.round(((risk.estimatedUpcomingRepairMin + risk.estimatedUpcomingRepairMax) / 2) * 0.5)
    : 0;

  const totalRecommendedDeduction = inspectionDefectCost + riskHistoryBuffer;

  // Cap deduction at 45% of asking price for realistic negotiation framing unless walk-away is triggered
  const maxNegotiationCut = safePrice > 0 ? Math.round(safePrice * 0.45) : 0;
  const appliedCut = Math.min(totalRecommendedDeduction, maxNegotiationCut);
  const suggestedOffer = Math.max(0, safePrice - appliedCut);

  let walkAwayRecommended = false;
  let walkAwayReason: string | undefined;

  if (risk?.odometerRollbackDetected) {
    walkAwayRecommended = true;
    walkAwayReason = 'Odometer rollback / mileage discrepancy detected in official history.';
  } else if (safetyIssuesCount >= 3) {
    walkAwayRecommended = true;
    walkAwayReason = `${safetyIssuesCount} major safety-critical defects found during physical inspection.`;
  } else if (safePrice > 0 && totalRecommendedDeduction > safePrice * 0.4) {
    walkAwayRecommended = true;
    walkAwayReason = 'Estimated repair & risk deductions exceed 40% of the asking price.';
  } else if (risk && risk.score >= 80) {
    walkAwayRecommended = true;
    walkAwayReason = 'Critical vehicle history risk score (80+/100).';
  }

  return {
    askingPrice: safePrice,
    currency,
    checkedCount,
    totalItems: INSPECTION_CHECKLIST.length,
    passCount,
    minorCount,
    majorCount,
    safetyIssuesCount,
    inspectionDefectCost,
    riskHistoryBuffer,
    totalRecommendedDeduction,
    suggestedOffer,
    walkAwayRecommended,
    walkAwayReason,
  };
}

export function formatCurrency(amount: number, currency: Currency): string {
  const symbol = currency === 'GBP' ? '£' : '$';
  const rounded = Math.round(amount);
  return `${symbol}${rounded.toLocaleString('en-US')}`;
}
