import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTruePal, Challenge } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';
import Modal from '../../components/Modal';
import PressableButton from '../../components/PressableButton';
import CoinBadge from '../../components/CoinBadge';

const DURATIONS = ['3 Days', '1 Week', '2 Weeks'];

type IconName = keyof typeof Ionicons.glyphMap;

const ICON_OPTIONS: { name: IconName; label: string }[] = [
  { name: 'game-controller-outline', label: 'Game'   },
  { name: 'musical-notes-outline',  label: 'Music'  },
  { name: 'book-outline',           label: 'Book'   },
  { name: 'football-outline',       label: 'Sport'  },
  { name: 'brush-outline',          label: 'Art'    },
  { name: 'bicycle-outline',        label: 'Bike'   },
  { name: 'pizza-outline',          label: 'Food'   },
  { name: 'star-outline',           label: 'Star'   },
  { name: 'heart-outline',          label: 'Heart'  },
  { name: 'leaf-outline',           label: 'Nature' },
];

export default function ParentChallengesScreen() {
  const { t } = useTranslation();
  const { challenges, updateChallengeStatus, addChallenge } = useTruePal();

  const [showCreate, setShowCreate]   = useState(false);
  const [showStatus, setShowStatus]   = useState(false);
  const [selected,   setSelected]     = useState<Challenge | null>(null);
  const [statusVal,  setStatusVal]    = useState<'active' | 'completed'>('active');

  const [title,      setTitle]        = useState('');
  const [desc,       setDesc]         = useState('');
  const [duration,   setDuration]     = useState('3 Days');
  const [rewardType, setRewardType]   = useState<'item' | 'currency'>('currency');
  const [cost,       setCost]         = useState(50);
  const [rewardName, setRewardName]   = useState('');
  const [rewardIconName, setRewardIconName] = useState<IconName>('star-outline');
  const [showIconPicker, setShowIconPicker] = useState(false);

  const activeChallenges    = challenges.filter(c => c.status === 'active');
  const pendingChallenges   = challenges.filter(c => c.status === 'pending_approval');
  const completedChallenges = challenges.filter(c => c.status === 'completed');

  const openStatus = (ch: Challenge) => {
    setSelected(ch);
    setStatusVal(ch.status === 'completed' ? 'completed' : 'active');
    setShowStatus(true);
  };

  const handleCreate = () => {
    if (!title.trim()) { Alert.alert(t('parentChallengesScreen.missingTitle'), t('parentChallengesScreen.missingTitleMessage')); return; }
    addChallenge({
      title,
      description: desc,
      rewardType: 'currency',
      rewardName: 'Coins',
      rewardIcon: 'star-outline',
      cost,
      duration,
    }); 
    setTitle(''); setDesc(''); setCost(50); setDuration('3 Days');
    setShowCreate(false);
  };

  const handleStatusUpdate = () => {
    if (!selected) return;
    updateChallengeStatus(selected.id, statusVal);
    setShowStatus(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.headerArea}>
        <View style={styles.bannerPill}>
          <Ionicons name="trophy-outline" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.bannerText}>{t('parentChallengesScreen.challenges')}</Text>
        </View>
        <Text style={styles.headerSub}>{t('parentChallengesScreen.motivateReward')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Empty state */}
        {activeChallenges.length === 0 && pendingChallenges.length === 0 && completedChallenges.length === 0 && (
          <Card variant="lavender" style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="trophy-outline" size={40} color={Colors.secondary} />
            </View>
            <Text style={styles.emptyTitle}>{t('parentChallengesScreen.createChallenge')}</Text>
            <Text style={styles.emptySub}>{t('parentChallengesScreen.setGoalsReward')}</Text>
            <PressableButton title={t('parentChallengesScreen.create')} onPress={() => setShowCreate(true)} style={{ marginTop: Spacing.xl }} />
          </Card>
        )}

        {/* Active challenges */}
        {activeChallenges.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>{t('parentChallengesScreen.activeChallenges')}</Text>
            {activeChallenges.map(ch => (
              <TouchableOpacity key={ch.id} onPress={() => openStatus(ch)} activeOpacity={0.85}>
                <Card style={styles.challengeCard}>
                  <View style={styles.challengeTop}>
                    <View style={styles.iconBox}>
                      <Ionicons name={ch.rewardIcon as IconName} size={24} color={Colors.secondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.challengeTitle}>{ch.title}</Text>
                      <View style={styles.metaRow}>
                        <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
                        <Text style={styles.challengeDuration}>{ch.duration} · {ch.daysLeft} days left</Text>
                      </View>
                    </View>
                    <CoinBadge amount={ch.cost} />
                  </View>
                  <View style={styles.challengeFooter}>
                    <View style={[styles.activeBadge, ch.inProgress ? { backgroundColor: '#DBEAFE' } : { backgroundColor: '#F1F5F9' }]}>
                      <Ionicons name="radio-button-on" size={10} color={ch.inProgress ? '#1D4ED8' : '#64748B'} />
                      <Text style={[styles.activeBadgeText, ch.inProgress ? { color: '#1D4ED8' } : { color: '#64748B' }]}>
                        {ch.inProgress ? ` ${t('parentChallengesScreen.inProgress')}` : ` ${t('parentChallengesScreen.notStarted')}`}
                      </Text>
                    </View>
                    <View style={styles.tapHintRow}>
                      <Text style={styles.tapHint}>{t('parentChallengesScreen.tapToUpdate')}</Text>
                      <Ionicons name="arrow-forward" size={12} color={Colors.textSecondary} />
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* Pending Validation */}
        {pendingChallenges.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { marginTop: Spacing.xl, color: Colors.warningOrange }]}>{t('parentChallengesScreen.pendingValidation')}</Text>
            {pendingChallenges.map(ch => (
              <TouchableOpacity key={ch.id} onPress={() => openStatus(ch)} activeOpacity={0.85}>
                <Card style={[styles.challengeCard, { borderColor: Colors.warningOrange, borderWidth: 1 }]}>
                  <View style={styles.challengeTop}>
                    <View style={[styles.iconBox, { backgroundColor: '#FEF3C7' }]}>
                      <Ionicons name="time-outline" size={26} color={Colors.warningOrange} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.challengeTitle}>{ch.title}</Text>
                      <Text style={styles.challengeDuration}>{t('parentChallengesScreen.childMarkedDone')}</Text>
                    </View>
                    <CoinBadge amount={ch.cost} />
                  </View>
                  <View style={styles.challengeFooter}>
                    <View style={[styles.activeBadge, { backgroundColor: '#FEF3C7' }]}>
                      <Ionicons name="radio-button-on" size={10} color={Colors.warningOrange} />
                      <Text style={[styles.activeBadgeText, { color: '#92400E' }]}> {t('parentChallengesScreen.needsApproval')}</Text>
                    </View>
                    <View style={styles.tapHintRow}>
                      <Text style={styles.tapHint}>{t('parentChallengesScreen.tapToValidate')}</Text>
                      <Ionicons name="arrow-forward" size={12} color={Colors.textSecondary} />
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* Completed */}
        {completedChallenges.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { marginTop: Spacing.xl }]}>{t('parentChallengesScreen.completed')}</Text>
            {completedChallenges.map(ch => (
              <Card key={ch.id} style={{ ...styles.challengeCard, ...styles.completedCard }}>
                <View style={styles.challengeTop}>
                  <View style={[styles.iconBox, { backgroundColor: '#DCFCE7' }]}>
                    <Ionicons name="checkmark-circle" size={26} color={Colors.successGreen} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.challengeTitle, { color: Colors.textSecondary }]}>{ch.title}</Text>
                    <Text style={styles.challengeDuration}>{t('parentChallengesScreen.completed')} · {ch.cost} {t('parentChallengesScreen.coinsAwarded')}</Text>
                  </View>
                  <CoinBadge amount={ch.cost} />
                </View>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      {/* FAB */}
      {(activeChallenges.length > 0 || pendingChallenges.length > 0 || completedChallenges.length > 0) && (
        <TouchableOpacity style={styles.fab} onPress={() => setShowCreate(true)} activeOpacity={0.85}>
          <Ionicons name="add" size={30} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      {/* ─── Create Challenge Modal ─── */}
      <Modal visible={showCreate} onClose={() => setShowCreate(false)} variant="slideUp" scrollable>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{t('parentChallengesScreen.challenges')}</Text>
          <TouchableOpacity onPress={() => setShowCreate(false)} style={styles.closeBtn}>
            <Ionicons name="close" size={16} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <Text style={styles.fieldLabel}>{t('parentChallengesScreen.challengeTitle')}</Text>
        <TextInput style={styles.input} placeholder="e.g. Fix a mistake you made" value={title} onChangeText={setTitle} placeholderTextColor="#B8AECC" />

        <Text style={styles.fieldLabel}>{t('parentChallengesScreen.description')}</Text>
        <TextInput style={[styles.input, styles.textArea]} placeholder={t('parentChallengesScreen.description')} value={desc} onChangeText={setDesc} multiline numberOfLines={3} placeholderTextColor="#B8AECC" />

        <Text style={styles.fieldLabel}>{t('parentChallengesScreen.duration')}</Text>
        <View style={styles.durationRow}>
          {DURATIONS.map(d => (
            <TouchableOpacity
              key={d}
              style={[styles.durationChip, duration === d && styles.durationChipActive]}
              onPress={() => setDuration(d)}
            >
              <Text style={[styles.durationChipText, duration === d && styles.durationChipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.fieldLabel}>{t('parentChallengesScreen.coinsReward')}: {cost} {t('parentChallengesScreen.coinsReward').split(':')[0].toLowerCase()}</Text>
        <View style={styles.sliderRow}>
          <Text style={styles.sliderMin}>10</Text>
          <View style={styles.sliderTrack}>
            <View style={[styles.sliderFill, { width: `${((cost - 10) / 190) * 100}%` }]} />
            {[10, 25, 50, 75, 100, 150, 200].map(v => (
              <TouchableOpacity key={v} onPress={() => setCost(v)} style={styles.sliderTick}>
                <Text style={[styles.sliderTickText, cost === v && styles.sliderTickActive]}>{v}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.sliderMax}>200</Text>
        </View>

        <PressableButton title={t('parentChallengesScreen.addChallenge')} onPress={handleCreate} fullWidth size="lg" style={{ marginTop: Spacing.xl }} />
      </Modal>

      {/* ─── Status Update Modal ─── */}
      <Modal visible={showStatus} onClose={() => setShowStatus(false)} variant="slideUp">
        {selected && (
          <>
            <View style={styles.statusHeader}>
              <View>
                <Text style={styles.statusTitle}>{selected.title}</Text>
                <CoinBadge amount={selected.cost} size="md" />
              </View>
              <TouchableOpacity style={styles.editBtn}>
                <Ionicons name="create-outline" size={20} color={Colors.primary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.statusSectionLabel}>{t('parentChallengesScreen.updateStatus')}</Text>

            <TouchableOpacity
              style={[styles.radioRow, statusVal === 'active' && styles.radioRowActive]}
              onPress={() => setStatusVal('active')}
            >
              <Ionicons name="close-circle-outline" size={22} color={Colors.usedRed} />
              <Text style={styles.radioLabel}>{t('parentChallengesScreen.incomplete')}</Text>
              <View style={[styles.radioCircle, statusVal === 'active' && styles.radioCircleActive]}>
                {statusVal === 'active' && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.radioRow, statusVal === 'completed' && styles.radioRowActive]}
              onPress={() => setStatusVal('completed')}
            >
              <Ionicons name="checkmark-circle-outline" size={22} color={Colors.successGreen} />
              <Text style={styles.radioLabel}>{t('parentChallengesScreen.completed')}</Text>
              <View style={[styles.radioCircle, statusVal === 'completed' && styles.radioCircleActive]}>
                {statusVal === 'completed' && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>

            {statusVal === 'completed' && (
              <View style={styles.coinAwardNote}>
                <Ionicons name="star" size={16} color={Colors.gold} style={{ marginRight: 6 }} />
                <Text style={styles.coinAwardText}>
                  {t('parentChallengesScreen.coinsWillBeAwarded', { cost: selected.cost })}
                </Text>
              </View>
            )}

            <PressableButton
              title={t('parentChallengesScreen.updateStatus')}
              onPress={handleStatusUpdate}
              fullWidth size="lg"
              style={{ marginTop: Spacing.xl }}
            />
          </>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerArea: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.md },
  bannerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDE0FF', borderRadius: Radius.full,
    paddingHorizontal: Spacing['2xl'], paddingVertical: Spacing.md,
    alignSelf: 'flex-start', borderWidth: 1, borderColor: '#DDD6FE', marginBottom: 6,
  },
  bannerText: { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.primary },
  headerSub:  { fontSize: Typography.size.sm, color: Colors.textSecondary },

  scroll: { padding: Spacing.xl, paddingBottom: 120 },

  emptyCard: { alignItems: 'center', paddingVertical: Spacing['4xl'] },
  emptyIconCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#EDE0FF', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
  emptyTitle: { fontSize: Typography.size.xl, fontWeight: Typography.weight.bold, color: Colors.textPrimary, textAlign: 'center' },
  emptySub:   { fontSize: Typography.size.sm, color: Colors.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 20 },

  sectionLabel: { fontSize: Typography.size.sm, fontWeight: Typography.weight.bold, color: Colors.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md },

  challengeCard: { marginBottom: Spacing.md },
  challengeTop:  { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#EDE0FF', alignItems: 'center', justifyContent: 'center' },
  challengeTitle: { fontSize: Typography.size.base, fontWeight: Typography.weight.bold, color: Colors.textPrimary, flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  challengeDuration: { fontSize: Typography.size.xs, color: Colors.textSecondary },
  challengeFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderColor: '#F3E8FF' },
  activeBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#DCFCE7', borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  activeBadgeText: { color: '#15803D', fontSize: Typography.size.xs, fontWeight: '700' },
  tapHintRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tapHint: { fontSize: Typography.size.xs, color: Colors.textSecondary },
  completedCard: { opacity: 0.7 },

  fab: {
    position: 'absolute', right: 24, bottom: 100,
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    ...Shadows.button,
  },

  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xl },
  modalTitle:  { fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold, color: Colors.textPrimary },
  closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center' },

  fieldLabel: { fontSize: Typography.size.sm, fontWeight: Typography.weight.semibold, color: Colors.textSecondary, marginBottom: 6, marginTop: Spacing.md },
  input: { borderWidth: 1.5, borderColor: '#DDD6FE', borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, fontSize: Typography.size.base, color: Colors.textPrimary },
  textArea: { height: 80, textAlignVertical: 'top' },

  durationRow: { flexDirection: 'row', gap: Spacing.sm },
  durationChip: { flex: 1, alignItems: 'center', paddingVertical: Spacing.md, borderRadius: Radius.md, borderWidth: 1.5, borderColor: '#DDD6FE', backgroundColor: Colors.cardBg },
  durationChipActive: { borderColor: Colors.primary, backgroundColor: '#EDE0FF' },
  durationChipText: { fontSize: Typography.size.sm, color: Colors.textSecondary, fontWeight: '600' },
  durationChipTextActive: { color: Colors.primary },

  rewardTypeRow: { flexDirection: 'row', gap: Spacing.md },
  rewardTypeCard: { flex: 1, alignItems: 'center', paddingVertical: Spacing.xl, borderRadius: Radius.lg, borderWidth: 2, borderColor: '#DDD6FE', backgroundColor: Colors.cardBg },
  rewardTypeCardActive: { borderColor: Colors.secondary, backgroundColor: '#EDE0FF' },
  rewardTypeLabel: { fontSize: Typography.size.xs, fontWeight: '600', color: Colors.textPrimary, textAlign: 'center' },

  sliderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: Spacing.sm },
  sliderMin: { fontSize: Typography.size.xs, color: Colors.textSecondary },
  sliderMax: { fontSize: Typography.size.xs, color: Colors.textSecondary },
  sliderTrack: { flex: 1, height: 8, backgroundColor: '#EDE0FF', borderRadius: Radius.full, overflow: 'hidden', flexDirection: 'row', position: 'relative', alignItems: 'center' },
  sliderFill: { height: '100%', backgroundColor: Colors.secondary, borderRadius: Radius.full, position: 'absolute', left: 0 },
  sliderTick: { flex: 1, alignItems: 'center' },
  sliderTickText: { fontSize: 9, color: Colors.textSecondary },
  sliderTickActive: { color: Colors.primary, fontWeight: '700' },

  rewardNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  iconPickerBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EDE0FF', borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: '#DDD6FE' },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.sm },
  iconOption: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center' },
  iconOptionActive: { backgroundColor: '#DDD6FE', borderWidth: 2, borderColor: Colors.secondary },

  statusHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: Spacing.xl, gap: 12 },
  statusTitle:  { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.textPrimary, marginBottom: 8 },
  editBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#EDE0FF', alignItems: 'center', justifyContent: 'center' },
  statusSectionLabel: { fontSize: Typography.size.sm, fontWeight: '700', color: Colors.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md },

  radioRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: Spacing.lg, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: '#DDD6FE', marginBottom: Spacing.md },
  radioRowActive: { borderColor: Colors.secondary, backgroundColor: '#EDE0FF' },
  radioLabel: { flex: 1, fontSize: Typography.size.base, fontWeight: '600', color: Colors.textPrimary },
  radioCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#DDD6FE', alignItems: 'center', justifyContent: 'center' },
  radioCircleActive: { borderColor: Colors.secondary },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.secondary },

  coinAwardNote: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7', borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.gold },
  coinAwardText: { fontSize: Typography.size.sm, color: '#92400E', fontWeight: '600' },
});
