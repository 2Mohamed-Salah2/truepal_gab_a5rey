# Screen Translation Template

Use this template as a quick reference for updating remaining screens.

## Basic Screen Template

```typescript
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next'; // ADD THIS
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import { useTruePal } from '../../context/TruePalContext';
import Card from '../../components/Card';

export default function YourScreen({ navigation }: any) {
  const { t } = useTranslation(); // ADD THIS

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('navigation.yourScreenName')}</Text>
      </View>
      
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.card}>
          <Text style={styles.title}>{t('section.title')}</Text>
          <Text style={styles.description}>{t('section.description')}</Text>
          
          <TouchableOpacity style={styles.button}>
            <Text style={styles.buttonText}>{t('common.save')}</Text>
          </TouchableOpacity>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { padding: Spacing.xl },
  headerTitle: { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold },
  scroll: { padding: Spacing.xl },
  card: { marginBottom: Spacing.lg },
  title: { fontSize: Typography.size.base, fontWeight: '600', marginBottom: Spacing.md },
  description: { fontSize: Typography.size.sm, color: Colors.textSecondary, marginBottom: Spacing.lg },
  button: { backgroundColor: Colors.primary, padding: Spacing.md, borderRadius: Radius.md },
  buttonText: { color: '#FFFFFF', textAlign: 'center', fontWeight: '600' },
});
```

## Screen-by-Screen Update Guide

### ChildChallengesScreen.tsx

Key strings to translate:
- "Challenges" (title)
- "Active", "Completed", "Pending" (tabs/filters)
- "No challenges available"
- "Days Left"
- "Approve", "Reject", "Mark Complete" (buttons)
- Any description text

Add to locales:
```json
"challenges": {
  "title": "Challenges",
  "active": "Active",
  "completed": "Completed",
  "pending": "Pending Approval",
  "noChallenges": "No challenges available",
  "daysLeft": "Days Left",
  "approve": "Approve",
  "reject": "Reject",
  "markComplete": "Mark Complete"
}
```

### ChildGrowScreen.tsx

Key strings to translate:
- "Grow" or "Skills" (title)
- "Start Skill", "Continue Skill" (buttons)
- "Progress", "Difficulty", "Duration" (labels)
- "Easy", "Medium", "Hard" (difficulty levels)
- Any achievement or milestone text

### ParentHomeScreen.tsx

Key strings to translate:
- Page title
- Stats labels
- Section headers
- Button labels
- Any welcome messages

### ParentChallengesScreen.tsx

Similar to ChildChallengesScreen but may have:
- "Approve Child's Challenge"
- "Pending Parent Review"
- Parent-specific instructions

### ParentRewardsScreen.tsx

Key strings to translate:
- "Rewards" (title)
- "Available", "Used" (tabs)
- "Redeem", "Redeemed" (buttons)
- "Coins" (cost unit)
- "No rewards available"

### ChildNotificationsScreen.tsx

Key strings to translate:
- "Notifications" (title)
- "No notifications"
- Notification types: "Link Request", "Reward", "Challenge"
- "Accept", "Decline" (action buttons)

### ParentChatScreen.tsx and ChildChatScreen.tsx

Key strings to translate:
- "Chat" (title)
- "Type a message..." (placeholder)
- "Send" (button)
- "No messages yet"
- "is typing..."

## Quick Update Checklist

For each screen:
- [ ] Add `import { useTranslation } from 'react-i18next';`
- [ ] Add `const { t } = useTranslation();` in component
- [ ] Find all hardcoded strings (titles, labels, buttons, placeholders)
- [ ] Define translation keys in JSON files
- [ ] Replace strings: `"Text"` → `t('path.to.key')`
- [ ] For dynamic values: `t('key', { variable: value })`
- [ ] Test on both English and Arabic

## Common Translation Keys Already Available

These are already defined in the translation files:

```
t('common.cancel')
t('common.confirm')
t('common.save')
t('common.delete')
t('common.edit')
t('common.add')
t('common.remove')
t('common.close')
t('common.loading')
t('common.error')
t('common.success')
t('common.parent')
t('common.child')
t('common.male')
t('common.female')
t('common.preferNotToSay')
t('common.backBtn')

t('errors.networkError')
t('errors.tryAgain')
t('errors.somethingWentWrong')
t('errors.pleaseTryAgain')

t('navigation.home')
t('navigation.chat')
t('navigation.challenges')
t('navigation.grow')
t('navigation.profile')
t('navigation.skills')
t('navigation.rewards')
t('navigation.analytics')
t('navigation.notifications')
```

Use these existing keys instead of creating duplicates!

## Advanced Examples

### Dynamic Translation with Variables

```typescript
// Translation file
"greeting": "Welcome, {name}! You have {count} new messages"

// Component
<Text>{t('greeting', { name: user.name, count: notifications.length })}</Text>
```

### Conditional Translation

```typescript
// Translation file
"status": {
  "active": "Active",
  "inactive": "Inactive",
  "pending": "Pending"
}

// Component
<Text>{t(`status.${challenge.status}`)}</Text>
```

### Plural Forms (if needed in future)

```typescript
// i18next supports pluralization
// For now, just use conditional logic

{completedSkills.length === 1 
  ? t('skills.oneCompleted') 
  : t('skills.manyCompleted', { count: completedSkills.length })
}
```

## Adding New Translation Keys

1. Open `locales/en.json`
2. Add your key under appropriate section:
   ```json
   "myFeature": {
     "myKey": "English text here"
   }
   ```
3. Open `locales/ar.json`
4. Add the same key with Arabic translation:
   ```json
   "myFeature": {
     "myKey": "النص العربي هنا"
   }
   ```
5. Use in component: `t('myFeature.myKey')`

## Common Mistakes to Avoid

❌ DON'T forget to import `useTranslation`
❌ DON'T forget to call `const { t } = useTranslation()`
❌ DON'T use keys that don't exist (will show the key name)
❌ DON'T miss adding translations to both en.json and ar.json
❌ DON'T hardcode strings that should be translated

✅ DO add imports at the top
✅ DO check translation keys exist in both files
✅ DO test both languages
✅ DO use existing keys when possible
✅ DO organize translations by feature
