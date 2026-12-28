import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MileagePoint } from '@carcheck/shared';
import { colors } from '../theme';

interface Props {
  points: MileagePoint[];
}

export function MileageTimeline({ points }: Props) {
  if (points.length === 0) return null;
  const maxMileage = Math.max(...points.map((p) => p.mileage), 1);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Official Mileage Timeline</Text>
      <Text style={styles.subtitle}>
        Year-by-year odometer readings checked for rollback (clocking) anomalies
      </Text>

      {points.map((pt, idx) => {
        const widthPct = Math.max(10, Math.round((pt.mileage / maxMileage) * 100));
        const isRollback = pt.anomaly === 'ROLLBACK';
        const barColor = isRollback
          ? colors.danger
          : pt.testResult === 'FAILED'
            ? colors.orange
            : colors.primary;

        return (
          <View key={`${pt.date}-${idx}`} style={styles.row}>
            <View style={styles.rowHeader}>
              <Text style={styles.dateText}>{pt.date}</Text>
              <View style={styles.rightBadges}>
                {isRollback && (
                  <View style={styles.rollbackTag}>
                    <Text style={styles.rollbackTagText}>ROLLBACK DETECTED</Text>
                  </View>
                )}
                <Text style={[styles.resultTag, pt.testResult === 'FAILED' && styles.failTag]}>
                  {pt.testResult}
                </Text>
                <Text style={styles.mileageText}>
                  {pt.mileage.toLocaleString('en-US')} {pt.unit}
                </Text>
              </View>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${widthPct}%`, backgroundColor: barColor }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
    marginBottom: 14,
  },
  row: {
    marginBottom: 12,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
    flexWrap: 'wrap',
    gap: 6,
  },
  dateText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  rightBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rollbackTag: {
    backgroundColor: colors.danger,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  rollbackTagText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  resultTag: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '700',
  },
  failTag: {
    color: colors.orange,
  },
  mileageText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  track: {
    height: 7,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 99,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 99,
  },
});
