import { I18nManager, StyleSheet } from 'react-native';

/**
 * RTL-aware utility functions for React Native
 * Helps manage layout direction, spacing, alignment, and flexbox for both LTR and RTL
 */

// Check if app is in RTL mode
export const isRTL = (): boolean => I18nManager.isRTL;

/**
 * Get flex direction based on language
 * @param rtlDirection - The direction to use in RTL mode (default: 'row-reverse')
 * @param ltrDirection - The direction to use in LTR mode (default: 'row')
 */
export const getFlexDirection = (
  rtlDirection: 'row-reverse' | 'column' = 'row-reverse',
  ltrDirection: 'row' | 'column' = 'row'
): 'row' | 'row-reverse' | 'column' => {
  return isRTL() ? rtlDirection : ltrDirection;
};

/**
 * Get text alignment based on language
 * @param rtlAlign - Alignment for RTL (default: 'right')
 * @param ltrAlign - Alignment for LTR (default: 'left')
 */
export const getTextAlign = (
  rtlAlign: 'right' | 'center' = 'right',
  ltrAlign: 'left' | 'center' = 'left'
): 'left' | 'right' | 'center' => {
  return isRTL() ? rtlAlign : ltrAlign;
};

/**
 * Get margin start/end (used for padding/margin that varies by direction)
 * In RTL: marginStart becomes margin-right, marginEnd becomes margin-left
 * In LTR: marginStart becomes margin-left, marginEnd becomes margin-right
 */
export const getDirectionalStyle = (
  startValue: number,
  endValue: number = startValue
): { marginStart?: number; marginEnd?: number; marginLeft?: number; marginRight?: number } => {
  // Note: React Native handles marginStart/marginEnd automatically for most components
  // But for custom styling, we may need to use:
  if (isRTL()) {
    return {
      marginEnd: startValue,
      marginStart: endValue,
    };
  }
  return {
    marginStart: startValue,
    marginEnd: endValue,
  };
};

/**
 * Get padding based on direction
 */
export const getDirectionalPadding = (
  startValue: number,
  endValue: number = startValue
): { paddingStart?: number; paddingEnd?: number; paddingLeft?: number; paddingRight?: number } => {
  if (isRTL()) {
    return {
      paddingEnd: startValue,
      paddingStart: endValue,
    };
  }
  return {
    paddingStart: startValue,
    paddingEnd: endValue,
  };
};

/**
 * Get left/right values based on RTL direction
 * Useful for absolute positioning
 */
export const getHorizontalPosition = (
  ltrLeft: number,
  rtlRight: number = ltrLeft
): { left?: number; right?: number } => {
  if (isRTL()) {
    return { right: rtlRight };
  }
  return { left: ltrLeft };
};

/**
 * Apply RTL-aware transform for icon/content rotation
 */
export const getScaleX = (): number => {
  return isRTL() ? -1 : 1;
};

/**
 * Get rotation based on RTL - useful for arrows
 */
export const getRotation = (ltrRotation: number = 0, rtlRotation: number = 180): number => {
  return isRTL() ? rtlRotation : ltrRotation;
};

/**
 * Helper for creating RTL-aware styles inline
 * Example: {...getRTLStyle('row', 'row-reverse')}
 */
export const getRTLStyle = (
  ltrStyle: any,
  rtlStyle: any
): any => {
  return isRTL() ? rtlStyle : ltrStyle;
};

/**
 * Get icon alignment based on RTL
 * @param placement - 'left', 'right', or position
 */
export const getIconPosition = (placement: 'left' | 'right'): 'left' | 'right' => {
  if (isRTL()) {
    return placement === 'left' ? 'right' : 'left';
  }
  return placement;
};

/**
 * Transform a row-based flexbox to support RTL automatically
 * React Native's I18nManager should handle this, but explicit is better
 */
export const createRTLAwareRow = (baseStyles: any = {}): any => {
  return {
    ...baseStyles,
    flexDirection: getFlexDirection('row-reverse', 'row'),
  };
};

/**
 * Transform alignment for RTL
 */
export const transformAlignItems = (alignment: 'flex-start' | 'flex-end' | 'center'): 'flex-start' | 'flex-end' | 'center' => {
  if (!isRTL()) return alignment;
  
  if (alignment === 'flex-start') return 'flex-end';
  if (alignment === 'flex-end') return 'flex-start';
  return 'center';
};

/**
 * Get shadow offset based on RTL
 */
export const getRTLShadowOffset = (
  ltrWidth: number = 0,
  ltrHeight: number = 10
): { width: number; height: number } => {
  if (isRTL()) {
    return { width: -ltrWidth, height: ltrHeight };
  }
  return { width: ltrWidth, height: ltrHeight };
};
