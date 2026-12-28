import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MonetizationConfig } from '@carcheck/shared';
import { getGoogleMobileAdsModule } from '../services/monetizationSdk';
import { colors } from '../theme';

interface Props {
  adsRemoved: boolean;
  config: MonetizationConfig | null;
  onPressRemoveAds: () => void;
}

/**
 * Adaptive AdMob Banner slot.
 * Automatically hides when the user holds an active 7-Day Hunting Pass.
 * Renders real native BannerAd in EAS builds and a safe preview slot in Expo Go / Web.
 */
export function AdBannerSlot({ adsRemoved, config, onPressRemoveAds }: Props) {
  if (adsRemoved) return null;

  const unitId =
    Platform.OS === 'ios'
      ? config?.admob.iosBannerUnitId || 'ca-app-pub-3940256099942544/2934735716'
      : config?.admob.androidBannerUnitId || 'ca-app-pub-3940256099942544/6300978111';

  const gma = getGoogleMobileAdsModule();
  if (gma?.BannerAd && gma?.BannerAdSize) {
    const NativeBanner = gma.BannerAd;
    return (
      <View style={styles.nativeWrap}>
        <NativeBanner
          unitId={unitId}
          size={gma.BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          requestOptions={{
            keywords: ['used cars', 'auto insurance', 'car finance', 'car history'],
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={styles.adPill}>
          <Text style={styles.adPillText}>AD</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            AdMob Adaptive Banner ({config?.admob.usingTestIds ? 'Google Test ID' : 'Live'})
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            Auto & Insurance High-eCPM Slot • {unitId}
          </Text>
        </View>
      </View>
      <TouchableOpacity onPress={onPressRemoveAds} style={styles.removeBtn}>
        <Text style={styles.removeBtnText}>No Ads</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  nativeWrap: {
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  container: {
    backgroundColor: '#0F172A',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  adPill: {
    backgroundColor: colors.warning,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  adPillText: {
    color: '#0B1120',
    fontSize: 10,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  meta: {
    color: colors.textDim,
    fontSize: 10,
    marginTop: 1,
  },
  removeBtn: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  removeBtnText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
});
