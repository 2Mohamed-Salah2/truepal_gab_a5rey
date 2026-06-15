import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTruePal } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';
import Modal from '../../components/Modal';
import PressableButton from '../../components/PressableButton';

export default function ParentHomeScreen({ navigation }: any) {
  const { t } = useTranslation();
  const {
    user, childrenList, pendingRequests, childCoins, startedSkills, challenges,
    sendLinkRequest,
  } = useTruePal();

  const [showLinkModal, setShowLinkModal]     = useState(false);
  const [childEmail, setChildEmail]           = useState('');
  const [childNameInput, setChildNameInput]   = useState('');
  const [requestSent, setRequestSent]         = useState(false);
  const [showAcceptBanner, setShowAcceptBanner] = useState(false);

  const linkedChildren  = childrenList.filter(c => c.status === 'linked');
  const hasPending      = pendingRequests.length > 0;
  
  const completedChallenges = challenges.filter(c => c.status === 'completed').length;
  const completedSkills = startedSkills.filter(s => s.progress >= 100).length;

  const handleSendRequest = () => {
    if (!childEmail.includes('@')) {
      Alert.alert(t('parentHomeScreen.invalidEmail'), t('parentHomeScreen.invalidEmailMessage'));
      return;
    }
    if (!childNameInput.trim()) {
      Alert.alert(t('parentHomeScreen.missingName'), t('parentHomeScreen.missingNameMessage'));
      return;
    }
    sendLinkRequest(childEmail, childNameInput.trim());
    setRequestSent(true);
    setShowLinkModal(false);
    setShowAcceptBanner(true);
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return t('parentHomeScreen.greetingMorning');
    if (h < 17) return t('parentHomeScreen.greetingAfternoon');
    return t('parentHomeScreen.greetingEvening');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {showAcceptBanner && (
        <View style={styles.alertCard}>
          <Ionicons name="information-circle-outline" size={18} color="#92400E" />
          <Text style={styles.alertText}>{t('parentHomeScreen.switchToChildView')}</Text>
          <TouchableOpacity onPress={() => setShowAcceptBanner(false)} style={styles.alertClose}>
            <Ionicons name="close" size={18} color="#92400E" />
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#EDE0FF', Colors.background]}
          style={styles.headerGrad}
        >
          <View style={styles.headerRow}>
            <TouchableOpacity 
              style={styles.avatarCircle} 
              onPress={() => navigation.navigate('ParentProfile')}
              activeOpacity={0.8}
            >
              <Ionicons name="person" size={26} color={Colors.secondary} />
            </TouchableOpacity>
            <View style={styles.headerTexts}>
              <Text style={styles.greeting}>{greeting()}, {user.name}!</Text>
              <Text style={styles.greetingSub}>{t('parentHomeScreen.mainGreeting')}</Text>
            </View>
            <TouchableOpacity 
              style={styles.notifBtn}
              onPress={() => navigation.navigate('ParentNotifications')}
              activeOpacity={0.8}
            >
              <Ionicons name="notifications-outline" size={22} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <TouchableOpacity
          style={styles.statsContainer}
          onPress={() => navigation.navigate('Chat')}
          activeOpacity={0.85}
        >
          <Ionicons name="bulb-outline" size={20} color={Colors.secondary} />
          <Text style={styles.improveBannerText}>
            {t('parentHomeScreen.improvementQuestion')}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={Colors.secondary} />
        </TouchableOpacity>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>{t('parentHomeScreen.childrenProfiles')}</Text>
            </View>
            <TouchableOpacity
              style={styles.addChildBtn}
              onPress={() => { setRequestSent(false); setChildEmail(''); setChildNameInput(''); setShowLinkModal(true); }}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={14} color="#FFFFFF" />
              <Text style={styles.addChildBtnText}>{t('parentHomeScreen.addChild')}</Text>
            </TouchableOpacity>
          </View>

          {linkedChildren.map(child => (
            <TouchableOpacity
              key={child.id}
              style={styles.childCard}
              onPress={() => navigation.navigate('ChildAnalytics', { childName: child.name })}
              activeOpacity={0.85}
            >
              <View style={styles.childCardLeft}>
                <View style={styles.childAvatarBox}>
                  <Text style={styles.childAvatarText}>😊</Text>
                </View>
                <View>
                  <Text style={styles.childName}>{child.name}</Text>
                  <Text style={styles.childSub}>{child.name} {t('parentHomeScreen.analytics')}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={22} color={Colors.secondary} />
            </TouchableOpacity>
          ))}

          {hasPending && !requestSent && (
            <Card variant="plum" style={styles.emptyCard}>
              <Text style={styles.emptyCardTitle}>{t('parentHomeScreen.requestSent')}</Text>
              <Text style={styles.emptyCardSub}>
                {t('parentHomeScreen.waitingForAccept', { name: pendingRequests[0].childName || pendingRequests[0].email })}
              </Text>
            </Card>
          )}

          {linkedChildren.length === 0 && !hasPending && !requestSent && (
            <Card variant="lavender" style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="people-outline" size={42} color={Colors.secondary} />
              </View>
              <Text style={styles.emptyTitle}>{t('parentHomeScreen.noChildrenConnected')}</Text>
              <Text style={styles.emptyText}>
                {t('parentHomeScreen.connectDescription')}
              </Text>
              <TouchableOpacity
                style={styles.emptyCardAction}
                onPress={() => { setChildEmail(''); setChildNameInput(''); setShowLinkModal(true); }}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.addChildBtnText}>{t('parentHomeScreen.addChild')}</Text>
              </TouchableOpacity>
            </Card>
          )}

          {requestSent && linkedChildren.length === 0 && (
            <Card variant="plum" style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="send-outline" size={36} color="#FFFFFF" />
              </View>
              <Text style={[styles.emptyTitle, { color: '#FFFFFF' }]}>{t('parentHomeScreen.requestSent')}</Text>
              <Text style={[styles.emptyText, { color: 'rgba(255,255,255,0.8)' }]}>
                {t('parentHomeScreen.waitingForLinkAccept', { name: childNameInput })}
              </Text>
            </Card>
          )}
        </View>

        {linkedChildren.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { marginBottom: Spacing.lg, paddingHorizontal: Spacing.xl }]}>{t('parentHomeScreen.quickStats')}</Text>
            <View style={[styles.statsRow, { paddingHorizontal: Spacing.xl }]}>
              <Card style={styles.statCard}>
                <Ionicons name="trophy-outline" size={26} color={Colors.gold} style={{ marginBottom: 6 }} />
                <Text style={styles.statValue}>{completedChallenges}</Text>
                <Text style={styles.statLabel}>{t('home.challenges')}</Text>
              </Card>
              <Card style={styles.statCard}>
                <Ionicons name="star-outline" size={26} color={Colors.secondary} style={{ marginBottom: 6 }} />
                <Text style={styles.statValue}>{completedSkills}</Text>
                <Text style={styles.statLabel}>{t('home.skills')}</Text>
              </Card>
              <Card style={styles.statCard}>
                <MaterialCommunityIcons name="gold" size={26} color={Colors.gold} style={{ marginBottom: 6 }} />
                <Text style={styles.statValue}>{childCoins}</Text>
                <Text style={styles.statLabel}>{t('home.coins')}</Text>
              </Card>
            </View>
          </View>
        )}
      </ScrollView>

      <Modal visible={showLinkModal} onClose={() => setShowLinkModal(false)} variant="center">
        <Text style={styles.modalTitle}>{t('parentHomeScreen.linkToChild')}</Text>
        <Text style={styles.modalSub}>{t('parentHomeScreen.enterChildDetails')}</Text>
        
        <Text style={styles.fieldLabel}>{t('parentHomeScreen.childName')}</Text>
        <TextInput
          style={styles.modalInput}
          placeholder={t('parentHomeScreen.childNamePlaceholder')}
          placeholderTextColor="#B8AECC"
          value={childNameInput}
          onChangeText={setChildNameInput}
        />

        <Text style={styles.fieldLabel}>{t('parentHomeScreen.childEmail')}</Text>
        <TextInput
          style={styles.modalInput}
          placeholder={t('parentHomeScreen.childEmailPlaceholder')}
          placeholderTextColor="#B8AECC"
          value={childEmail}
          onChangeText={setChildEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <View style={styles.modalBtnRow}>
          <PressableButton title={t('parentHomeScreen.sendRequest')} onPress={handleSendRequest} style={{ flex: 1 }} size="md" />
          <PressableButton title={t('common.cancel')} onPress={() => setShowLinkModal(false)} variant="outline" style={{ flex: 1 }} size="md" />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 120 },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderBottomWidth: 1,
    borderColor: '#FCD34D',
    gap: 10,
  },
  alertText:  { flex: 1, fontSize: Typography.size.sm, color: '#92400E', fontWeight: '600', textAlign: 'auto' },
  alertClose: { padding: 4 },
  headerGrad: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.lg },
  headerRow:  { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.secondary,
  },
  headerTexts: { flex: 1 },
  greeting:    { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.textPrimary, textAlign: 'auto' },
  greetingSub: { fontSize: Typography.size.sm, color: Colors.textSecondary, marginTop: 2, textAlign: 'auto' },
  notifBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#EDE0FF',
    borderRadius: Radius.full,
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  improveBannerText:  { flex: 1, fontSize: Typography.size.sm, color: Colors.textPrimary, fontWeight: '500', textAlign: 'auto' },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: {
    fontSize: Typography.size.lg, fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    textAlign: 'auto',
  },
  addChildBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  addChildBtnText: {
    color: '#FFFFFF',
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
  },
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardBg,
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  childCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  childAvatarBox: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#EDE0FF', alignItems: 'center', justifyContent: 'center',
  },
  childAvatarText: { fontSize: 24 },
  childName: { fontSize: Typography.size.md, fontWeight: Typography.weight.bold, color: Colors.textPrimary, textAlign: 'auto' },
  childSub:  { fontSize: Typography.size.sm, color: Colors.textSecondary, marginTop: 2, textAlign: 'auto' },
  emptyCard: { alignItems: 'center', paddingVertical: Spacing['3xl'], marginHorizontal: Spacing.xl },
  emptyIconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.textPrimary, textAlign: 'center' },
  emptyText:  { fontSize: Typography.size.sm, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm, lineHeight: 20 },
  emptyCardTitle: { fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold, color: '#FFFFFF', textAlign: 'auto' },
  emptyCardSub:   { fontSize: Typography.size.sm, color: 'rgba(255,255,255,0.8)', marginTop: 6, textAlign: 'auto' },
  emptyCardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing.xl,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing['2xl'],
    paddingVertical: Spacing.md,
    borderRadius: Radius.full,
    ...Shadows.button,
  },
  section: { marginTop: Spacing['2xl'] },
  statsRow: { flexDirection: 'row', gap: Spacing.md },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: Spacing.xl },
  statValue: { fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold, color: Colors.textPrimary, textAlign: 'center' },
  statLabel: { fontSize: Typography.size.xs, color: Colors.textSecondary, marginTop: 2, textAlign: 'center' },
  modalTitle: { fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold, color: Colors.textPrimary, marginBottom: 6, textAlign: 'auto' },
  modalSub:   { fontSize: Typography.size.sm, color: Colors.textSecondary, marginBottom: Spacing.xl, lineHeight: 20, textAlign: 'auto' },
  fieldLabel: { fontSize: Typography.size.sm, fontWeight: Typography.weight.semibold, color: Colors.textSecondary, marginBottom: 6, textAlign: 'auto' },
  modalInput: {
    borderWidth: 1.5, borderColor: '#DDD6FE', borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    fontSize: Typography.size.base, color: Colors.textPrimary,
    backgroundColor: '#FAFAFA', marginBottom: Spacing.md,
    textAlign: 'auto',
  },
  modalBtnRow: { flexDirection: 'row', gap: Spacing.md },
});
