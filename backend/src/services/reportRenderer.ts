import {
  formatCurrency,
  INSPECTION_CHECKLIST,
  InspectionRecord,
  VehicleReport,
} from '@carcheck/shared';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderBuyerReportHtml(
  inspection: InspectionRecord,
  report: VehicleReport | null
): string {
  const { negotiation } = inspection;
  const defectItems = INSPECTION_CHECKLIST.filter((item) => {
    const st = inspection.checklistState[item.id];
    return st === 'MINOR' || st === 'MAJOR';
  }).map((item) => {
    const st = inspection.checklistState[item.id];
    const cost =
      st === 'MAJOR'
        ? inspection.currency === 'GBP'
          ? item.majorCostGbp
          : item.majorCostUsd
        : inspection.currency === 'GBP'
          ? item.minorCostGbp
          : item.minorCostUsd;
    return { item, status: st, cost };
  });

  const riskColor =
    inspection.riskScore >= 75
      ? '#dc2626'
      : inspection.riskScore >= 50
        ? '#ea580c'
        : inspection.riskScore >= 25
          ? '#d97706'
          : '#059669';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CarCheck Buyer Negotiation Report - ${escapeHtml(inspection.identifier)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; max-width: 820px; margin: 0 auto; padding: 32px 20px; background: #f8fafc; }
    .sheet { background: #fff; border-radius: 14px; padding: 32px; box-shadow: 0 4px 24px rgba(15,23,42,.08); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 18px; margin-bottom: 24px; }
    .brand { font-size: 13px; font-weight: 700; letter-spacing: .08em; color: #0284c7; text-transform: uppercase; }
    h1 { margin: 4px 0 4px; font-size: 24px; }
    .meta { color: #64748b; font-size: 13px; }
    .score-pill { text-align: center; padding: 12px 18px; border-radius: 12px; color: #fff; background: ${riskColor}; min-width: 110px; }
    .score-pill .num { font-size: 28px; font-weight: 800; line-height: 1; }
    .score-pill .lbl { font-size: 11px; opacity: .92; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi { background: #f1f5f9; border-radius: 10px; padding: 14px; }
    .kpi .k { font-size: 12px; color: #475569; }
    .kpi .v { font-size: 20px; font-weight: 800; margin-top: 4px; }
    .kpi.offer { background: #ecfdf5; border: 1px solid #a7f3d0; }
    .kpi.offer .v { color: #047857; }
    .banner-walk { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 14px 16px; border-radius: 10px; margin-bottom: 22px; font-weight: 600; }
    h2 { font-size: 16px; margin: 24px 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid #e2e8f0; }
    th { background: #f8fafc; color: #475569; font-weight: 600; }
    .tag { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .tag.MAJOR { background: #fee2e2; color: #991b1b; }
    .tag.MINOR { background: #fef3c7; color: #92400e; }
    .disclaimer { margin-top: 28px; font-size: 11px; color: #64748b; line-height: 1.5; border-top: 1px solid #e2e8f0; padding-top: 14px; }
    .print-btn { background: #0f172a; color: #fff; border: 0; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; margin-bottom: 16px; }
    @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; padding: 0; } .print-btn { display: none; } }
  </style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">CarCheck Buyer Inspection & Negotiation Report</div>
        <h1>${escapeHtml(inspection.vehicleLabel)}</h1>
        <div class="meta">${inspection.region === 'UK' ? 'UK Reg' : 'US VIN'}: <strong>${escapeHtml(
          inspection.identifier
        )}</strong> &bull; Generated ${new Date(inspection.updatedAt).toLocaleDateString('en-US')}</div>
      </div>
      <div class="score-pill">
        <div class="num">${inspection.riskScore}/100</div>
        <div class="lbl">${escapeHtml(inspection.riskLevel.replace('_', ' '))}</div>
      </div>
    </div>

    ${
      negotiation.walkAwayRecommended
        ? `<div class="banner-walk">Walk-Away Alert: ${escapeHtml(
            negotiation.walkAwayReason || 'High risk detected.'
          )}</div>`
        : ''
    }

    <div class="grid">
      <div class="kpi">
        <div class="k">Seller Asking Price</div>
        <div class="v">${formatCurrency(negotiation.askingPrice, inspection.currency)}</div>
      </div>
      <div class="kpi">
        <div class="k">Documented Deductions</div>
        <div class="v">-${formatCurrency(
          negotiation.totalRecommendedDeduction,
          inspection.currency
        )}</div>
      </div>
      <div class="kpi offer">
        <div class="k">Suggested Counter-Offer</div>
        <div class="v">${formatCurrency(negotiation.suggestedOffer, inspection.currency)}</div>
      </div>
    </div>

    <h2>Physical Inspection Findings (${defectItems.length} Issues Noted)</h2>
    ${
      defectItems.length === 0
        ? '<p style="color:#475569;font-size:13px;">No physical defects recorded on the 40-point inspection checklist.</p>'
        : `<table>
      <thead><tr><th>Inspection Item</th><th>Severity</th><th>Est. Repair Cost</th></tr></thead>
      <tbody>
        ${defectItems
          .map(
            (d) =>
              `<tr><td>${escapeHtml(d.item.title)}</td><td><span class="tag ${d.status}">${
                d.status
              }</span></td><td>${formatCurrency(d.cost, inspection.currency)}</td></tr>`
          )
          .join('')}
      </tbody>
    </table>`
    }

    ${
      report && report.risk.flags.length > 0
        ? `<h2>Public Record Risk Flags</h2>
    <ul>
      ${report.risk.flags
        .map(
          (f) =>
            `<li style="margin-bottom:6px;font-size:13px;"><strong>${escapeHtml(
              f.title
            )}:</strong> ${escapeHtml(f.description)}</li>`
        )
        .join('')}
    </ul>`
        : ''
    }

    ${
      inspection.notes
        ? `<h2>Buyer Notes</h2><p style="font-size:13px;white-space:pre-wrap;">${escapeHtml(
            inspection.notes
          )}</p>`
        : ''
    }

    <div class="disclaimer">
      ${escapeHtml(
        report?.disclaimer ||
          'CarCheck is an independent used-car analysis tool and is not affiliated with NHTSA, DVSA, or DVLA. Repair estimates and suggested offers are informational estimates only and do not substitute for a certified mechanic inspection.'
      )}
    </div>
  </div>
</body>
</html>`;
}
