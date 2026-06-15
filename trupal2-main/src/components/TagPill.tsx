import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Radius, Spacing } from '../theme/Theme';

interface TagPillProps {
  label: string;
  color?: string;
  textColor?: string;
  small?: boolean;
}

export default function TagPill({ label, color = Colors.tagScience, textColor, small = false }: TagPillProps) {
  // Auto-determine text color based on background lightness
  const finalTextColor = textColor ?? Colors.textPrimary;

  return (
    <View style={[styles.pill, small && styles.small, { backgroundColor: color }]}>
      <Text style={[styles.label, small && styles.labelSmall, { color: finalTextColor }]}>{label}</Text>
    </View>
  );
}

export function DifficultyTag({ difficulty }: { difficulty: 'Easy' | 'Med' | 'Hard' }) {
  const map = {
    Easy: { color: Colors.tagEasy,  label: 'Easy' },
    Med:  { color: Colors.tagMed,   label: 'Med'  },
    Hard: { color: Colors.tagHard,  label: 'Hard' },
  };
  const cfg = map[difficulty];
  return <TagPill label={cfg.label} color={cfg.color} />;
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    alignSelf: 'flex-start',
  },
  small: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  label: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
  },
  labelSmall: {
    fontSize: Typography.size.xs,
  },
});
