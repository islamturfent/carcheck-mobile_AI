import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { EntitlementStatus, formatCurrency, InspectionRecord } from '@carcheck/shared';
import { getBuyerReportUrl } from '../services/api';
import { PrivacySdkStatus } from '../services/monetizationSdk';
import { PurchasesSdkStatus } from '../services/purchasesSdk';
import { colors, riskColor } from '../theme';

interface Props {
  inspections: InspectionRecord[];
  entitlements: EntitlementStatus | null;
  privacyStatus: PrivacySdkStatus | null;
  purchasesStatus: PurchasesSdkStatus | null;
  onDelete: (id: string) => void;
  onOpenUpsell: (reason?: string) => void;
}

export function CompareScreen({
  inspections,
  entitlements,
  privacyStatus,
  purchasesStatus,
  onDelete,
  onOpenUpsell,
}: Props) {
  const bestPickId =
    inspections.length > 1
      ? [...inspections].sort(
          (a, b) =>
            a.riskScore +
            a.negotiation.majorCount * 12 -
            (b.riskScore + b.negotiation.majorCount * 12)
        )[0]?.id
      : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>SAVED CARS & ACCOUNT</Text>
      <Text style={styles.heading}>Compare Inspected Cars</Text>

      {/* Pass Status Card */}
      <View style={styles.passStatusCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.passTitle}>
            {entitlements?.hasActivePass ? '7-Day Hunting Pass Active' : 'Free Plan (Ad-Supported)'}
          </Text>
          <Text style={styles.passSub}>
            {entitlements?.hasActivePass && entitlements.passExpiresAt
              ? `Unlimited lookups & zero ads until ${new Date(
                  entitlements.passExpiresAt
                ).toLocaleDateString('en-US')}`
              : `${entitlements?.dailyFreeRemaining ?? 0} daily free + ${
                  entitlements?.rewardedCredits ?? 0
                } rewarded credits`}
          </Text>
        </View>
        {!entitlements?.hasActivePass && (
          <TouchableOpacity
            onPress={() => onOpenUpsell('Upgrade to Unlimited 7-Day Pass')}
            style={styles.upgradeBtn}
          >
            <Text style={styles.upgradeBtnText}>7-Day Pass</Text>
          </TouchableOpacity>
        )}
      </View>

      {inspections.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No Saved Inspections Yet</Text>
          <Text style={styles.emptySub}>
            After checking a car's VIN or UK plate, complete the 40-point checklist and tap "Save
            Car" to compare vehicles side-by-side here.
          </Text>
        </View>
      ) : (
        inspections.map((item) => {
          const accent = riskColor(item.riskScore);
          const isBest = item.id === bestPickId && !item.negotiation.walkAwayRecommended;

          return (
            <View key={item.id} style={[styles.carCard, isBest && styles.bestCard]}>
              <View style={styles.carTop}>
                <View style={{ flex: 1 }}>
                  {isBest && <Text style={styles.bestTag}>★ LOWEST RISK PICK</Text>}
                  <Text style={styles.carName}>{item.vehicleLabel}</Text>
                  <Text style={styles.carId}>
                    {item.region} • {item.identifier}
                  </Text>
                </View>
                <View style={[styles.scoreBadge, { backgroundColor: accent }]}>
                  <Text style={styles.scoreText}>{item.riskScore}</Text>
                  <Text style={styles.scoreSub}>RISK</Text>
                </View>
              </View>

              <View style={styles.kpiRow}>
                <View style={styles.kpi}>
                  <Text style={styles.kpiLabel}>Asking</Text>
                  <Text style={styles.kpiVal}>
                    {formatCurrency(item.askingPrice, item.currency)}
                  </Text>
                </View>
                <View style={styles.kpi}>
                  <Text style={styles.kpiLabel}>Defects</Text>
                  <Text style={[styles.kpiVal, { color: colors.warning }]}>
                    {item.negotiation.minorCount}M / {item.negotiation.majorCount} Maj
                  </Text>
                </View>
                <View style={styles.kpi}>
                  <Text style={styles.kpiLabel}>Fair Offer</Text>
                  <Text style={[styles.kpiVal, { color: colors.success }]}>
                    {formatCurrency(item.negotiation.suggestedOffer, item.currency)}
                  </Text>
                </View>
              </View>

              {item.negotiation.walkAwayRecommended && (
                <Text style={styles.walkNote}>⚠ Walk Away: {item.negotiation.walkAwayReason}</Text>
              )}

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={() => Linking.openURL(getBuyerReportUrl(item.id)).catch(() => {})}
                  style={styles.reportBtn}
                >
                  <Text style={styles.reportBtnText}>Open Negotiation PDF</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => onDelete(item.id)} style={styles.delBtn}>
                  <Text style={styles.delBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      {/* Privacy & Compliance Info */}
      <View style={styles.complianceBox}>
        <Text style={styles.complianceTitle}>Monetization & Privacy SDK Status</Text>
        <Text style={styles.complianceText}>
          • Runtime Mode: {privacyStatus?.runtimeMode || 'Checking...'}{'\n'}
          • iOS ATT Permission: {privacyStatus?.attStatus || 'Pending'}{'\n'}
          • EU/UK GDPR Google UMP: {privacyStatus?.umpConsentStatus || 'Pending'}{'\n'}
          • RevenueCat IAP Engine: {purchasesStatus?.mode || 'Checking...'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 36, maxWidth: 680, width: '100%', alignSelf: 'center' },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heading: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 2, marginBottom: 14 },
  passStatusCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  passTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  passSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  upgradeBtn: {
    backgroundColor: colors.success,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  upgradeBtnText: { color: '#052E16', fontSize: 12, fontWeight: '800' },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  emptySub: { color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  carCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  bestCard: { borderColor: colors.success, borderWidth: 1.5 },
  carTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 12 },
  bestTag: { color: colors.success, fontSize: 10, fontWeight: '800', marginBottom: 3 },
  carName: { color: colors.text, fontSize: 16, fontWeight: '800' },
  carId: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  scoreBadge: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  scoreSub: { color: 'rgba(255,255,255,0.85)', fontSize: 9, fontWeight: '800' },
  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  kpi: { flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: 10, padding: 9 },
  kpiLabel: { color: colors.textDim, fontSize: 10, fontWeight: '700' },
  kpiVal: { color: colors.text, fontSize: 13, fontWeight: '800', marginTop: 2 },
  walkNote: { color: '#FCA5A5', fontSize: 11, fontWeight: '700', marginBottom: 10 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  reportBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 9,
    paddingVertical: 9,
    alignItems: 'center',
  },
  reportBtnText: { color: '#061424', fontSize: 12, fontWeight: '800' },
  delBtn: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center',
  },
  delBtnText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  complianceBox: {
    backgroundColor: '#0D1424',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 6,
  },
  complianceTitle: { color: colors.textMuted, fontSize: 12, fontWeight: '800', marginBottom: 4 },
  complianceText: { color: colors.textDim, fontSize: 11, lineHeight: 18 },
});
