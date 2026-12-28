import React, { useEffect, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MonetizationConfig } from '@carcheck/shared';
import { showNativeRewardedAd } from '../services/monetizationSdk';
import { colors } from '../theme';

interface Props {
  visible: boolean;
  reason?: string;
  config: MonetizationConfig | null;
  onClose: () => void;
  onRewardCompleted: () => Promise<void>;
  onPurchasePass: () => Promise<void>;
}

export function RewardedAdModal({
  visible,
  reason,
  config,
  onClose,
  onRewardCompleted,
  onPurchasePass,
}: Props) {
  const [watchingSeconds, setWatchingSeconds] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (watchingSeconds === null) return;
    if (watchingSeconds <= 0) {
      setBusy(true);
      onRewardCompleted()
        .catch(() => {})
        .finally(() => {
          setBusy(false);
          setWatchingSeconds(null);
          onClose();
        });
      return;
    }
    const t = setTimeout(() => setWatchingSeconds((s) => (s !== null ? s - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [watchingSeconds, onRewardCompleted, onClose]);

  const handleWatchRewarded = async () => {
    const unitId =
      Platform.OS === 'ios'
        ? config?.admob.iosRewardedUnitId || 'ca-app-pub-3940256099942544/1712485313'
        : config?.admob.androidRewardedUnitId || 'ca-app-pub-3940256099942544/5224354917';

    setBusy(true);
    const nativeOutcome = await showNativeRewardedAd(unitId);
    setBusy(false);

    if (nativeOutcome === 'EARNED') {
      await onRewardCompleted();
      onClose();
      return;
    }
    if (nativeOutcome === 'DISMISSED') {
      return;
    }
    // Expo Go / Web preview fallback: 3-second simulated rewarded video
    setWatchingSeconds(3);
  };

  const handleBuyPass = async () => {
    setBusy(true);
    try {
      await onPurchasePass();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const pass = config?.pass;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.eyebrow}>UNLOCK MORE LOOKUPS</Text>
          <Text style={styles.title}>
            {reason || 'Daily Free Lookup Used'}
          </Text>
          <Text style={styles.desc}>
            Keep researching cars for free with a short rewarded ad, or unlock unlimited lookups for
            your whole car-hunting week.
          </Text>

          {/* Option 1: Rewarded Ad */}
          <TouchableOpacity
            disabled={watchingSeconds !== null || busy}
            onPress={handleWatchRewarded}
            style={styles.rewardBtn}
          >
            <Text style={styles.rewardBtnTitle}>
              {watchingSeconds !== null
                ? `Watching Rewarded Ad... (${watchingSeconds}s)`
                : 'Watch Short Video (+1 Free Lookup)'}
            </Text>
            <Text style={styles.rewardBtnSub}>
              AdMob Rewarded Video • Instant +1 vehicle credit
            </Text>
          </TouchableOpacity>

          {/* Option 2: 7-Day Pass (No Subscription Trap) */}
          <View style={styles.passCard}>
            <View style={styles.passHeader}>
              <Text style={styles.passTitle}>{pass?.title || '7-Day Car Hunting Pass'}</Text>
              <Text style={styles.passPrice}>
                {pass ? `${pass.priceUsd} / ${pass.priceGbp}` : '$6.99'}
              </Text>
            </View>
            {(
              pass?.benefits || [
                'Unlimited US VIN & UK Plate lookups for 7 days',
                'Zero ads & instant PDF negotiation reports',
                'One-time payment — NO auto-renewing subscription',
              ]
            ).map((b, i) => (
              <Text key={i} style={styles.benefit}>
                ✓ {b}
              </Text>
            ))}

            <TouchableOpacity disabled={busy} onPress={handleBuyPass} style={styles.passBtn}>
              <Text style={styles.passBtnText}>
                {busy ? 'Activating...' : 'Unlock 7-Day Pass (One-Time)'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity disabled={watchingSeconds !== null} onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>Not now</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.82)',
    justifyContent: 'center',
    padding: 18,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 6,
  },
  desc: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 16,
  },
  rewardBtn: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  rewardBtnTitle: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  rewardBtnSub: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 3,
  },
  passCard: {
    backgroundColor: '#0F1B2E',
    borderWidth: 1.5,
    borderColor: colors.success,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  passHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  passTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  passPrice: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '800',
  },
  benefit: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 4,
  },
  passBtn: {
    backgroundColor: colors.success,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 10,
  },
  passBtnText: {
    color: '#062016',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  closeBtn: {
    paddingVertical: 10,
  },
  closeText: {
    color: colors.textDim,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
