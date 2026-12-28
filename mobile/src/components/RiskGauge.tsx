import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RiskAnalysis } from '@carcheck/shared';
import { colors, riskColor } from '../theme';

interface Props {
  risk: RiskAnalysis;
}

export function RiskGauge({ risk }: Props) {
  const accent = riskColor(risk.score);
  const pct = Math.max(4, Math.min(100, risk.score));

  return (
    <View style={[styles.card, { borderColor: accent }]}>
      <View style={styles.topRow}>
        <View style={[styles.badge, { backgroundColor: accent }]}>
          <Text style={styles.scoreNum}>{risk.score}</Text>
          <Text style={styles.scoreOutOf}>/100</Text>
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.levelText, { color: accent }]}>
            {risk.level.replace('_', ' ')}
          </Text>
          <Text style={styles.headline}>{risk.headline}</Text>
        </View>
      </View>

      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: accent }]} />
      </View>

      <View style={styles.scaleRow}>
        <Text style={styles.scaleLabel}>0 Low Risk</Text>
        <Text style={styles.scaleLabel}>50 Caution</Text>
        <Text style={styles.scaleLabel}>100 Walk Away</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
  },
  badge: {
    width: 72,
    height: 72,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNum: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 30,
  },
  scoreOutOf: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '700',
  },
  textWrap: {
    flex: 1,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  headline: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  barTrack: {
    height: 8,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 99,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  scaleLabel: {
    color: colors.textDim,
    fontSize: 11,
  },
});
