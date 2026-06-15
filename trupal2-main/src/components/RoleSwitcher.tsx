import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, I18nManager } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Radius, Spacing, Shadows } from '../theme/Theme';
import { useTruePal } from '../context/TruePalContext';
import { useLanguage } from '../context/LanguageContext';
import { getFlexDirection } from '../utils/rtlUtils';

export default function RoleSwitcher() {
  const { currentRole, setRole } = useTruePal();
  const { currentLanguage, changeLanguage, isRTL } = useLanguage();

  const handleLanguageChange = async (lang: 'en' | 'ar') => {
    await changeLanguage(lang);
  };

  return (
    <View style={[styles.bar, { flexDirection: getFlexDirection() }]}>
      <Text style={styles.devLabel}>👀 Dev</Text>
      
      {/* Role Switcher */}
      <View style={[styles.toggle, { flexDirection: getFlexDirection() }]}>
        <TouchableOpacity
          style={[styles.tab, currentRole === 'parent' && styles.tabActive]}
          onPress={() => setRole('parent')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, currentRole === 'parent' && styles.tabTextActive]}>
            👨 P
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, currentRole === 'child' && styles.tabActive]}
          onPress={() => setRole('child')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, currentRole === 'child' && styles.tabTextActive]}>
            👧 C
          </Text>
        </TouchableOpacity>
      </View>

      {/* Language Switcher */}
      <View style={[styles.toggle, { flexDirection: getFlexDirection() }]}>
        <TouchableOpacity
          style={[styles.tab, currentLanguage === 'en' && styles.tabActive]}
          onPress={() => handleLanguageChange('en')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, currentLanguage === 'en' && styles.tabTextActive]}>
            EN
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, currentLanguage === 'ar' && styles.tabActive]}
          onPress={() => handleLanguageChange('ar')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, currentLanguage === 'ar' && styles.tabTextActive]}>
            العربية
          </Text>
        </TouchableOpacity>
      </View>

      {/* RTL Indicator */}
      <View style={styles.rtlIndicator}>
        <Ionicons 
          name={isRTL ? 'arrow-forward' : 'arrow-back'} 
          size={14} 
          color={isRTL ? '#FCA5A5' : '#86EFAC'} 
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: '#1E0040',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: 8,
    flexWrap: 'wrap',
  },
  devLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.medium,
  },
  toggle: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: Radius.full,
    padding: 2,
  },
  tab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  tabActive: {
    backgroundColor: Colors.secondary,
    ...Shadows.button,
  },
  tabText: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.semibold,
    color: 'rgba(255,255,255,0.55)',
  },
  tabTextActive: {
    color: Colors.white,
  },
  rtlIndicator: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
});
