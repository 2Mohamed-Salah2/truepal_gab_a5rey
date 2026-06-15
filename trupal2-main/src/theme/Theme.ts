import { StyleSheet } from 'react-native';

// ─── Color Palette ────────────────────────────────────────────────────────────
export const Colors = {
  primary:    '#4B0082', // Deep Plum/Grape
  secondary:  '#8A2BE2', // Indigo/Muted Plum
  background: '#F3E8FF', // Pastel Lavender
  cardBg:     '#FFFFFF',
  textPrimary:   '#2E0854',
  textSecondary: '#6B5B95',

  // Accents
  tagScience:  '#D8B4FE',
  tagHistory:  '#FDA4AF',
  tagAnimals:  '#FEF3C7',
  tagMusic:    '#A7F3D0',
  tagEasy:     '#86EFAC',
  tagMed:      '#FDE047',
  tagHard:     '#FCA5A5',
  gold:        '#FBBF24',
  parentBubble:'#A7F3D0',
  childBubble: '#FFFDE7',
  aiBubble:    '#FFFDE7',

  // Utility
  white:      '#FFFFFF',
  black:      '#000000',
  gray100:    '#F5F5F5',
  gray200:    '#E5E5E5',
  gray400:    '#9CA3AF',
  gray600:    '#4B5563',
  usedRed:    '#EF4444',
  successGreen: '#22C55E',
  warningOrange: '#F97316',

  // Gradient stops
  gradientStart: '#EDE0FF',
  gradientEnd:   '#C4A8FF',

  // Nav
  navBg: '#FFFFFF',
  navActive: '#4B0082',
  navInactive: '#9CA3AF',
};

// ─── Typography ───────────────────────────────────────────────────────────────
export const Typography = {
  logoFont:   'serif' as const,   // Georgia fallback for TruePal wordmark
  bodyFont:   'System' as const,  // System rounded

  size: {
    xs:   11,
    sm:   13,
    base: 15,
    md:   17,
    lg:   20,
    xl:   24,
    '2xl': 28,
    '3xl': 34,
  },

  weight: {
    regular:   '400' as const,
    medium:    '500' as const,
    semibold:  '600' as const,
    bold:      '700' as const,
    extrabold: '800' as const,
  },

  lineHeight: {
    tight:   1.2,
    normal:  1.5,
    relaxed: 1.75,
  },
};

// ─── Shadows ──────────────────────────────────────────────────────────────────
export const Shadows = {
  card: {
    shadowColor:   '#4B0082',
    shadowOpacity: 0.05,
    shadowRadius:  24,
    shadowOffset:  { width: 0, height: 10 },
    elevation:     4,
  },
  button: {
    shadowColor:   '#4B0082',
    shadowOpacity: 0.15,
    shadowRadius:  16,
    shadowOffset:  { width: 0, height: 8 },
    elevation:     6,
  },
  modal: {
    shadowColor:   '#000',
    shadowOpacity: 0.1,
    shadowRadius:  30,
    shadowOffset:  { width: 0, height: -10 },
    elevation:     20,
  },
  hexNode: {
    shadowColor:   '#4B0082',
    shadowOpacity: 0.12,
    shadowRadius:  20,
    shadowOffset:  { width: 0, height: 10 },
    elevation:     8,
  },
  floatingNav: {
    shadowColor:   '#4B0082',
    shadowOpacity: 0.08,
    shadowRadius:  30,
    shadowOffset:  { width: 0, height: 10 },
    elevation:     12,
  },
};

// ─── Spacing ──────────────────────────────────────────────────────────────────
export const Spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 48,
};

// ─── Border Radius ────────────────────────────────────────────────────────────
export const Radius = {
  sm:   6,
  md:   10,
  lg:   16,
  xl:   20,
  '2xl': 28,
  full: 999,
};

// ─── Common Styles ────────────────────────────────────────────────────────────
export const CommonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  card: {
    backgroundColor: Colors.cardBg,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.medium,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: Typography.size.base,
    color: Colors.textPrimary,
  },
});
