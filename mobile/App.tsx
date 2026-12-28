import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  EntitlementStatus,
  InspectionRecord,
  MonetizationConfig,
  Region,
  VehicleReport,
} from '@carcheck/shared';
import { AdBannerSlot } from './src/components/AdBannerSlot';
import { RewardedAdModal } from './src/components/RewardedAdModal';
import { ChecklistScreen } from './src/screens/ChecklistScreen';
import { CompareScreen } from './src/screens/CompareScreen';
import { ReportScreen } from './src/screens/ReportScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import {
  activateDevHuntingPass,
  ApiError,
  claimRewardedAdCredit,
  deleteInspection,
  fetchEntitlements,
  fetchMonetizationConfig,
  getOrCreateDeviceId,
  listInspections,
  lookupVehicle,
} from './src/services/api';
import { initializePrivacyAndAds, PrivacySdkStatus } from './src/services/monetizationSdk';
import {
  initializeRevenueCat,
  purchaseNativeHuntingPass,
  PurchasesSdkStatus,
} from './src/services/purchasesSdk';
import { colors } from './src/theme';

type TabKey = 'SEARCH' | 'REPORT' | 'CHECKLIST' | 'COMPARE';

export default function App() {
  const [tab, setTab] = useState<TabKey>('SEARCH');
  const [entitlements, setEntitlements] = useState<EntitlementStatus | null>(null);
  const [monetizationConfig, setMonetizationConfig] = useState<MonetizationConfig | null>(null);
  const [activeReport, setActiveReport] = useState<VehicleReport | null>(null);
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [upsellVisible, setUpsellVisible] = useState(false);
  const [upsellReason, setUpsellReason] = useState<string | undefined>(undefined);
  const [privacyStatus, setPrivacyStatus] = useState<PrivacySdkStatus | null>(null);
  const [purchasesStatus, setPurchasesStatus] = useState<PurchasesSdkStatus | null>(null);

  const bootstrap = useCallback(async () => {
    try {
      const deviceId = await getOrCreateDeviceId();
      const [priv, rc] = await Promise.all([
        initializePrivacyAndAds(),
        initializeRevenueCat(deviceId),
      ]);
      setPrivacyStatus(priv);
      setPurchasesStatus(rc);

      const [ent, cfg, saved] = await Promise.all([
        fetchEntitlements(),
        fetchMonetizationConfig(),
        listInspections(),
      ]);
      setEntitlements(ent);
      setMonetizationConfig(cfg);
      setInspections(saved);
    } catch {
      // Backend might still be starting
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const handleLookup = async (region: Region, identifier: string) => {
    setLoading(true);
    setSearchError(null);
    try {
      const res = await lookupVehicle(region, identifier);
      setActiveReport(res.report);
      setEntitlements(res.entitlements);
      setTab('REPORT');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'QUOTA_EXCEEDED') {
        if (err.entitlements) setEntitlements(err.entitlements);
        setUpsellReason('Daily Free Lookup Limit Reached');
        setUpsellVisible(true);
      } else {
        setSearchError(
          err instanceof Error
            ? err.message
            : 'Could not connect to CarCheck backend (is port 4000 running?).'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRewardCompleted = useCallback(async () => {
    const res = await claimRewardedAdCredit();
    setEntitlements(res.entitlements);
  }, []);

  const handlePurchasePass = useCallback(async () => {
    const productId = monetizationConfig?.pass.productId || 'carcheck_hunting_pass_7d';
    const purchasedNatively = await purchaseNativeHuntingPass(productId);
    if (purchasedNatively) {
      const ent = await fetchEntitlements();
      setEntitlements(ent);
      return;
    }
    const res = await activateDevHuntingPass();
    setEntitlements(res.entitlements);
  }, [monetizationConfig?.pass.productId]);

  const handleInspectionSaved = (record: InspectionRecord) => {
    setInspections((prev) => [record, ...prev.filter((i) => i.id !== record.id)]);
  };

  const handleDeleteInspection = async (id: string) => {
    await deleteInspection(id).catch(() => {});
    setInspections((prev) => prev.filter((i) => i.id !== id));
  };

  const openUpsell = (reason?: string) => {
    setUpsellReason(reason);
    setUpsellVisible(true);
  };

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />

      <View style={styles.body}>
        {tab === 'SEARCH' && (
          <SearchScreen
            entitlements={entitlements}
            loading={loading}
            error={searchError}
            onLookup={handleLookup}
            onOpenUpsell={openUpsell}
          />
        )}
        {tab === 'REPORT' && (
          <ReportScreen
            report={activeReport}
            monetizationConfig={monetizationConfig}
            onStartInspection={() => setTab('CHECKLIST')}
            onGoSearch={() => setTab('SEARCH')}
          />
        )}
        {tab === 'CHECKLIST' && (
          <ChecklistScreen
            report={activeReport}
            onSaved={handleInspectionSaved}
            onGoSearch={() => setTab('SEARCH')}
          />
        )}
        {tab === 'COMPARE' && (
          <CompareScreen
            inspections={inspections}
            entitlements={entitlements}
            privacyStatus={privacyStatus}
            purchasesStatus={purchasesStatus}
            onDelete={handleDeleteInspection}
            onOpenUpsell={openUpsell}
          />
        )}
      </View>

      {/* AdMob Adaptive Banner (auto-hidden when 7-Day Pass is active) */}
      <AdBannerSlot
        adsRemoved={Boolean(entitlements?.adsRemoved)}
        config={monetizationConfig}
        onPressRemoveAds={() => openUpsell('Remove All Ads with 7-Day Pass')}
      />

      {/* Bottom Tab Navigation */}
      <View style={styles.tabBar}>
        {(
          [
            { key: 'SEARCH', label: 'Search' },
            { key: 'REPORT', label: 'Risk Report' },
            { key: 'CHECKLIST', label: 'Checklist (40)' },
            { key: 'COMPARE', label: `Compare (${inspections.length})` },
          ] as { key: TabKey; label: string }[]
        ).map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <RewardedAdModal
        visible={upsellVisible}
        reason={upsellReason}
        config={monetizationConfig}
        onClose={() => setUpsellVisible(false)}
        onRewardCompleted={handleRewardCompleted}
        onPurchasePass={handlePurchasePass}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
  },
  tabText: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: colors.primary,
  },
});
