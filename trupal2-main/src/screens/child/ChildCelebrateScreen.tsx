import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useTruePal } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';
import Modal from '../../components/Modal';
import PressableButton from '../../components/PressableButton';
import CoinBadge from '../../components/CoinBadge';

function GumballMachine({ size = 90 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size * 1.4, alignItems: 'center' }}>
      {/* Globe */}
      <View style={[styles.gumballGlobe, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={{ fontSize: size * 0.45 }}>🍬</Text>
      </View>
      {/* Stand */}
      <View style={[styles.gumballBase, { width: size * 0.35, height: size * 0.4 }]} />
      <View style={[styles.gumballFoot, { width: size * 0.55, height: size * 0.1 }]} />
    </View>
  );
}

export default function ChildCelebrateScreen() {
  const { t } = useTranslation();
  const { rewards, childCoins, redeemReward } = useTruePal();
  const [selectedRewardId, setSelectedRewardId] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [redeemedReward, setRedeemedReward] = useState<typeof rewards[0] | null>(null);

  const availableRewards = rewards.filter(r => r.status === 'available');
  const usedRewards = rewards.filter(r => r.status === 'used');
  const selectedReward = availableRewards.find(r => r.id === selectedRewardId) ?? availableRewards[0] ?? null;

  const handleRedeem = () => {
    if (!selectedReward) return;
    if (childCoins < selectedReward.cost) {
      Alert.alert(
        t('childCelebrateScreen.notEnoughCoins'),
        t('childCelebrateScreen.youNeed', { cost: selectedReward.cost, available: childCoins }),
      );
      return;
    }
    redeemReward(selectedReward.id);
    setRedeemedReward(selectedReward);
    setShowSuccess(true);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" />

      {/* Header */}
      <LinearGradient
        colors={['#7C3AED', Colors.secondary, '#A855F7']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>{t('childCelebrateScreen.celebrate')}</Text>
        <Text style={styles.headerSub}>{t('childCelebrateScreen.youEarned')}</Text>
        <View style={styles.headerCoinRow}>
          <Text style={styles.headerCoinLabel}>{t('childCelebrateScreen.yourBalance')}</Text>
          <View style={styles.headerCoinBadge}>
            <Text style={styles.headerCoinIcon}>🪙</Text>
            <Text style={styles.headerCoinValue}>{childCoins}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Prizes Grid */}
        <Text style={styles.sectionTitle}>{t('childCelebrateScreen.choosePrize')}</Text>

        {availableRewards.length === 0 && (
          <Card variant="lavender" style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🎁</Text>
            <Text style={styles.emptyTitle}>{t('childCelebrateScreen.noRewardsAvailable')}</Text>
            <Text style={styles.emptySub}>{t('childCelebrateScreen.askParentAddPrizes')}</Text>
          </Card>
        )}

        <View style={styles.grid}>
          {availableRewards.map(reward => (
            <TouchableOpacity
              key={reward.id}
              style={[
                styles.rewardCard,
                selectedRewardId === reward.id && styles.rewardCardSelected,
                childCoins < reward.cost && styles.rewardCardDisabled,
              ]}
              onPress={() => setSelectedRewardId(reward.id)}
              activeOpacity={0.85}
            >
              {selectedRewardId === reward.id && (
                <View style={styles.selectedBadge}>
                  <Text style={styles.selectedBadgeText}>✓</Text>
                </View>
              )}

              {/* Gumball machine or emoji */}
              <View style={styles.rewardIconWrapper}>
                {reward.id === 'r1' ? (
                  <GumballMachine size={70} />
                ) : (
                  <Text style={{ fontSize: 56 }}>{reward.icon}</Text>
                )}
              </View>

              <Text style={styles.rewardName}>{reward.name}</Text>
              <CoinBadge amount={reward.cost} size="sm" />

              {childCoins < reward.cost && (
                <View style={styles.insufficientBadge}>
                  <Text style={styles.insufficientText}>{t('childCelebrateScreen.need', { amount: reward.cost - childCoins })}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* CTA */}
        {availableRewards.length > 0 && (
          <PressableButton
            title={t('childCelebrateScreen.redeemReward')}
            onPress={handleRedeem}
            fullWidth
            size="lg"
            style={styles.redeemBtn}
          />
        )}

        {/* Redeemed Section */}
        {usedRewards.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: Spacing['2xl'] }]}>{t('childCelebrateScreen.redeemedPrizes')}</Text>
            {usedRewards.map(reward => (
              <Card key={reward.id} style={styles.redeemedCard}>
                <View style={styles.redeemedRow}>
                  <View style={styles.redeemedIconBox}>
                    <Text style={{ fontSize: 28 }}>{reward.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.redeemedName}>{reward.name}</Text>
                    <View style={styles.redeemedBadgeRow}>
                      <View style={styles.redeemedBadge}>
                        <Text style={styles.redeemedBadgeText}>{t('rewards.redeemed')}</Text>
                      </View>
                    </View>
                  </View>
                  <CoinBadge amount={reward.cost} size="sm" />
                </View>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      {/* ─── Success Modal ─── */}
      <Modal visible={showSuccess} onClose={() => setShowSuccess(false)} variant="center">
        <View style={styles.successContent}>
          {/* Dim overlay glow */}
          <LinearGradient
            colors={['#EDE0FF', '#DDD6FE']}
            style={styles.successGlow}
          />

          <TouchableOpacity
            style={styles.successClose}
            onPress={() => setShowSuccess(false)}
          >
            <Text style={styles.successCloseText}>✕</Text>
          </TouchableOpacity>

          {/* Big celebration graphic */}
          <View style={styles.celebrationGraphic}>
            {redeemedReward?.id === 'r1' ? (
              <GumballMachine size={110} />
            ) : (
              <Text style={{ fontSize: 90 }}>{redeemedReward?.icon ?? '🎁'}</Text>
            )}
          </View>

          {/* Confetti */}
          <Text style={styles.confetti}>🎊 🎉 🎊 🎉 🎊</Text>

          <Text style={styles.successTitle}>{t('childCelebrateScreen.huuray')}</Text>
          <Text style={styles.successDesc}>
            {t('childCelebrateScreen.congratulations')}
          </Text>

          <View style={styles.successRewardChip}>
            <Text style={{ fontSize: 20 }}>{redeemedReward?.icon ?? '🎁'}</Text>
            <Text style={styles.successRewardName}>{redeemedReward?.name ?? 'Reward'}</Text>
          </View>

          <PressableButton
            title={t('childCelebrateScreen.woohoo')}
            onPress={() => setShowSuccess(false)}
            fullWidth
            size="lg"
            style={{ marginTop: Spacing.xl }}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['2xl'],
  },
  headerTitle: {
    fontSize: Typography.size['2xl'],
    fontWeight: Typography.weight.extrabold,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSub: {
    fontSize: Typography.size.sm,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: Spacing.lg,
  },
  headerCoinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerCoinLabel: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: Typography.size.sm,
    fontWeight: '500',
  },
  headerCoinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
  },
  headerCoinIcon: { fontSize: 18 },
  headerCoinValue: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.extrabold,
    color: Colors.gold,
  },

  scroll: { padding: Spacing.xl, paddingBottom: 100 },
  sectionTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    textAlign: 'auto',
  },

  emptyCard: { alignItems: 'center', paddingVertical: Spacing['4xl'] },
  emptyIcon: { fontSize: 52, marginBottom: Spacing.md },
  emptyTitle: { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.textPrimary, textAlign: 'center' },
  emptySub: { fontSize: Typography.size.sm, color: Colors.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 20 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md, marginBottom: Spacing['2xl'] },

  rewardCard: {
    width: '47%',
    backgroundColor: Colors.cardBg,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    ...Shadows.card,
    position: 'relative',
  },
  rewardCardSelected: {
    borderColor: Colors.secondary,
    backgroundColor: '#EDE0FF',
  },
  rewardCardDisabled: {
    opacity: 0.65,
  },
  selectedBadge: {
    position: 'absolute', top: 10,
    end: 10,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: Colors.secondary,
    alignItems: 'center', justifyContent: 'center',
  },
  selectedBadgeText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  rewardIconWrapper: {
    width: 90, height: 90,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  rewardName: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  insufficientBadge: {
    marginTop: Spacing.sm,
    backgroundColor: '#FEE2E2',
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  insufficientText: {
    fontSize: Typography.size.xs,
    color: Colors.usedRed,
    fontWeight: '600',
  },

  redeemBtn: {
    backgroundColor: Colors.primary,
    marginTop: Spacing.md,
  },

  // Redeemed section
  redeemedCard: { marginBottom: Spacing.md },
  redeemedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  redeemedIconBox: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: '#DCFCE7',
    alignItems: 'center', justifyContent: 'center',
  },
  redeemedName: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    marginBottom: 4,
    textAlign: 'auto',
  },
  redeemedBadgeRow: { flexDirection: 'row' },
  redeemedBadge: {
    backgroundColor: '#DCFCE7',
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  redeemedBadgeText: {
    fontSize: Typography.size.xs,
    color: '#15803D',
    fontWeight: '700',
  },

  // Gumball machine
  gumballGlobe: {
    backgroundColor: '#EDE0FF',
    borderWidth: 3,
    borderColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.hexNode,
  },
  gumballBase: {
    backgroundColor: Colors.secondary,
    borderRadius: 4,
    marginTop: -2,
  },
  gumballFoot: {
    backgroundColor: Colors.primary,
    borderRadius: 4,
    marginTop: 2,
  },

  // Success modal
  successContent: { alignItems: 'center', position: 'relative', overflow: 'hidden' },
  successGlow: {
    position: 'absolute', top: -30, left: -30, right: -30, height: 160,
    borderRadius: 60,
    opacity: 0.6,
  },
  successClose: {
    position: 'absolute', top: 0,
    end: 0,
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center',
    zIndex: 10,
  },
  successCloseText: { color: Colors.textPrimary, fontSize: 14, fontWeight: '700' },

  celebrationGraphic: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confetti: {
    fontSize: 22,
    letterSpacing: 2,
    marginBottom: Spacing.lg,
  },
  successTitle: {
    fontSize: Typography.size['3xl'],
    fontWeight: Typography.weight.extrabold,
    color: Colors.primary,
    fontFamily: 'serif',
    marginBottom: Spacing.md,
  },
  successDesc: {
    fontSize: Typography.size.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xl,
  },
  successRewardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#EDE0FF',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  successRewardName: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
  },
});
