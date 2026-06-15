import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import { useTruePal } from '../../context/TruePalContext';
import { useLanguage } from '../../context/LanguageContext';
import PressableButton from '../../components/PressableButton';
import Card from '../../components/Card';

export default function ParentProfileScreen({ navigation }: any) {
  const { user } = useTruePal();
  const { t } = useTranslation();
  const { currentLanguage, changeLanguage, setCurrentRole } = useLanguage();
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  useEffect(() => {
    setCurrentRole('parent');
  }, [setCurrentRole]);

  const handleLogout = () => {
    // In a real app, clear tokens here
    // Navigate back to the Root Navigator's Splash or Login
    navigation.reset({
      index: 0,
      routes: [{ name: 'Splash' }],
    });
  };

  const handleLanguageChange = async (lang: 'en' | 'ar') => {
    try {
      await changeLanguage(lang, 'parent');
      setShowLanguageModal(false);
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.somethingWentWrong'));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('profile.myProfile')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.avatarSection}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={50} color={Colors.secondary} />
          </View>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userRole}>{t('profile.parentAccount')}</Text>
        </View>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t('profile.accountSettings')}</Text>
          
          <TouchableOpacity style={styles.menuRow}>
            <Ionicons name="person-outline" size={22} color={Colors.textSecondary} />
            <Text style={styles.menuText}>{t('profile.editProfile')}</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuRow}>
            <Ionicons name="notifications-outline" size={22} color={Colors.textSecondary} />
            <Text style={styles.menuText}>{t('profile.notificationsSettings')}</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.menuRow}>
            <Ionicons name="settings-outline" size={22} color={Colors.textSecondary} />
            <Text style={styles.menuText}>{t('profile.preferences')}</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t('profile.language')}</Text>
          
          <TouchableOpacity 
            style={styles.menuRow}
            onPress={() => setShowLanguageModal(true)}
          >
            <Ionicons name="language" size={22} color={Colors.textSecondary} />
            <Text style={styles.menuText}>
              {currentLanguage === 'en' ? t('profile.english') : t('profile.arabic')}
            </Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        <PressableButton
          title={t('profile.logout')}
          onPress={handleLogout}
          fullWidth
          variant="secondary"
          style={styles.logoutBtn}
        />
      </ScrollView>

      <Modal
        visible={showLanguageModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('profile.selectLanguage')}</Text>
            
            <TouchableOpacity 
              style={[
                styles.languageOption,
                currentLanguage === 'en' && styles.languageOptionActive
              ]}
              onPress={() => handleLanguageChange('en')}
            >
              <Text style={[
                styles.languageOptionText,
                currentLanguage === 'en' && styles.languageOptionTextActive
              ]}>
                {t('profile.english')}
              </Text>
              {currentLanguage === 'en' && (
                <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              style={[
                styles.languageOption,
                currentLanguage === 'ar' && styles.languageOptionActive
              ]}
              onPress={() => handleLanguageChange('ar')}
            >
              <Text style={[
                styles.languageOptionText,
                currentLanguage === 'ar' && styles.languageOptionTextActive
              ]}>
                {t('profile.arabic')}
              </Text>
              {currentLanguage === 'ar' && (
                <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalCloseBtn}
              onPress={() => setShowLanguageModal(false)}
            >
              <Text style={styles.modalCloseBtnText}>{t('common.close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.textPrimary },
  
  scroll: { padding: Spacing.xl },

  avatarSection: { alignItems: 'center', marginBottom: Spacing['3xl'], marginTop: Spacing.lg },
  avatarCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: Colors.secondary,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  userName: { fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold, color: Colors.textPrimary },
  userRole: { fontSize: Typography.size.sm, color: Colors.textSecondary, marginTop: 4 },

  sectionCard: { marginBottom: Spacing['2xl'] },
  sectionTitle: { fontSize: Typography.size.sm, fontWeight: '700', color: Colors.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md },
  
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: '#F3E8FF' },
  menuText: { flex: 1, fontSize: Typography.size.base, color: Colors.textPrimary, marginLeft: Spacing.md, fontWeight: '500' },

  logoutBtn: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.cardBg,
    borderRadius: Radius['2xl'],
    padding: Spacing['2xl'],
    width: '85%',
    maxWidth: 320,
    ...Shadows.card,
  },
  modalTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: '#DDD6FE',
    backgroundColor: '#FAFAFA',
  },
  languageOptionActive: {
    backgroundColor: '#EDE0FF',
    borderColor: Colors.primary,
  },
  languageOptionText: {
    flex: 1,
    fontSize: Typography.size.base,
    color: Colors.textPrimary,
    fontWeight: Typography.weight.semibold,
  },
  languageOptionTextActive: {
    color: Colors.primary,
    fontWeight: Typography.weight.bold,
  },
  modalCloseBtn: {
    marginTop: Spacing.xl,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.textPrimary,
  },
});
