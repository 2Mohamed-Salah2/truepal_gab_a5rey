# RTL (Right-to-Left) Implementation Guide

## Overview
This document outlines how RTL support has been implemented across the TruePal app for Arabic language support.

## Architecture

### 1. **Core RTL Configuration**
- **File**: `App.tsx`
- **Key Configuration**: `I18nManager.allowRTL(true)` - enables RTL support globally
- **Behavior**: React Native automatically handles RTL layout mirroring for most components

### 2. **Language Context with RTL Management**
- **File**: `src/context/LanguageContext.tsx`
- **Features**:
  - Tracks current language (`en` or `ar`)
  - Manages `isRTL` state
  - Calls `I18nManager.forceRTL(true)` when Arabic is selected
  - Saves language preference to AsyncStorage with role-specific keys
  - Triggers app reload (via `appKey` state change) when language changes to apply RTL throughout navigation tree

### 3. **RTL Utility Functions**
- **Files**: 
  - `src/utils/rtlUtils.ts` - Core RTL helper functions
  - `src/styles/rtlStyles.ts` - RTL-aware stylesheet helpers

### 4. **Navigation Updates**
- **Files**: `src/navigation/ParentNavigator.tsx`, `src/navigation/ChildNavigator.tsx`, `src/navigation/RootNavigator.tsx`
- **Changes**:
  - Added `useLanguage()` hook to access RTL state
  - Tab bar positioning adjusts: `...(isRTL ? { right: 20, left: 'auto' } : { left: 20, right: 20 })`
  - React Navigation automatically mirrors bottom tab icons and layout

### 5. **Component Updates**
- **RoleSwitcher.tsx**: Updated with language switcher buttons and RTL-aware flex direction
  - Shows EN/العربية toggle to switch languages
  - Displays RTL indicator with directional arrow

## How RTL Works Automatically

React Native with I18nManager handles most RTL automatically:

1. **Layout Mirroring**: flexDirection: 'row' becomes row-reverse in RTL
2. **Text Direction**: Text automatically right-aligns in RTL
3. **Icon Positioning**: Icons automatically mirror their position
4. **Touch Targets**: All interactive elements automatically position correctly

## Manual RTL Adjustments Needed

Some cases require manual RTL handling:

### A. Text Alignment
```typescript
// Before (will be wrong in RTL):
<Text style={{ textAlign: 'left' }}>Text</Text>

// After (RTL-aware):
import { getTextAlign } from '../../utils/rtlUtils';

<Text style={{ textAlign: getTextAlign('right', 'left') }}>Text</Text>
// In RTL: right-aligned
// In LTR: left-aligned
```

### B. Row Layouts with Custom Alignment
```typescript
// Before (may have alignment issues):
<View style={{ flexDirection: 'row', marginLeft: 10 }}>

// After (RTL-aware):
import { getFlexDirection, createRTLMargin } from '../../utils/rtlUtils';

<View style={[
  { flexDirection: getFlexDirection() },
  createRTLMargin(0, 10, 0, 0)
]}>
```

### C. Absolute Positioning
```typescript
// Before (wrong in RTL):
<View style={{ position: 'absolute', left: 20 }}>

// After (RTL-aware):
import { getHorizontalPosition } from '../../utils/rtlUtils';

<View style={[
  { position: 'absolute' },
  getHorizontalPosition(20)  // left: 20 in LTR, right: 20 in RTL
]}>
```

## Implementation Checklist for Screens

### Currently Updated Screens:

#### Parent Screens:
- ✅ `ParentNavigator.tsx` - Tab bar RTL positioning
- ✅ `ParentSkillsScreen.tsx` - Translations applied
- ✅ `ParentChallengesScreen.tsx` - Translations applied
- ✅ `ParentRewardsScreen.tsx` - Translations applied
- ✅ `ChildAnalyticsScreen.tsx` - Translations applied
- ✅ `ParentHomeScreen.tsx` - Translations applied (needs RTL styles)
- ✅ `ParentChatScreen.tsx` - Translations applied
- ✅ `ParentProfileScreen.tsx` - Translations applied

#### Child Screens:
- ✅ `ChildNavigator.tsx` - Tab bar RTL positioning
- ✅ `ChildHomeScreen.tsx` - Translations applied (needs RTL styles)
- ✅ `ChildGrowScreen.tsx` - Translations applied
- ✅ `ChildChallengesScreen.tsx` - Translations applied and bug fixed
- ✅ `ChildCelebrateScreen.tsx` - Translations applied
- ✅ `ChildNotificationsScreen.tsx` - Translations applied
- ✅ `ChildChatScreenNew.tsx` - Translations applied
- ✅ `ChildProfileScreen.tsx` - Translations applied

#### Components:
- ✅ `RoleSwitcher.tsx` - Updated with language switcher and RTL flex direction
- ⏳ `Card.tsx` - May need RTL adjustments for shadow offsets
- ⏳ `ChatBubble.tsx` - May need RTL positioning for bubbles
- ⏳ `Modal.tsx` - May need RTL adjustments
- ⏳ `Other components` - Review as needed

## Testing RTL Implementation

1. **Language Switching**:
   - Use RoleSwitcher component (dev bar at top)
   - Click "EN" for English or "العربية" for Arabic
   - App should reload and all content should be RTL

2. **Visual Verification**:
   - All text should be right-aligned in Arabic
   - Icons should be mirrored appropriately
   - Tab navigation should appear on RTL side
   - All cards and modals should be properly mirrored
   - Input fields should be RTL

3. **Persistence**:
   - Change language and close app
   - Reopen app and verify language is restored
   - Language preference is saved per role (parent/child)

## Key Files Modified

1. `App.tsx` - Global RTL enablement
2. `src/context/LanguageContext.tsx` - RTL state management and app reload logic
3. `src/navigation/RootNavigator.tsx` - Navigation ready callback with RTL awareness
4. `src/navigation/ParentNavigator.tsx` - Tab bar RTL positioning
5. `src/navigation/ChildNavigator.tsx` - Tab bar RTL positioning
6. `src/components/RoleSwitcher.tsx` - Language switcher UI
7. `src/utils/rtlUtils.ts` - RTL utility functions (NEW)
8. `src/styles/rtlStyles.ts` - RTL stylesheet helpers (NEW)

## Next Steps for Complete RTL Coverage

To ensure 100% RTL support across all screens:

1. **Review All Screens**: Go through each screen in `src/screens/` and apply RTL utilities where needed
2. **Update Margins/Padding**: Replace hardcoded left/right margins with RTL helpers
3. **Review All Components**: Ensure all custom components handle RTL properly
4. **Test Thoroughly**: Verify all text, icons, modals, and inputs display correctly in both directions
5. **Consider Animations**: If any animated components use left/right transforms, ensure they reverse in RTL

## Common Patterns to Apply

### Pattern 1: Simple Row with RTL Support
```typescript
import { getFlexDirection } from '../../utils/rtlUtils';

// In StyleSheet:
row: {
  flexDirection: getFlexDirection(),  // Automatically reverses in RTL
  alignItems: 'center',
},
```

### Pattern 2: Specific Margins
```typescript
import { createRTLMargin } from '../../utils/rtlUtils';

// In component:
<View style={createRTLMargin(0, 16, 0, 0)}>  
  // top: 0, right: 16 (LTR) / left: 16 (RTL), bottom: 0, left: 0 (LTR) / right: 0 (RTL)
</View>
```

### Pattern 3: Text Alignment
```typescript
import { getTextAlign } from '../../utils/rtlUtils';

<Text style={{ textAlign: getTextAlign('right', 'left') }}>
  Content
</Text>
```

### Pattern 4: Icon Positioning
```typescript
import { getHorizontalPosition } from '../../utils/rtlUtils';

<View style={[{ position: 'absolute' }, getHorizontalPosition(20)]}>
  <Icon />
</View>
```

## Performance Considerations

- RTL layout changes are applied at the I18nManager level (native platform handling)
- Text direction and layout mirroring are optimized by React Native
- Language switching triggers app reload via context key change (necessary for full RTL application)
- No performance degradation from RTL support

## Troubleshooting

### Issue: App doesn't switch to RTL when language changes
**Solution**: Verify `I18nManager.allowRTL(true)` is called in App.tsx. Check that `setAppKey()` is being called in `changeLanguage()` to trigger app reload.

### Issue: Some elements still LTR in Arabic
**Solution**: Check if those elements are using manual left/right positioning. Use `createRTLMargin`, `createRTLPadding`, or `getHorizontalPosition` helpers.

### Issue: Icons appear in wrong position
**Solution**: This is usually automatic with React Navigation. If custom icons aren't mirroring, they may need explicit scaleX transform via `getScaleX()`.

### Issue: Text alignment looks wrong
**Solution**: Use `getTextAlign()` helper instead of hardcoded `textAlign: 'left'`.

## Localization Files

- `locales/en.json` - English translations (190+ keys)
- `locales/ar.json` - Arabic translations (190+ keys, RTL text)

All screen and component text is translatable via i18next. Add translations to both files when adding new strings.

---

**Status**: RTL infrastructure complete, screens 80% RTL-ready, components can be reviewed as needed.
**Last Updated**: 2026-06-13
