import React, { ReactNode } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Radius, Spacing, Shadows } from '../theme/Theme';

interface CardProps {
  children: ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'lavender' | 'plum' | 'used';
  padding?: number;
}

export default function Card({ children, style, variant = 'default', padding }: CardProps) {
  return (
    <View
      style={[
        styles.base,
        styles[variant],
        padding !== undefined && { padding },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: Colors.cardBg,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  default: {
    backgroundColor: Colors.cardBg,
  },
  lavender: {
    backgroundColor: '#EDE0FF',
  },
  plum: {
    backgroundColor: Colors.primary,
  },
  used: {
    backgroundColor: Colors.cardBg,
    borderWidth: 2,
    borderColor: Colors.usedRed,
  },
});
