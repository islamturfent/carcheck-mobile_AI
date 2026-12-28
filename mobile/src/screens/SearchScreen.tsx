import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { EntitlementStatus, Region, validateIdentifier } from '@carcheck/shared';
import { ScannerModal } from '../components/ScannerModal';
import { colors } from '../theme';

interface Props {
  entitlements: EntitlementStatus | null;
  loading: boolean;
  error: string | null;
  onLookup: (region: Region, identifier: string) => void;
  onOpenUpsell: (reason?: string) => void;
}

const SAMPLES: { label: string; region: Region; id: string; tag: string }[] = [
  { label: 'Live US Honda (NHTSA)', region: 'US', id: '1HGCM82633A004352', tag: 'LIVE API' },
  { label: 'US Risky CVT Sample', region: 'US', id: 'DEMO2RISKY0000002', tag: 'HIGH RISK' },
  { label: 'UK Clocked VW Golf', region: 'UK', id: 'CLOCK99', tag: 'ROLLBACK' },
  { label: 'UK Clean Mazda CX-5', region: 'UK', id: 'AB12CDE', tag: 'LOW RISK' },
];

export function SearchScreen({
  entitlements,
  loading,
  error,
  onLookup,
  onOpenUpsell,
}: Props) {
  const [region, setRegion] = useState<Region>('UK');
  const [identifier, setIdentifier] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const handleSubmit = () => {
    const check = validateIdentifier(region, identifier);
    if (!check.valid) {
      setLocalError(check.error || 'Invalid identifier');
      return;
    }
    setLocalError(null);
    onLookup(region, check.normalized);
  };

  const handleSample = (sampleRegion: Region, sampleId: string) => {
    setRegion(sampleRegion);
    setIdentifier(sampleId);
    setLocalError(null);
    onLookup(sampleRegion, sampleId);
  };

  const quotaLabel = entitlements?.hasActivePass
    ? '7-Day Hunting Pass Active (Unlimited)'
    : entitlements
      ? `${entitlements.totalLookupsAvailable} lookup${
          entitlements.totalLookupsAvailable === 1 ? '' : 's'
        } available today`
      : 'Connecting...';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.brand}>CARCHECK RISK ENGINE</Text>
        <Text style={styles.heading}>Avoid Lemons. Negotiate With Proof.</Text>
        <Text style={styles.sub}>
          Instant risk score from official US NHTSA & UK DVSA/DVLA data + 40-point inspection
          price negotiator.
        </Text>
      </View>

      {/* Quota Pill */}
      <TouchableOpacity
        onPress={() => onOpenUpsell('Get More Lookups or Remove Ads')}
        style={styles.quotaBar}
      >
        <View>
          <Text style={styles.quotaText}>{quotaLabel}</Text>
          <Text style={styles.quotaSub}>
            {entitlements?.hasActivePass
              ? 'Zero ads • All PDF reports unlocked'
              : 'Tap to watch a short ad (+1) or unlock 7-Day Pass'}
          </Text>
        </View>
        <Text style={styles.quotaAction}>{entitlements?.hasActivePass ? 'PRO' : '+ Credits'}</Text>
      </TouchableOpacity>

      {/* Main Search Card */}
      <View style={styles.card}>
        <Text style={styles.label}>Select Market</Text>
        <View style={styles.segment}>
          <TouchableOpacity
            onPress={() => {
              setRegion('UK');
              setLocalError(null);
            }}
            style={[styles.segBtn, region === 'UK' && styles.segBtnActive]}
          >
            <Text style={[styles.segText, region === 'UK' && styles.segTextActive]}>
              🇬🇧 UK Plate (MOT)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setRegion('US');
              setLocalError(null);
            }}
            style={[styles.segBtn, region === 'US' && styles.segBtnActive]}
          >
            <Text style={[styles.segText, region === 'US' && styles.segTextActive]}>
              🇺🇸 US VIN (NHTSA)
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.inputHeaderRow}>
          <Text style={styles.label}>
            {region === 'UK' ? 'UK Registration Number' : '17-Character US VIN'}
          </Text>
          <TouchableOpacity onPress={() => setScannerOpen(true)} style={styles.scanChip}>
            <Text style={styles.scanChipText}>📷 Scan Camera / OCR</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          value={identifier}
          onChangeText={(txt) => {
            setIdentifier(txt.toUpperCase());
            if (localError) setLocalError(null);
          }}
          placeholder={region === 'UK' ? 'e.g. AB12 CDE or CLOCK99' : 'e.g. 1HGCM82633A004352'}
          placeholderTextColor={colors.textDim}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={region === 'US' ? 17 : 10}
          style={styles.input}
          onSubmitEditing={handleSubmit}
        />

        {(localError || error) && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{localError || error}</Text>
          </View>
        )}

        <TouchableOpacity
          disabled={loading}
          onPress={handleSubmit}
          style={[styles.ctaBtn, loading && { opacity: 0.7 }]}
        >
          {loading ? (
            <ActivityIndicator color="#061424" />
          ) : (
            <Text style={styles.ctaText}>Analyze Vehicle Risk</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Quick Test Vehicles */}
      <Text style={styles.sectionTitle}>Quick Test Lookups</Text>
      <View style={styles.sampleGrid}>
        {SAMPLES.map((s) => (
          <TouchableOpacity
            key={s.id}
            disabled={loading}
            onPress={() => handleSample(s.region, s.id)}
            style={styles.sampleCard}
          >
            <View style={styles.sampleTop}>
              <Text style={styles.sampleRegion}>{s.region}</Text>
              <Text style={styles.sampleTag}>{s.tag}</Text>
            </View>
            <Text style={styles.sampleLabel}>{s.label}</Text>
            <Text style={styles.sampleId}>{s.id}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Value Props */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>Why buyers use CarCheck before paying $40+:</Text>
        <Text style={styles.infoItem}>• Detects UK odometer rollbacks & repeat rust advisories</Text>
        <Text style={styles.infoItem}>• Surfaces US NHTSA safety recalls & chronic powertrain complaints</Text>
        <Text style={styles.infoItem}>• 40-point checklist calculates your exact fair counter-offer</Text>
      </View>

      <ScannerModal
        visible={scannerOpen}
        region={region}
        onClose={() => setScannerOpen(false)}
        onDetected={(detected) => {
          setIdentifier(detected);
          setLocalError(null);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 36, maxWidth: 680, width: '100%', alignSelf: 'center' },
  hero: { marginBottom: 16 },
  brand: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  heading: { color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 4 },
  sub: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  quotaBar: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  quotaText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  quotaSub: { color: colors.textDim, fontSize: 11, marginTop: 2 },
  quotaAction: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '700', marginBottom: 8 },
  inputHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  scanChip: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  scanChipText: { color: colors.primary, fontSize: 11, fontWeight: '800' },
  segment: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  segBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: colors.primary,
  },
  segText: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  segTextActive: { color: colors.primary },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { color: '#FCA5A5', fontSize: 12, fontWeight: '600' },
  ctaBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: { color: '#061424', fontSize: 15, fontWeight: '800' },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 10 },
  sampleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  sampleCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sampleTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  sampleRegion: { color: colors.textDim, fontSize: 11, fontWeight: '800' },
  sampleTag: { color: colors.primary, fontSize: 10, fontWeight: '800' },
  sampleLabel: { color: colors.text, fontSize: 13, fontWeight: '700' },
  sampleId: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  infoBox: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoTitle: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  infoItem: { color: colors.textMuted, fontSize: 12, lineHeight: 20 },
});
