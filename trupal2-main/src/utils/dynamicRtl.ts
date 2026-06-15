import { I18nManager, StyleSheet } from 'react-native';

/**
 * CRITICAL: Dynamic RTL StyleSheet System
 * 
 * Problem: StyleSheet.create() caches styles at app startup.
 * They DON'T respond to I18nManager.forceRTL() changes.
 * 
 * Solution: Use this createDynamicStyles() which evaluates styles
 * at RENDER TIME based on current I18nManager.isRTL state.
 * 
 * Usage:
 * const dynamicStyles = createDynamicStyles(() => ({
 *   row: { flexDirection: 'row' },  // Auto-reverses in RTL
 *   text: { textAlign: 'left' },    // Auto-reverses in RTL
 * }));
 * 
 * Then in component:
 * <View style={dynamicStyles.row} />
 */

/**
 * Main function: Create styles that respond to RTL changes in real-time
 */
export function createDynamicStyles<T extends Record<string, any>>(
  stylesFn: () => T
): T {
  const baseStyles = stylesFn();
  const isRTL = I18nManager.isRTL;
  const processedStyles: any = {};

  for (const [key, style] of Object.entries(baseStyles)) {
    if (typeof style === 'object' && style !== null && !Array.isArray(style)) {
      const processed = { ...style };

      // 1. Transform flexDirection: 'row' to 'row-reverse' in RTL
      if (processed.flexDirection === 'row' && isRTL) {
        processed.flexDirection = 'row-reverse';
      }

      // 2. Transform text alignment
      if (processed.textAlign === 'left' && isRTL) {
        processed.textAlign = 'right';
      } else if (processed.textAlign === 'right' && isRTL && processed.textAlign !== 'center') {
        processed.textAlign = 'left';
      }

      // 3. Transform alignItems flex-start/flex-end
      if (processed.alignItems === 'flex-start' && isRTL) {
        processed.alignItems = 'flex-end';
      } else if (processed.alignItems === 'flex-end' && isRTL) {
        processed.alignItems = 'flex-start';
      }

      // 4. Transform justifyContent flex-start/flex-end
      if (processed.justifyContent === 'flex-start' && isRTL) {
        processed.justifyContent = 'flex-end';
      } else if (processed.justifyContent === 'flex-end' && isRTL) {
        processed.justifyContent = 'flex-start';
      }

      // 5. Swap marginLeft and marginRight
      if (isRTL) {
        const tempMarginLeft = processed.marginLeft;
        const tempMarginRight = processed.marginRight;
        if (tempMarginLeft !== undefined) processed.marginRight = tempMarginLeft;
        if (tempMarginRight !== undefined) processed.marginLeft = tempMarginRight;
      }

      // 6. Swap paddingLeft and paddingRight
      if (isRTL) {
        const tempPaddingLeft = processed.paddingLeft;
        const tempPaddingRight = processed.paddingRight;
        if (tempPaddingLeft !== undefined) processed.paddingRight = tempPaddingLeft;
        if (tempPaddingRight !== undefined) processed.paddingLeft = tempPaddingRight;
      }

      // 7. Swap left and right positioning
      if (isRTL) {
        const tempLeft = processed.left;
        const tempRight = processed.right;
        if (tempLeft !== undefined) processed.right = tempLeft;
        if (tempRight !== undefined) processed.left = tempRight;
      }

      processedStyles[key] = processed;
    } else {
      processedStyles[key] = style;
    }
  }

  return processedStyles;
}

/**
 * Helper: Quick inline RTL style
 * Usage: <View style={rtlStyle({ flexDirection: 'row' })} />
 */
export function rtlStyle(baseStyle: any): any {
  if (!baseStyle) return baseStyle;

  const isRTL = I18nManager.isRTL;
  const style = { ...baseStyle };

  if (style.flexDirection === 'row' && isRTL) {
    style.flexDirection = 'row-reverse';
  }
  if (style.textAlign === 'left' && isRTL) {
    style.textAlign = 'right';
  } else if (style.textAlign === 'right' && isRTL) {
    style.textAlign = 'left';
  }

  if (isRTL) {
    const ml = style.marginLeft;
    const mr = style.marginRight;
    if (ml !== undefined) style.marginRight = ml;
    if (mr !== undefined) style.marginLeft = mr;

    const pl = style.paddingLeft;
    const pr = style.paddingRight;
    if (pl !== undefined) style.paddingRight = pl;
    if (pr !== undefined) style.paddingLeft = pr;
  }

  return style;
}

/**
 * Transform specific values based on RTL
 */
export const isRTL = () => I18nManager.isRTL;

export const flexDirection = (ltr: any = 'row', rtl: any = 'row-reverse') =>
  I18nManager.isRTL ? rtl : ltr;

export const textAlign = (ltr: any = 'left', rtl: any = 'right') =>
  I18nManager.isRTL ? rtl : ltr;

export const margin = {
  left: (value: number) => ({
    marginRight: I18nManager.isRTL ? value : undefined,
    marginLeft: I18nManager.isRTL ? undefined : value,
  }),
  right: (value: number) => ({
    marginLeft: I18nManager.isRTL ? value : undefined,
    marginRight: I18nManager.isRTL ? undefined : value,
  }),
};

export const padding = {
  left: (value: number) => ({
    paddingRight: I18nManager.isRTL ? value : undefined,
    paddingLeft: I18nManager.isRTL ? undefined : value,
  }),
  right: (value: number) => ({
    paddingLeft: I18nManager.isRTL ? value : undefined,
    paddingRight: I18nManager.isRTL ? undefined : value,
  }),
};
