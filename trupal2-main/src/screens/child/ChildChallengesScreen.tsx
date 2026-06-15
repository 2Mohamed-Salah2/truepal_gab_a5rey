import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useTruePal, Challenge } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';
import Modal from '../../components/Modal';
import PressableButton from '../../components/PressableButton';
import CoinBadge from '../../components/CoinBadge';

export default function ChildChallengesScreen() {
  const { t } = useTranslation();
  const { challenges, updateChallengeStatus, startChallenge, toggleChallengeDay } = useTruePal();

  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [showRewardModal, setShowRewardModal] = useState<Challenge | null>(null);

  const availableChallenges = challenges.filter(c => c.status === 'active' && !c.inProgress);
  const inProgressChallenges = challenges.filter(c => c.status === 'active' && c.inProgress);
  const pendingChallenges = challenges.filter(c => c.status === 'pending_approval');
  const completedChallenges = challenges.filter(c => c.status === 'completed');

  const getProgress = (challenge: Challenge) => {
    const total = challenge.duration === '3 Days' ? 3 : challenge.duration === '1 Week' ? 7 : 14;
    const done = challenge.completedDays.length;
    return { total, done, pct: Math.round((done / total) * 100) };
  };

  const handleUnlockReward = () => {
    if (selectedChallenge) {
      updateChallengeStatus(selectedChallenge.id, 'pending_approval');
    }
    Alert.alert(
      t('childChallengesScreen.validationSent'),
      t('childChallengesScreen.parentNotified'),
      [{ text: t('childChallengesScreen.awesome'), style: 'default' }],
    );
    setSelectedChallenge(null);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.headerArea}>
        <View style={styles.bannerPill}>
          <Text style={styles.bannerText}>{t('childChallengesScreen.challenges')}</Text>
        </View>
        <Text style={styles.headerSub}>{t('childChallengesScreen.completeMissions')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Available Challenges */}
        {availableChallenges.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>{t('childChallengesScreen.available')}</Text>
            {availableChallenges.map(ch => {
              const { total, done, pct } = getProgress(ch);
              return (
                <Card key={ch.id} style={styles.challengeCard}>
                  <View style={styles.challengeTop}>
                    <View style={styles.challengeIconBox}>
                      <Text style={{ fontSize: 24 }}>{ch.rewardIcon}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.challengeTitle}>{ch.title}</Text>
                      <Text style={styles.challengeMeta}>⏰ {ch.daysLeft} {t('childChallengesScreen.daysRemaining')}</Text>
                    </View>
                    <CoinBadge amount={ch.cost} size="sm" />
                  </View>

                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={styles.showRewardBtn}
                      onPress={() => setShowRewardModal(ch)}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.showRewardText}>{t('childChallengesScreen.showReward')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.startBtn}
                      onPress={() => {
                        startChallenge(ch.id);
                        setSelectedChallenge(ch);
                      }}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.startBtnText}>{t('childChallengesScreen.startBtn')}</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            })}
          </>
        )}

        {/* In-Progress Challenges */}
        {inProgressChallenges.length > 0 && (
          <>
            {/* Playful intentional typo as per spec */}
            <Text style={styles.sectionLabel}>{t('childChallengesScreen.challengesInProgress')}</Text>
            {inProgressChallenges.map(ch => {
              const { total, done, pct } = getProgress(ch);
              return (
                <Card key={ch.id} style={styles.challengeCard}>
                  <View style={styles.challengeTop}>
                    <View style={styles.challengeIconBox}>
                      <Text style={{ fontSize: 24 }}>{ch.rewardIcon}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.challengeTitle}>{ch.title}</Text>
                      <Text style={styles.challengeMeta}>⏰ {ch.daysLeft} {t('childChallengesScreen.daysLeft')}</Text>
                    </View>
                    <CoinBadge amount={ch.cost} size="sm" />
                  </View>

                  {/* Progress bar */}
                  <View style={styles.progressRow}>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pct}%` }]} />
                    </View>
                    <Text style={styles.progressPct}>{pct}%</Text>
                  </View>

                  <TouchableOpacity
                    style={styles.continueBtn}
                    onPress={() => setSelectedChallenge(ch)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.continueBtnText}>{t('childChallengesScreen.continueBtn')}</Text>
                  </TouchableOpacity>
                </Card>
              );
            })}
          </>
        )}

        {/* Pending Validation */}
        {pendingChallenges.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: Colors.warningOrange }]}>{t('childChallengesScreen.waitingValidation')}</Text>
            {pendingChallenges.map(ch => (
              <Card key={ch.id} style={[styles.challengeCard, { opacity: 0.7 }]}>
                <View style={styles.challengeTop}>
                  <View style={[styles.challengeIconBox, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={{ fontSize: 24 }}>{ch.rewardIcon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.challengeTitle}>{ch.title}</Text>
                    <Text style={styles.challengeMeta}>{t('childChallengesScreen.sentToParent')}</Text>
                  </View>
                </View>
              </Card>
            ))}
          </>
        )}

        {/* Completed Challenges */}
        {completedChallenges.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: Colors.successGreen }]}>{t('childChallengesScreen.completed')}</Text>
            {completedChallenges.map(ch => (
              <Card key={ch.id} style={[styles.challengeCard, { opacity: 0.7 }]}>
                <View style={styles.challengeTop}>
                  <View style={[styles.challengeIconBox, { backgroundColor: '#DCFCE7' }]}>
                    <Text style={{ fontSize: 24 }}>{ch.rewardIcon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.challengeTitle, { color: Colors.textSecondary }]}>{ch.title}</Text>
                    <Text style={styles.challengeMeta}>{t('childChallengesScreen.coinsAwarded', { cost: ch.cost })}</Text>
                  </View>
                </View>
              </Card>
            ))}
          </>
        )}

        {/* Empty state */}
        {availableChallenges.length === 0 && inProgressChallenges.length === 0 && pendingChallenges.length === 0 && completedChallenges.length === 0 && (
          <Card variant="lavender" style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🎯</Text>
            <Text style={styles.emptyTitle}>{t('childChallengesScreen.noChallengesYet')}</Text>
            <Text style={styles.emptySub}>
              {t('childChallengesScreen.askParentChallenges')}
            </Text>
          </Card>
        )}
      </ScrollView>

      {/* ─── Challenge Progression Modal ─── */}
      <Modal
        visible={selectedChallenge !== null}
        onClose={() => setSelectedChallenge(null)}
        variant="slideUp"
        scrollable
      >
        {selectedChallenge && (() => {
          // Re-find challenge to get latest state
          const currentCh = challenges.find(c => c.id === selectedChallenge.id) || selectedChallenge;
          const { total, done, pct } = getProgress(currentCh);
          const days = currentCh.completedDays;
          return (
            <>
              <View style={styles.streakHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.streakTitle}>{currentCh.title}</Text>
                  <CoinBadge amount={currentCh.cost} size="sm" />
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedChallenge(null)}
                  style={styles.closeBtn}
                >
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Progress */}
              <View style={styles.progressRow}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                </View>
                <Text style={styles.progressPct}>{pct}%</Text>
              </View>

              <Text style={styles.streakSectionLabel}>{t('childChallengesScreen.dailyCheckIn')}</Text>

              {Array.from({ length: total }).map((_, i) => {
                const done = days.includes(i);
                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.dayRow, done && styles.dayRowDone]}
                    onPress={() => toggleChallengeDay(currentCh.id, i)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.dayCheckbox, done && styles.dayCheckboxDone]}>
                      {done && <Text style={styles.checkMark}>✓</Text>}
                    </View>
                    <Text style={[styles.dayLabel, done && styles.dayLabelDone]}>
                      {t('childChallengesScreen.day', { number: i + 1 })}
                    </Text>
                    {done && <Text style={{ fontSize: 16 }}>⭐</Text>}
                  </TouchableOpacity>
                );
              })}

              {/* Unlock Reward */}
              <View style={styles.unlockRow}>
                <TouchableOpacity
                  style={[styles.unlockBtn, done < total && styles.unlockBtnDisabled]}
                  onPress={done >= total ? handleUnlockReward : () =>
                    Alert.alert(t('childChallengesScreen.keepGoing'), t('childChallengesScreen.completeDays', { total }))
                  }
                  activeOpacity={0.85}
                >
                  <Text style={styles.unlockBtnText}>
                    {done >= total ? t('childChallengesScreen.unlockReward') : `🔐 ${total - done} ${t('childChallengesScreen.daysLeftChallenge').split(' {remaining} ')[1]}`}
                  </Text>
                </TouchableOpacity>
                <View style={styles.rewardIcon}>
                  <Text style={{ fontSize: 32 }}>{currentCh.rewardIcon}</Text>
                </View>
              </View>
            </>
          );
        })()}
      </Modal>

      {/* ─── Show Reward Modal ─── */}
      <Modal
        visible={showRewardModal !== null}
        onClose={() => setShowRewardModal(null)}
        variant="center"
      >
        {showRewardModal && (
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 60, marginBottom: Spacing.lg }}>{showRewardModal.rewardIcon}</Text>
            <Text style={styles.rewardModalTitle}>{showRewardModal.rewardName}</Text>
            <Text style={styles.rewardModalSub}>
              {t('childChallengesScreen.earnReward', { title: showRewardModal.title })}
            </Text>
            <CoinBadge amount={showRewardModal.cost} size="lg" />
            <PressableButton
              title={t('childChallengesScreen.gotIt')}
              onPress={() => setShowRewardModal(null)}
              fullWidth
              size="lg"
              style={{ marginTop: Spacing.xl }}
            />
          </View>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  headerArea: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.md },
  bannerPill: {
    backgroundColor: '#EDE0FF', borderRadius: Radius.full,
    paddingHorizontal: Spacing['2xl'], paddingVertical: Spacing.md,
    alignSelf: 'flex-start', borderWidth: 1, borderColor: '#DDD6FE', marginBottom: 6,
  },
  bannerText: { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.primary },
  headerSub: { fontSize: Typography.size.sm, color: Colors.textSecondary },

  scroll: { padding: Spacing.xl, paddingBottom: 120 },

  sectionLabel: {
    fontSize: Typography.size.sm, fontWeight: Typography.weight.bold,
    color: Colors.secondary, textTransform: 'uppercase', letterSpacing: 1,
    marginBottom: Spacing.md, marginTop: Spacing.sm,
  },

  challengeCard: { marginBottom: Spacing.md },
  challengeTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  challengeIconBox: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: '#EDE0FF', alignItems: 'center', justifyContent: 'center',
  },
  challengeTitle: {
    fontSize: Typography.size.base, fontWeight: Typography.weight.bold,
    color: Colors.textPrimary, marginBottom: 2,
    textAlign: 'auto',
  },
  challengeMeta: { fontSize: Typography.size.xs, color: Colors.textSecondary, textAlign: 'auto' },

  cardActions: {
    flexDirection: 'row', gap: Spacing.md,
    marginTop: Spacing.md,
  },
  showRewardBtn: {
    flex: 1, alignItems: 'center',
    backgroundColor: '#F472B6',
    borderRadius: Radius.full,
    paddingVertical: Spacing.md,
  },
  showRewardText: { color: '#FFFFFF', fontWeight: Typography.weight.bold, fontSize: Typography.size.sm },

  startBtn: {
    flex: 1, alignItems: 'center',
    backgroundColor: Colors.successGreen,
    borderRadius: Radius.full,
    paddingVertical: Spacing.md,
  },
  startBtnText: { color: '#FFFFFF', fontWeight: Typography.weight.bold, fontSize: Typography.size.sm },

  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.md, gap: 10 },
  progressTrack: { flex: 1, height: 8, backgroundColor: '#EDE0FF', borderRadius: Radius.full, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.warningOrange, borderRadius: Radius.full },
  progressPct: { fontSize: Typography.size.xs, fontWeight: '700', color: Colors.textSecondary, minWidth: 34 },

  continueBtn: {
    marginTop: Spacing.md, alignItems: 'center',
    backgroundColor: Colors.warningOrange,
    borderRadius: Radius.full, paddingVertical: Spacing.md,
    ...Shadows.button,
  },
  continueBtnText: { color: '#FFFFFF', fontWeight: Typography.weight.bold, fontSize: Typography.size.sm },

  emptyCard: { alignItems: 'center', paddingVertical: Spacing['4xl'] },
  emptyIcon: { fontSize: 52, marginBottom: Spacing.md },
  emptyTitle: { fontSize: Typography.size.xl, fontWeight: Typography.weight.bold, color: Colors.textPrimary },
  emptySub: { fontSize: Typography.size.sm, color: Colors.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 20 },

  // Streak modal
  streakHeader: {
    flexDirection: 'row', alignItems: 'flex-start',
    justifyContent: 'space-between', marginBottom: Spacing.xl, gap: 12,
  },
  streakTitle: {
    fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold,
    color: Colors.textPrimary, marginBottom: 8,
  },
  closeBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center',
  },
  closeText: { color: Colors.textPrimary, fontSize: 14, fontWeight: '700' },

  streakSectionLabel: {
    fontSize: Typography.size.sm, fontWeight: '700', color: Colors.secondary,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md, marginTop: Spacing.xl,
  },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: '#F9F7FF', marginBottom: Spacing.sm },
  dayRowDone: { backgroundColor: '#EDE0FF' },
  dayCheckbox: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#DDD6FE', alignItems: 'center', justifyContent: 'center' },
  dayCheckboxDone: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  checkMark: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  dayLabel: { flex: 1, fontSize: Typography.size.base, color: Colors.textPrimary, fontWeight: '500' },
  dayLabelDone: { color: Colors.secondary, fontWeight: '700' },

  unlockRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: Spacing.md, marginTop: Spacing.xl,
  },
  unlockBtn: {
    flex: 1, alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full, paddingVertical: Spacing.lg,
    ...Shadows.button,
  },
  unlockBtnDisabled: { backgroundColor: Colors.gray400 },
  unlockBtnText: { color: '#FFFFFF', fontWeight: Typography.weight.bold, fontSize: Typography.size.base },
  rewardIcon: {
    width: 60, height: 60, borderRadius: 16,
    backgroundColor: '#EDE0FF', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#DDD6FE',
  },

  rewardModalTitle: { fontSize: Typography.size.xl, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.md },
  rewardModalSub: { fontSize: Typography.size.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: Spacing.xl },
});
