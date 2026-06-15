import { I18nManager, StyleSheet } from 'react-native';

/**
 * RTL-Aware Stylesheet Helper for Screens
 * Use this utility to create dynamic styles that adapt to RTL automatically
 * 
 * Example:
 * const styles = createRTLAwareStyles(() => ({
 *   row: {
 *     flexDirection: 'row',  // Will automatically become 'row-reverse' in RTL
 *     alignItems: 'center',
 *   },
 * }));
 */

type StyleObj = { [key: string]: any };

/**
 * Helper to create RTL-aware flexDirection for row layouts
 * In RTL mode, automatically converts 'row' to 'row-reverse'
 */
export const getRTLFlexDirection = (direction: 'row' | 'column' = 'row'): 'row' | 'row-reverse' | 'column' => {
  if (direction === 'row' && I18nManager.isRTL) {
    return 'row-reverse';
  }
  return direction;
};

/**
 * Helper to create RTL-aware text alignment
 */
export const getRTLTextAlign = (align: 'left' | 'right' | 'center' = 'left'): 'left' | 'right' | 'center' => {
  if (I18nManager.isRTL) {
    if (align === 'left') return 'right';
    if (align === 'right') return 'left';
  }
  return align;
};

/**
 * Create RTL-aware styles dynamically
 * Automatically applies RTL transformations to rows
 */
export const createRTLAwareStyles = (stylesFn: () => StyleObj) => {
  const baseStyles = stylesFn();
  const processedStyles: StyleObj = {};

  const isRTL = I18nManager.isRTL;

  for (const [key, style] of Object.entries(baseStyles)) {
    if (typeof style === 'object' && style !== null) {
      const processedStyle = { ...style };

      // Auto-transform row flexDirection to row-reverse in RTL
      if (
        processedStyle.flexDirection === 'row' &&
        isRTL
      ) {
        processedStyle.flexDirection = 'row-reverse';
      }

      // Auto-transform text alignment
      if (processedStyle.textAlign === 'left' && isRTL) {
        processedStyle.textAlign = 'right';
      } else if (processedStyle.textAlign === 'right' && isRTL) {
        processedStyle.textAlign = 'left';
      }

      // Handle alignItems transformation for flex-start and flex-end
      if (processedStyle.alignItems === 'flex-start' && isRTL) {
        processedStyle.alignItems = 'flex-end';
      } else if (processedStyle.alignItems === 'flex-end' && isRTL) {
        processedStyle.alignItems = 'flex-start';
      }

      // Handle margin and padding sides
      if (isRTL) {
        // Transform marginRight/Left to account for RTL
        if (processedStyle.marginRight !== undefined && processedStyle.marginLeft === undefined) {
          processedStyle.marginLeft = processedStyle.marginRight;
          delete processedStyle.marginRight;
        } else if (processedStyle.marginLeft !== undefined && processedStyle.marginRight === undefined) {
          processedStyle.marginRight = processedStyle.marginLeft;
          delete processedStyle.marginLeft;
        }

        // Same for padding
        if (processedStyle.paddingRight !== undefined && processedStyle.paddingLeft === undefined) {
          processedStyle.paddingLeft = processedStyle.paddingRight;
          delete processedStyle.paddingRight;
        } else if (processedStyle.paddingLeft !== undefined && processedStyle.paddingRight === undefined) {
          processedStyle.paddingRight = processedStyle.paddingLeft;
          delete processedStyle.paddingLeft;
        }
      }

      processedStyles[key] = processedStyle;
    } else {
      processedStyles[key] = style;
    }
  }

  return StyleSheet.create(processedStyles);
};

/**
 * Alternative: Use this function-based approach for more control
 * Example:
 * <View style={getRTLStyle({flexDirection: 'row'}, {marginLeft: 10}, {marginRight: 10})} />
 */
export const getRTLStyle = (
  baseStyle: StyleObj,
  rtlOverrides: StyleObj = {},
  ltrOverrides: StyleObj = {}
): StyleObj => {
  const isRTL = I18nManager.isRTL;
  return {
    ...baseStyle,
    ...(isRTL ? rtlOverrides : ltrOverrides),
  };
};

/**
 * Create a margin style that respects RTL
 * marginStart/marginEnd are preferred, but fallback to left/right manual swap
 */
export const createRTLMargin = (
  top: number = 0,
  right: number = 0,
  bottom: number = 0,
  left: number = 0
): StyleObj => {
  if (I18nManager.isRTL) {
    return {
      marginTop: top,
      marginRight: left,
      marginBottom: bottom,
      marginLeft: right,
    };
  }
  return {
    marginTop: top,
    marginRight: right,
    marginBottom: bottom,
    marginLeft: left,
  };
};

/**
 * Create a padding style that respects RTL
 */
export const createRTLPadding = (
  top: number = 0,
  right: number = 0,
  bottom: number = 0,
  left: number = 0
): StyleObj => {
  if (I18nManager.isRTL) {
    return {
      paddingTop: top,
      paddingRight: left,
      paddingBottom: bottom,
      paddingLeft: right,
    };
  }
  return {
    paddingTop: top,
    paddingRight: right,
    paddingBottom: bottom,
    paddingLeft: left,
  };
};
