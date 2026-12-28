export const colors = {
  bg: '#0B1120',
  surface: '#111827',
  surfaceAlt: '#1E293B',
  border: '#273449',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  primary: '#38BDF8',
  primaryDark: '#0284C7',
  success: '#10B981',
  successBg: 'rgba(16, 185, 129, 0.14)',
  warning: '#F59E0B',
  warningBg: 'rgba(245, 158, 11, 0.15)',
  danger: '#EF4444',
  dangerBg: 'rgba(239, 68, 68, 0.16)',
  orange: '#F97316',
  orangeBg: 'rgba(249, 115, 22, 0.16)',
};

export function riskColor(score: number): string {
  if (score >= 75) return colors.danger;
  if (score >= 50) return colors.orange;
  if (score >= 25) return colors.warning;
  return colors.success;
}
