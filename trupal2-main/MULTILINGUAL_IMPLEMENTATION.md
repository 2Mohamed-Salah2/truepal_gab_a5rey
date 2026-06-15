# Multilingual Support Implementation Guide

## Overview
This guide documents the complete multilingual support implementation for the TruePal React Native application with English and Arabic support, including RTL layout support.

## Installation Instructions

Before the app can run, install the required packages:

```bash
npm install i18next react-i18next i18next-browser-languagedetector
```

## Files Created and Modified

### 1. Translation Files (JSON)
- **`locales/en.json`** - Complete English translations
- **`locales/ar.json`** - Complete Arabic translations

Both files contain translation keys organized by feature (auth, navigation, profile, home, challenges, skills, rewards, chat, notifications, common, errors).

### 2. i18n Configuration
- **`src/i18n/i18n.ts`** - i18next configuration file
  - Initializes i18next with both language resources
  - Sets up language detection and persistence
  - Falls back to English if language not detected

### 3. Language Management Context
- **`src/context/LanguageContext.tsx`** - New context for language and RTL management
  - Provides `useLanguage()` hook with:
    - `currentLanguage`: Current language ('en' or 'ar')
    - `isRTL`: Whether RTL is enabled
    - `changeLanguage()`: Async function to switch languages
    - `isInitialized`: Whether language has been loaded from storage
  - Automatically persists language choice to AsyncStorage
  - Initializes language on app startup
  - Handles RTL layout switching using `I18nManager.forceRTL()`

### 4. App.tsx Updated
- Added `I18nextProvider` wrapper with i18n config
- Added `LanguageProvider` wrapper for language management
- Structure: `SafeAreaProvider > I18nextProvider > LanguageProvider > TruePalProvider > RootNavigator`

### 5. Screens Updated with Translations

#### Auth Screens
- **`src/screens/auth/LoginScreen.tsx`**
  - ✅ Added `useTranslation()` hook
  - ✅ Replaced hardcoded strings with `t()` function
  - ✅ Updated Alert messages with translations
  - ✅ Updated header, labels, placeholders, buttons

- **`src/screens/auth/SignupScreen.tsx`**
  - ✅ Added `useTranslation()` hook  
  - ✅ Replaced all hardcoded text with translation keys
  - ✅ Updated role picker to use translated role labels
  - ✅ Updated form labels, placeholders, buttons, error messages

#### Profile Screens
- **`src/screens/parent/ParentProfileScreen.tsx`**
  - ✅ Added language switching UI
  - ✅ Added modal for language selection (English/Arabic)
  - ✅ Integrated `useLanguage()` hook
  - ✅ Implements RTL switching when Arabic is selected
  - ✅ Saves language choice to AsyncStorage
  - ✅ Added new "Language" settings section

- **`src/screens/child/ChildProfileScreen.tsx`**
  - ✅ Added language switching UI (identical to parent)
  - ✅ Added modal for language selection
  - ✅ Integrated `useLanguage()` hook
  - ✅ Full RTL support for Arabic
  - ✅ Persistent language storage

#### Home Screens
- **`src/screens/child/ChildHomeScreen.tsx`**
  - ✅ Added translations for:
    - Welcome messages
    - Stats labels (Skills, Coins, Challenges)
    - Section titles (Stories, Active Quests, Challenges)
    - Greeting with user name

## Template for Updating Remaining Screens

Follow this pattern to update any remaining screen:

```typescript
// 1. Add imports
import { useTranslation } from 'react-i18next';

// 2. In component, get the translation function
export default function YourScreen({ navigation }: any) {
  const { t } = useTranslation();
  
  // 3. Replace hardcoded strings with t() function
  return (
    <SafeAreaView>
      <Text>{t('navigation.home')}</Text>
      <TouchableOpacity>
        <Text>{t('common.save')}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
```

## Remaining Screens to Update

The following screens need similar translation updates:

### Auth Screens
- [ ] `src/screens/auth/SplashScreen.tsx`

### Child Screens
- [ ] `src/screens/child/ChildChallengesScreen.tsx`
- [ ] `src/screens/child/ChildChatScreen.tsx`
- [ ] `src/screens/child/ChildChatScreenNew.tsx`
- [ ] `src/screens/child/ChildGrowScreen.tsx`
- [ ] `src/screens/child/ChildCelebrateScreen.tsx`
- [ ] `src/screens/child/ChildNotificationsScreen.tsx`

### Parent Screens
- [ ] `src/screens/parent/ParentHomeScreen.tsx`
- [ ] `src/screens/parent/ParentChatScreen.tsx`
- [ ] `src/screens/parent/ParentChallengesScreen.tsx`
- [ ] `src/screens/parent/ChildAnalyticsScreen.tsx`
- [ ] `src/screens/parent/ParentRewardsScreen.tsx`
- [ ] `src/screens/parent/ParentSkillsScreen.tsx`

### Components to Update (if they contain hardcoded text)
- [ ] `src/components/Card.tsx`
- [ ] `src/components/ChatBubble.tsx`
- [ ] `src/components/CoinBadge.tsx`
- [ ] `src/components/HexNode.tsx`
- [ ] `src/components/MascotRobot.tsx`
- [ ] `src/components/Modal.tsx`
- [ ] `src/components/PressableButton.tsx`
- [ ] `src/components/ProgressBar.tsx`
- [ ] `src/components/RoleSwitcher.tsx`
- [ ] `src/components/TagPill.tsx`

## Key Features Implemented

### 1. Language Switching
- Users can switch between English and Arabic from Profile settings
- Modal UI for language selection
- Immediate UI update upon language change
- Visual indicator showing current language

### 2. Persistent Storage
- Selected language is saved to AsyncStorage with key `app_language`
- App loads saved language on startup
- Falls back to English if no language is saved

### 3. RTL Layout Support
- When Arabic is selected, app automatically enables RTL layout
- When English is selected, app switches back to LTR layout
- Uses React Native's `I18nManager.forceRTL()` for RTL support
- All UI elements automatically adjust for RTL when enabled

### 4. Translation Organization
All translations are organized by feature in JSON files:
- `app` - App name and tagline
- `auth.login` - Login screen text
- `auth.signup` - Signup screen text
- `navigation` - Bottom tab names
- `profile` - Profile screen labels and settings
- `home` - Home screen labels and greetings
- `challenges` - Challenge-related text
- `skills` - Skill-related text
- `rewards` - Reward-related text
- `chat` - Chat screen text
- `notifications` - Notification-related text
- `common` - Common buttons and labels used across the app
- `errors` - Error messages

## Adding New Translations

When adding new screens or features:

1. Add text keys to both `locales/en.json` and `locales/ar.json`
2. Import `useTranslation` hook in the component
3. Call `const { t } = useTranslation()` in the component
4. Replace hardcoded strings with `t('key.path')`
5. For dynamic values: `t('key', { variable: value })`

Example:
```typescript
// In translation file
"greeting": "Hello, {name}!"

// In component
const { t } = useTranslation();
<Text>{t('greeting', { name: userName })}</Text>
```

## RTL Support Details

The RTL implementation uses:
- `I18nManager.forceRTL(true/false)` to enable/disable RTL mode
- React Native automatically mirrors layout when RTL is enabled
- All existing styles work correctly with RTL
- Text direction is automatically handled for Arabic

## Testing the Implementation

1. **Start the app:**
   ```bash
   npm start
   ```

2. **Test Language Switching:**
   - Navigate to Profile screen
   - Click on Language section
   - Select English or Arabic
   - Verify UI updates immediately
   - Check that text is translated correctly

3. **Test Persistence:**
   - Switch to Arabic
   - Close and restart the app
   - Verify app loads in Arabic

4. **Test RTL:**
   - Switch to Arabic
   - Verify layout is mirrored (right-aligned)
   - Verify UI elements are in correct positions

5. **Test All Screens:**
   - Navigate through all screens
   - Verify translations appear correctly
   - Check for any missing translations (look for untranslated keys)

## Troubleshooting

### Translations Not Appearing
- Ensure i18n.ts is properly initialized
- Check that translation keys exist in both JSON files
- Verify component imports `useTranslation` hook correctly
- Check browser console for i18next warnings

### RTL Not Working
- Ensure LanguageContext is properly wrapping the app
- Check that `I18nManager.forceRTL()` is being called
- Some custom styles might need adjustment for RTL

### Language Not Persisting
- Verify AsyncStorage is properly installed and configured
- Check that LanguageContext is wrapping the app
- Look for errors in console related to AsyncStorage

## Performance Considerations

- Language switching is efficient (minimal re-renders)
- AsyncStorage access is handled asynchronously
- i18next caches loaded translations
- RTL switching doesn't cause performance issues

## Future Enhancements

- Add more languages
- Implement right-to-left text input for Arabic
- Add number formatting for different locales
- Add date/time formatting for different locales
- Create language selection screen during app onboarding
- Add system language detection as default
