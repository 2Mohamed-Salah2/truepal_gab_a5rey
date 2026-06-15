import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Radius, Spacing, Shadows } from '../theme/Theme';

interface CoinBadgeProps {
  amount: number;
  size?: 'sm' | 'md' | 'lg';
}

export default function CoinBadge({ amount, size = 'md' }: CoinBadgeProps) {
  return (
    <View style={[styles.badge, styles[size]]}>
      <Text style={[styles.coin, styles[`coinSize_${size}`]]}>🪙</Text>
      <Text style={[styles.amount, styles[`amountSize_${size}`]]}>{amount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: Radius.full,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.gold,
    ...Shadows.card,
  },
  sm: { paddingHorizontal: 8,  paddingVertical: 3  },
  md: { paddingHorizontal: 12, paddingVertical: 5  },
  lg: { paddingHorizontal: 16, paddingVertical: 8  },

  coin: {},
  coinSize_sm: { fontSize: 12 },
  coinSize_md: { fontSize: 14 },
  coinSize_lg: { fontSize: 18 },

  amount: { fontWeight: Typography.weight.bold, color: '#92400E' },
  amountSize_sm: { fontSize: Typography.size.xs   },
  amountSize_md: { fontSize: Typography.size.sm   },
  amountSize_lg: { fontSize: Typography.size.base },
});
