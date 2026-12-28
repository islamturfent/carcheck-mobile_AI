import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  formatCurrency,
  MonetizationConfig,
  VehicleReport,
} from '@carcheck/shared';
import { MileageTimeline } from '../components/MileageTimeline';
import { RiskGauge } from '../components/RiskGauge';
import { colors } from '../theme';

interface Props {
  report: VehicleReport | null;
  monetizationConfig: MonetizationConfig | null;
  onStartInspection: () => void;
  onGoSearch: () => void;
}

export function ReportScreen({
  report,
  monetizationConfig,
  onStartInspection,
  onGoSearch,
}: Props) {
  if (!report) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyTitle}>No Vehicle Analyzed Yet</Text>
        <Text style={styles.emptySub}>
          Run a US VIN or UK Registration lookup first to view the risk report and red flags.
        </Text>
        <TouchableOpacity onPress={onGoSearch} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Go to Vehicle Search</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { specs, risk } = report;
  const title = `${specs.year ?? ''} ${specs.make} ${specs.model}`.trim();
  const affiliates = monetizationConfig?.affiliates[report.region] || [];

  const openUrl = (template: string) => {
    const url = template.replace('{identifier}', encodeURIComponent(report.normalizedIdentifier));
    Linking.openURL(url).catch(() => {});
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Vehicle Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>
            {report.region === 'UK' ? 'UK REGISTRATION' : 'US VIN'} • {report.identifier}
          </Text>
          <Text style={styles.carTitle}>{title}</Text>
          <Text style={styles.metaLine}>
            {[specs.fuelType, specs.engineSize, specs.transmission, specs.color]
              .filter(Boolean)
              .join(' • ') || 'Public Record Profile'}
          </Text>
        </View>
        <View style={styles.sourceBadge}>
          <Text style={styles.sourceBadgeText}>
            {report.dataSource === 'DEMO_SANDBOX'
              ? 'SANDBOX'
              : report.cached
                ? 'CACHED'
                : 'LIVE API'}
          </Text>
        </View>
      </View>

      {/* Risk Score Gauge */}
      <RiskGauge risk={risk} />

      {/* Estimated Repair Range + Primary Action */}
      <View style={styles.actionCard}>
        <View style={styles.actionTop}>
          <View>
            <Text style={styles.kLabel}>Est. Upcoming History Risk Buffer</Text>
            <Text style={styles.kValue}>
              {risk.estimatedUpcomingRepairMax > 0
                ? `${formatCurrency(risk.estimatedUpcomingRepairMin, risk.currency)} – ${formatCurrency(
                    risk.estimatedUpcomingRepairMax,
                    risk.currency
                  )}`
                : 'Minimal Historical Flags'}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={onStartInspection} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>
            Start 40-Point Inspection & Price Negotiator →
          </Text>
        </TouchableOpacity>
      </View>

      {/* Risk Flags */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Risk Flags ({risk.flags.length})</Text>
        {risk.flags.map((flag, idx) => {
          const pillColor =
            flag.severity === 'CRITICAL'
              ? colors.danger
              : flag.severity === 'WARNING'
                ? colors.warning
                : colors.primary;
          return (
            <View key={`${flag.code}-${idx}`} style={styles.flagRow}>
              <View style={[styles.sevDot, { backgroundColor: pillColor }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.flagTitle}>{flag.title}</Text>
                <Text style={styles.flagDesc}>{flag.description}</Text>
                {flag.estimatedRepairMax ? (
                  <Text style={styles.flagCost}>
                    Est. repair impact: {formatCurrency(flag.estimatedRepairMin || 0, risk.currency)}–
                    {formatCurrency(flag.estimatedRepairMax, risk.currency)}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      {/* UK Mileage Timeline */}
      {report.mileageHistory.length > 0 && <MileageTimeline points={report.mileageHistory} />}

      {/* US Recalls */}
      {report.recalls.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Official Safety Recalls ({report.recalls.length})</Text>
          {report.recalls.slice(0, 5).map((r, i) => (
            <View key={`${r.campaignNumber}-${i}`} style={styles.subItem}>
              <Text style={styles.subItemTitle}>
                {r.component} ({r.campaignNumber})
              </Text>
              <Text style={styles.subItemText}>{r.summary}</Text>
            </View>
          ))}
        </View>
      )}

      {/* US Chronic Complaints Breakdown */}
      {report.complaintSummary.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Chronic Owner Complaints ({report.totalComplaints} Total NHTSA Reports)
          </Text>
          {report.complaintSummary.map((c, i) => (
            <View key={`${c.component}-${i}`} style={styles.subItem}>
              <View style={styles.compHeader}>
                <Text style={styles.subItemTitle}>{c.component}</Text>
                <Text style={styles.compCount}>
                  {c.count} reports{c.crashCount > 0 ? ` • ${c.crashCount} crash` : ''}
                </Text>
              </View>
              {c.sampleSummary ? <Text style={styles.subItemText}>{c.sampleSummary}</Text> : null}
            </View>
          ))}
        </View>
      )}

      {/* Negotiation Tips */}
      {risk.negotiationTips.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Buyer Negotiation Playbook</Text>
          {risk.negotiationTips.map((tip, idx) => (
            <Text key={idx} style={styles.tipText}>
              • {tip}
            </Text>
          ))}
        </View>
      )}

      {/* High-Value Affiliate Offers (History Check & Auto Insurance) */}
      {affiliates.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recommended Next Checks</Text>
          {affiliates.map((aff) => (
            <View key={aff.id} style={styles.affRow}>
              <View style={{ flex: 1 }}>
                {aff.badge ? <Text style={styles.affBadge}>{aff.badge}</Text> : null}
                <Text style={styles.affTitle}>{aff.title}</Text>
                <Text style={styles.affSub}>{aff.subtitle}</Text>
              </View>
              <TouchableOpacity onPress={() => openUrl(aff.urlTemplate)} style={styles.affBtn}>
                <Text style={styles.affBtnText}>{aff.ctaText}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Mandatory Store Compliance Disclaimer */}
      <View style={styles.disclaimerBox}>
        <Text style={styles.disclaimerText}>{report.disclaimer}</Text>
        <View style={styles.linksRow}>
          {report.sourceAttribution.map((src) => (
            <TouchableOpacity key={src.name} onPress={() => Linking.openURL(src.url).catch(() => {})}>
              <Text style={styles.sourceLink}>Source: {src.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 36, maxWidth: 680, width: '100%', alignSelf: 'center' },
  emptyWrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  emptyTitle: { color: colors.text, fontSize: 19, fontWeight: '800', marginBottom: 8 },
  emptySub: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 18,
    maxWidth: 320,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  carTitle: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 2 },
  metaLine: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  sourceBadge: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sourceBadgeText: { color: colors.textMuted, fontSize: 10, fontWeight: '800' },
  actionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  actionTop: { marginBottom: 12 },
  kLabel: { color: colors.textMuted, fontSize: 12 },
  kValue: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 2 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#061424', fontSize: 14, fontWeight: '800' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 12 },
  flagRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceAlt,
  },
  sevDot: { width: 10, height: 10, borderRadius: 99, marginTop: 5 },
  flagTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  flagDesc: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 3 },
  flagCost: { color: colors.warning, fontSize: 12, fontWeight: '700', marginTop: 4 },
  subItem: {
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceAlt,
  },
  compHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  subItemTitle: { color: colors.text, fontSize: 13, fontWeight: '700', flex: 1 },
  compCount: { color: colors.orange, fontSize: 11, fontWeight: '800' },
  subItemText: { color: colors.textMuted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  tipText: { color: colors.textMuted, fontSize: 13, lineHeight: 20, marginBottom: 6 },
  affRow: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    gap: 8,
  },
  affBadge: { color: colors.success, fontSize: 10, fontWeight: '800', marginBottom: 2 },
  affTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  affSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  affBtn: {
    backgroundColor: colors.success,
    borderRadius: 9,
    paddingVertical: 9,
    alignItems: 'center',
    marginTop: 4,
  },
  affBtnText: { color: '#052E16', fontSize: 13, fontWeight: '800' },
  disclaimerBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#0D1424',
    borderWidth: 1,
    borderColor: colors.border,
  },
  disclaimerText: { color: colors.textDim, fontSize: 11, lineHeight: 16 },
  linksRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  sourceLink: { color: colors.primary, fontSize: 11, fontWeight: '600' },
});
