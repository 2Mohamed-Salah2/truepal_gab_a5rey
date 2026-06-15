import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
} from 'react-native';
import { Colors, Typography, Radius, Spacing, Shadows } from '../theme/Theme';

interface PressableButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export default function PressableButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  style,
  textStyle,
  leftIcon,
  rightIcon,
}: PressableButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const containerStyle = [
    styles.base,
    styles[variant],
    styles[`size_${size}`],
    fullWidth && styles.fullWidth,
    disabled && styles.disabled,
    variant !== 'ghost' && variant !== 'outline' && Shadows.button,
    style,
  ];

  const labelStyle = [
    styles.label,
    styles[`label_${variant}`],
    styles[`labelSize_${size}`],
    textStyle,
  ];

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={containerStyle}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={disabled || loading}
        activeOpacity={1}
      >
        {leftIcon}
        {loading ? (
          <ActivityIndicator color={variant === 'primary' ? '#fff' : Colors.primary} size="small" />
        ) : (
          <Text style={labelStyle}>{title}</Text>
        )}
        {rightIcon}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Radius.full,
  },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.5 },

  // Variants
  primary: { backgroundColor: Colors.primary },
  secondary: { backgroundColor: Colors.secondary },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: Colors.usedRed },

  // Sizes
  size_sm: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  size_md: { paddingHorizontal: Spacing['2xl'], paddingVertical: Spacing.md + 2 },
  size_lg: { paddingHorizontal: Spacing['3xl'], paddingVertical: Spacing.lg },

  // Label base
  label: { fontWeight: Typography.weight.bold },

  // Label variants
  label_primary:   { color: Colors.white },
  label_secondary: { color: Colors.white },
  label_outline:   { color: Colors.primary },
  label_ghost:     { color: Colors.primary },
  label_danger:    { color: Colors.white },

  // Label sizes
  labelSize_sm:   { fontSize: Typography.size.sm },
  labelSize_md:   { fontSize: Typography.size.base },
  labelSize_lg:   { fontSize: Typography.size.md },
});
