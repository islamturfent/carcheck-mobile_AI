import React, { useMemo, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  calculateNegotiationSummary,
  CHECKLIST_CATEGORY_LABELS,
  ChecklistCategory,
  CheckStatus,
  formatCurrency,
  INSPECTION_CHECKLIST,
  InspectionRecord,
  VehicleReport,
} from '@carcheck/shared';
import { getBuyerReportUrl, saveInspection } from '../services/api';
import { colors } from '../theme';

interface Props {
  report: VehicleReport | null;
  onSaved: (record: InspectionRecord) => void;
  onGoSearch: () => void;
}

const CATEGORIES: ChecklistCategory[] = [
  'EXTERIOR',
  'ENGINE',
  'CHASSIS_TIRES',
  'INTERIOR',
  'TEST_DRIVE',
  'DOCUMENTS',
];

export function ChecklistScreen({ report, onSaved, onGoSearch }: Props) {
  const [askingPriceText, setAskingPriceText] = useState(report?.region === 'UK' ? '9500' : '14500');
  const [checklistState, setChecklistState] = useState<Record<string, CheckStatus>>({});
  const [notes, setNotes] = useState('');
  const [activeCategory, setActiveCategory] = useState<ChecklistCategory>('EXTERIOR');
  const [saving, setSaving] = useState(false);
  const [savedRecord, setSavedRecord] = useState<InspectionRecord | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const currency = report?.region === 'UK' ? 'GBP' : 'USD';
  const askingPrice = Number(askingPriceText.replace(/[^0-9.]/g, '')) || 0;

  const negotiation = useMemo(
    () =>
      calculateNegotiationSummary({
        askingPrice,
        currency,
        checklistState,
        risk: report?.risk,
      }),
    [askingPrice, currency, checklistState, report?.risk]
  );

  if (!report) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyTitle}>Select a Vehicle First</Text>
        <Text style={styles.emptySub}>
          Search a US VIN or UK plate to link your 40-point physical inspection and negotiation
          calculator.
        </Text>
        <TouchableOpacity onPress={onGoSearch} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Search a Vehicle</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const itemsInCategory = INSPECTION_CHECKLIST.filter((i) => i.category === activeCategory);
  const vehicleLabel =
    `${report.specs.year ?? ''} ${report.specs.make} ${report.specs.model}`.trim();

  const setStatus = (id: string, status: CheckStatus) => {
    setChecklistState((prev) => ({
      ...prev,
      [id]: prev[id] === status ? 'UNCHECKED' : status,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const rec = await saveInspection({
        id: savedRecord?.lookupId === report.lookupId ? savedRecord.id : undefined,
        lookupId: report.lookupId,
        region: report.region,
        identifier: report.identifier,
        vehicleLabel,
        askingPrice,
        checklistState,
        notes,
      });
      setSavedRecord(rec);
      onSaved(rec);
      setSaveMsg('Inspection saved! Ready to compare or export PDF.');
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Failed to save inspection');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>40-POINT BUYER CHECKLIST</Text>
        <Text style={styles.title}>{vehicleLabel}</Text>

        {/* Asking Price Input */}
        <View style={styles.priceCard}>
          <Text style={styles.label}>Seller Asking Price ({currency})</Text>
          <View style={styles.priceInputWrap}>
            <Text style={styles.currencyPrefix}>{currency === 'GBP' ? '£' : '$'}</Text>
            <TextInput
              value={askingPriceText}
              onChangeText={setAskingPriceText}
              keyboardType="numeric"
              style={styles.priceInput}
              placeholder="12000"
              placeholderTextColor={colors.textDim}
            />
          </View>
          <Text style={styles.progressText}>
            Checked {negotiation.checkedCount}/{negotiation.totalItems} items •{' '}
            {negotiation.minorCount} Minor • {negotiation.majorCount} Major
          </Text>
        </View>

        {/* Category Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catRow}>
          {CATEGORIES.map((cat) => {
            const active = cat === activeCategory;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[styles.catPill, active && styles.catPillActive]}
              >
                <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                  {CHECKLIST_CATEGORY_LABELS[cat]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Checklist Items */}
        {itemsInCategory.map((item) => {
          const st = checklistState[item.id] ?? 'UNCHECKED';
          const minorCost = currency === 'GBP' ? item.minorCostGbp : item.minorCostUsd;
          const majorCost = currency === 'GBP' ? item.majorCostGbp : item.majorCostUsd;

          return (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                {item.safetyCritical ? (
                  <Text style={styles.safetyTag}>SAFETY</Text>
                ) : null}
              </View>
              <Text style={styles.itemHint}>{item.hint}</Text>

              <View style={styles.statusRow}>
                <TouchableOpacity
                  onPress={() => setStatus(item.id, 'PASS')}
                  style={[styles.stBtn, st === 'PASS' && styles.stPass]}
                >
                  <Text style={[styles.stText, st === 'PASS' && styles.stPassText]}>Pass</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setStatus(item.id, 'MINOR')}
                  style={[styles.stBtn, st === 'MINOR' && styles.stMinor]}
                >
                  <Text style={[styles.stText, st === 'MINOR' && styles.stMinorText]}>
                    Minor (-{formatCurrency(minorCost, currency)})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setStatus(item.id, 'MAJOR')}
                  style={[styles.stBtn, st === 'MAJOR' && styles.stMajor]}
                >
                  <Text style={[styles.stText, st === 'MAJOR' && styles.stMajorText]}>
                    Major (-{formatCurrency(majorCost, currency)})
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* Notes */}
        <View style={styles.notesCard}>
          <Text style={styles.label}>Buyer Inspection Notes</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            placeholder="e.g. Seller only has 1 key, front tires near wear bars, test drive pulled left..."
            placeholderTextColor={colors.textDim}
            style={styles.notesInput}
          />
        </View>

        {saveMsg ? <Text style={styles.saveMsg}>{saveMsg}</Text> : null}
      </ScrollView>

      {/* Sticky Live Negotiation Calculator Bar */}
      <View style={styles.stickyFooter}>
        {negotiation.walkAwayRecommended && (
          <View style={styles.walkAwayBanner}>
            <Text style={styles.walkAwayText}>
              WALK AWAY ALERT: {negotiation.walkAwayReason}
            </Text>
          </View>
        )}

        <View style={styles.offerRow}>
          <View>
            <Text style={styles.offerLabel}>Suggested Counter-Offer</Text>
            <Text style={styles.offerPrice}>
              {formatCurrency(negotiation.suggestedOffer, currency)}
            </Text>
            <Text style={styles.deductSub}>
              -{formatCurrency(negotiation.totalRecommendedDeduction, currency)} total leverage
            </Text>
          </View>

          <View style={styles.footerActions}>
            <TouchableOpacity disabled={saving} onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Car'}</Text>
            </TouchableOpacity>

            {savedRecord && (
              <TouchableOpacity
                onPress={() => Linking.openURL(getBuyerReportUrl(savedRecord.id)).catch(() => {})}
                style={styles.pdfBtn}
              >
                <Text style={styles.pdfBtnText}>PDF Report</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, maxWidth: 680, width: '100%', alignSelf: 'center' },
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
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  primaryBtnText: { color: '#061424', fontSize: 14, fontWeight: '800' },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 2, marginBottom: 12 },
  priceCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  priceInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  currencyPrefix: { color: colors.primary, fontSize: 18, fontWeight: '800', marginRight: 6 },
  priceInput: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '800', paddingVertical: 10 },
  progressText: { color: colors.textDim, fontSize: 11, marginTop: 8 },
  catRow: { marginBottom: 14, flexGrow: 0 },
  catPill: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 99,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
  },
  catPillActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: colors.primary,
  },
  catPillText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  catPillTextActive: { color: colors.primary },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { color: colors.text, fontSize: 14, fontWeight: '700', flex: 1 },
  safetyTag: {
    backgroundColor: colors.dangerBg,
    color: '#FCA5A5',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  itemHint: { color: colors.textMuted, fontSize: 12, lineHeight: 17, marginTop: 4, marginBottom: 10 },
  statusRow: { flexDirection: 'row', gap: 6 },
  stBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  stText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  stPass: { backgroundColor: colors.successBg, borderColor: colors.success },
  stPassText: { color: colors.success },
  stMinor: { backgroundColor: colors.warningBg, borderColor: colors.warning },
  stMinorText: { color: colors.warning },
  stMajor: { backgroundColor: colors.dangerBg, borderColor: colors.danger },
  stMajorText: { color: '#FCA5A5' },
  notesCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 6,
  },
  notesInput: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.text,
    padding: 10,
    minHeight: 74,
    textAlignVertical: 'top',
    fontSize: 13,
  },
  saveMsg: {
    color: colors.success,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 10,
  },
  stickyFooter: {
    backgroundColor: '#0F172A',
    borderTopWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  walkAwayBanner: {
    backgroundColor: colors.dangerBg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  walkAwayText: { color: '#FCA5A5', fontSize: 11, fontWeight: '800' },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  offerLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  offerPrice: { color: colors.success, fontSize: 22, fontWeight: '800' },
  deductSub: { color: colors.textDim, fontSize: 11 },
  footerActions: { flexDirection: 'row', gap: 8 },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  saveBtnText: { color: '#061424', fontSize: 13, fontWeight: '800' },
  pdfBtn: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.success,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  pdfBtnText: { color: colors.success, fontSize: 13, fontWeight: '800' },
});
