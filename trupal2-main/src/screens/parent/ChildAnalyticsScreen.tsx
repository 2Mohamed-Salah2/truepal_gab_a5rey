import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTruePal } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';
import TagPill from '../../components/TagPill';
import ProgressBar from '../../components/ProgressBar';

export default function ChildAnalyticsScreen({ navigation, route }: any) {
  const { t } = useTranslation();
  const {
    analytics, childCoins, challenges, startedSkills, rewards, stories,
  } = useTruePal();
  const childName = route?.params?.childName ?? 'Sama';

  // ── Derived stats ──
  const completedChallenges = challenges.filter(c => c.status === 'completed').length;
  const activeChallenges = challenges.filter(c => c.status === 'active').length;
  const pendingChallenges = challenges.filter(c => c.status === 'pending_approval').length;
  const totalChallenges = challenges.length;

  const completedSkills = startedSkills.filter(s => s.progress >= 100).length;
  const inProgressSkills = startedSkills.filter(s => s.progress > 0 && s.progress < 100).length;
  const totalSkillsStarted = startedSkills.length;

  const redeemedRewards = rewards.filter(r => r.status === 'used').length;
  const availableRewards = rewards.filter(r => r.status === 'available').length;

  const storiesRead = stories.filter(s => s.completed).length;

  const overallProgress = totalChallenges > 0
    ? Math.round((completedChallenges / totalChallenges) * 100)
    : 0;

  // Streak: simulate from challenge completedDays
  const weekDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const streakActive = challenges.reduce((acc, ch) => {
    ch.completedDays.forEach(d => { if (d < 7) acc[d] = true; });
    return acc;
  }, {} as Record<number, boolean>);
  const streakCount = Object.keys(streakActive).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" />

      {/* ── Gradient Header ── */}
      <LinearGradient
        colors={['#6D28D9', Colors.secondary, '#A855F7']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle}>{t('childAnalyticsScreen.analytics')}</Text>
          <Text style={styles.headerSub}>{t('childAnalyticsScreen.performanceOverview')}</Text>
        </View>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Overview Stat Cards ── */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#FEF3C7' }]}>
              <MaterialCommunityIcons name="gold" size={22} color={Colors.gold} />
            </View>
            <Text style={styles.statValue}>{childCoins}</Text>
            <Text style={styles.statLabel}>{t('childAnalyticsScreen.totalCoins')}</Text>
          </Card>
          <Card style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="trophy" size={20} color={Colors.successGreen} />
            </View>
            <Text style={styles.statValue}>{completedChallenges}</Text>
            <Text style={styles.statLabel}>{t('childAnalyticsScreen.challengesDone')}</Text>
          </Card>
          <Card style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#EDE0FF' }]}>
              <Ionicons name="star" size={20} color={Colors.secondary} />
            </View>
            <Text style={styles.statValue}>{completedSkills}</Text>
            <Text style={styles.statLabel}>{t('childAnalyticsScreen.skillsMastered')}</Text>
          </Card>
          <Card style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#FCE7F3' }]}>
              <Ionicons name="book" size={20} color="#EC4899" />
            </View>
            <Text style={styles.statValue}>{storiesRead}</Text>
            <Text style={styles.statLabel}>{t('childAnalyticsScreen.storiesRead')}</Text>
          </Card>
        </View>

        {/* ── Overall Progress ── */}
        {/* <Card style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View>
              <Text style={styles.progressTitle}>{t('childAnalyticsScreen.overallProgress')}</Text>
              <Text style={styles.progressSub}>{t('childAnalyticsScreen.challengeCompletion')}</Text>
            </View>
            <View style={styles.progressPctCircle}>
              <Text style={styles.progressPctText}>{overallProgress}%</Text>
            </View>
          </View>
          <ProgressBar progress={overallProgress} color={Colors.secondary} height={10} />
          <View style={styles.progressLegendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.successGreen }]} />
              <Text style={styles.legendText}>{completedChallenges} {t('childAnalyticsScreen.completed')}</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.warningOrange }]} />
              <Text style={styles.legendText}>{pendingChallenges} {t('childAnalyticsScreen.pending')}</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#93C5FD' }]} />
              <Text style={styles.legendText}>{activeChallenges} {t('childAnalyticsScreen.active')}</Text>
            </View>
          </View>
        </Card> */}

        {/* ── Challenge Breakdown Bars ── */}
        <Card style={styles.breakdownCard}>
          <Text style={styles.sectionTitle}>{t('childAnalyticsScreen.challengeBreakdown')}</Text>
          {totalChallenges === 0 ? (
            <Text style={styles.emptyText}>{t('childAnalyticsScreen.noChallenges')}</Text>
          ) : (
            <>
              <BarRow label={t('childAnalyticsScreen.completed')} value={completedChallenges} total={totalChallenges} color={Colors.successGreen} />
              <BarRow label={t('childAnalyticsScreen.pending')} value={pendingChallenges} total={totalChallenges} color={Colors.warningOrange} />
              <BarRow label={t('childAnalyticsScreen.active')} value={activeChallenges} total={totalChallenges} color="#93C5FD" />
            </>
          )}
        </Card>

        {/* ── Skills Progress ── */}
        <Card style={styles.breakdownCard}>
          <Text style={styles.sectionTitle}>{t('childAnalyticsScreen.skillsProgress')}</Text>
          {totalSkillsStarted === 0 ? (
            <Text style={styles.emptyText}>{t('childAnalyticsScreen.noSkillsStarted')}</Text>
          ) : (
            <>
              {startedSkills.map(ss => (
                <View key={ss.skillId} style={styles.skillRow}>
                  <View style={styles.skillInfo}>
                    <Text style={styles.skillName} numberOfLines={1}>{ss.title}</Text>
                    <Text style={styles.skillMeta}>
                      Level {ss.level} · {ss.daysLeft} days left
                    </Text>
                  </View>
                  <View style={styles.skillBarWrap}>
                    <ProgressBar
                      progress={ss.progress}
                      color={ss.progress >= 100 ? Colors.successGreen : Colors.gold}
                      height={6}
                    />
                  </View>
                  <Text style={styles.skillPct}>{ss.progress}%</Text>
                </View>
              ))}
              <View style={styles.skillSummaryRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.successGreen }]} />
                  <Text style={styles.legendText}>{completedSkills} {t('childAnalyticsScreen.mastered')}</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.gold }]} />
                  <Text style={styles.legendText}>{inProgressSkills} {t('childAnalyticsScreen.inProgress')}</Text>
                </View>
              </View>
            </>
          )}
        </Card>

        {/* ── Rewards Activity ── */}
        <Card style={styles.breakdownCard}>
          <View style={styles.rewardHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>{t('childAnalyticsScreen.rewardsActivity')}</Text>
              <Text style={styles.sectionSub}>{t('childAnalyticsScreen.coinsBeingSpent')}</Text>
            </View>
            <View style={styles.coinPill}>
              <MaterialCommunityIcons name="gold" size={16} color={Colors.gold} />
              <Text style={styles.coinPillText}>{childCoins}</Text>
            </View>
          </View>
          <View style={styles.rewardStatsRow}>
            <View style={styles.rewardStat}>
              <View style={[styles.rewardStatIcon, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="gift" size={18} color={Colors.successGreen} />
              </View>
              <Text style={styles.rewardStatValue}>{redeemedRewards}</Text>
              <Text style={styles.rewardStatLabel}>{t('childAnalyticsScreen.redeemed')}</Text>
            </View>
            <View style={styles.rewardDivider} />
            <View style={styles.rewardStat}>
              <View style={[styles.rewardStatIcon, { backgroundColor: '#EDE0FF' }]}>
                <Ionicons name="pricetag" size={18} color={Colors.secondary} />
              </View>
              <Text style={styles.rewardStatValue}>{availableRewards}</Text>
              <Text style={styles.rewardStatLabel}>{t('childAnalyticsScreen.available')}</Text>
            </View>
            <View style={styles.rewardDivider} />
            <View style={styles.rewardStat}>
              <View style={[styles.rewardStatIcon, { backgroundColor: '#FEF3C7' }]}>
                <MaterialCommunityIcons name="gold" size={18} color={Colors.gold} />
              </View>
              <Text style={styles.rewardStatValue}>{rewards.reduce((sum, r) => r.status === 'used' ? sum + r.cost : sum, 0)}</Text>
              <Text style={styles.rewardStatLabel}>{t('childAnalyticsScreen.coinsSpent')}</Text>
            </View>
          </View>
        </Card>

        {/* ── Weekly Activity Streak ── */}
        <Card style={styles.streakCard}>
          <View style={styles.streakHeaderRow}>
            <Ionicons name="flame" size={22} color={Colors.warningOrange} />
            <Text style={styles.sectionTitle}>{t('childAnalyticsScreen.weeklyActivity')}</Text>
          </View>
          <View style={styles.streakDots}>
            {weekDays.map((d, i) => (
              <View key={i} style={styles.streakDayCol}>
                <View style={[
                  styles.streakDot,
                  streakActive[i] && styles.streakDotActive,
                ]}>
                  {streakActive[i] && (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  )}
                </View>
                <Text style={[
                  styles.streakDay,
                  streakActive[i] && styles.streakDayActive,
                ]}>{d}</Text>
              </View>
            ))}
          </View>
          <View style={styles.streakNoteRow}>
            <Ionicons name="flame" size={16} color={Colors.warningOrange} />
            <Text style={styles.streakNote}>
              {streakCount > 0 ? `${streakCount}-${t('childAnalyticsScreen.dayStreak')}` : t('childAnalyticsScreen.noActivityThisWeek')}
            </Text>
          </View>
        </Card>

        {/* ── AI Emotional Insights ── */}
        <Card variant="lavender" style={styles.insightsCard}>
          <View style={styles.insightsHeader}>
            <View style={styles.brainCircle}>
              <Ionicons name="bulb" size={24} color={Colors.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.insightsTitle}>{t('childAnalyticsScreen.aiInsights')}</Text>
              <Text style={styles.insightsSub}>{t('childAnalyticsScreen.insightsFromAI')}</Text>
            </View>
          </View>
          <View style={styles.insightsList}>
            {analytics.emotionalInsights.map((insight, i) => (
              <View key={i} style={styles.insightPill}>
                <View style={styles.insightDotIcon}>
                  <Ionicons name="sparkles" size={14} color={Colors.secondary} />
                </View>
                <Text style={styles.insightText}>{insight}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* ── Common Topics ── */}
        <Card style={styles.topicsCard}>
          <View style={styles.topicsHeaderRow}>
            <Ionicons name="chatbubbles" size={20} color={Colors.primary} />
            <Text style={styles.sectionTitle}>{t('childAnalyticsScreen.commonTopics')}</Text>
          </View>
          <Text style={styles.topicsSub}>{t('childAnalyticsScreen.lovesTalking', { name: childName })}</Text>
          <View style={styles.topicsCloud}>
            {analytics.commonTopics.map((topic, i) => (
              <TagPill key={i} label={topic.label} color={topic.color} />
            ))}
          </View>
        </Card>

        {/* ── Encouragement Note ── */}
        <LinearGradient
          colors={['#EDE0FF', '#DDD6FE']}
          style={styles.noteCard}
        >
          <View style={styles.noteIconCircle}>
            <Ionicons name="heart" size={22} color={Colors.secondary} />
          </View>
          <Text style={styles.noteText}>
            {t('childAnalyticsScreen.encouragement', { name: childName })}
          </Text>
        </LinearGradient>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Helper: Bar row for breakdown cards ──
function BarRow({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.barTrackWrap}>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
        </View>
      </View>
      <Text style={styles.barValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  /* ── Header ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['2xl'],
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: Typography.size.xs,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },

  scroll: { padding: Spacing.xl, paddingBottom: 100, gap: Spacing.lg },

  /* ── Overview Stats Grid ── */
  statsGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: Spacing.md,
  },
  statCard: {
    width: '47%', alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  statIconCircle: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  statValue: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.extrabold,
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },

  /* ── Overall Progress ── */
  progressCard: { padding: Spacing.xl },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  progressTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },
  progressSub: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  progressPctCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.secondary,
  },
  progressPctText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.extrabold,
    color: Colors.secondary,
  },
  progressLegendRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: Spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10, height: 10, borderRadius: 5,
  },
  legendText: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    fontWeight: '500',
  },

  /* ── Breakdown Bars ── */
  breakdownCard: { padding: Spacing.xl },
  sectionTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },
  sectionSub: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  emptyText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
    fontStyle: 'italic',
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: Spacing.md,
  },
  barLabel: {
    width: 80,
    fontSize: Typography.size.xs,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  barTrackWrap: { flex: 1 },
  barTrack: {
    height: 8,
    backgroundColor: '#EDE0FF',
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  barValue: {
    width: 24,
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    textAlign: 'right',
  },

  /* ── Skills Progress ── */
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: Spacing.md,
  },
  skillInfo: { width: 110 },
  skillName: {
    fontSize: Typography.size.xs,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  skillMeta: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  skillBarWrap: { flex: 1 },
  skillPct: {
    width: 34,
    fontSize: Typography.size.xs,
    fontWeight: '700',
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  skillSummaryRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderColor: '#F3E8FF',
  },

  /* ── Rewards Activity ── */
  rewardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  coinPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#FEF3C7',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 4,
    borderWidth: 1, borderColor: Colors.gold,
  },
  coinPillText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.extrabold,
    color: '#92400E',
  },
  rewardStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  rewardStat: { alignItems: 'center', gap: 6 },
  rewardStatIcon: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  rewardStatValue: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.extrabold,
    color: Colors.textPrimary,
  },
  rewardStatLabel: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  rewardDivider: {
    width: 1, height: 50,
    backgroundColor: '#EDE0FF',
  },

  /* ── Weekly Streak ── */
  streakCard: { padding: Spacing.xl },
  streakHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.lg,
  },
  streakDots: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  streakDayCol: { alignItems: 'center', gap: 6 },
  streakDot: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  streakDotActive: {
    backgroundColor: Colors.secondary,
  },
  streakDay: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  streakDayActive: {
    color: Colors.secondary,
    fontWeight: '700',
  },
  streakNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  streakNote: {
    fontSize: Typography.size.sm,
    color: Colors.warningOrange,
    fontWeight: '600',
  },

  /* ── AI Insights ── */
  insightsCard: { padding: Spacing.xl },
  insightsHeader: {
    flexDirection: 'row', alignItems: 'center',
    gap: 14, marginBottom: Spacing.lg,
  },
  brainCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    ...Shadows.card,
  },
  insightsTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },
  insightsSub: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  insightsList: { gap: Spacing.sm },
  insightPill: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 10,
  },
  insightDotIcon: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
    marginTop: -2,
  },
  insightText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.textPrimary,
    lineHeight: 20,
  },

  /* ── Topics ── */
  topicsCard: { padding: Spacing.xl },
  topicsHeaderRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 8, marginBottom: 4,
  },
  topicsSub: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    marginTop: 2,
    marginBottom: Spacing.lg,
  },
  topicsCloud: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },

  /* ── Encouragement Note ── */
  noteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: Spacing.xl,
    borderRadius: Radius.xl,
  },
  noteIconCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    ...Shadows.card,
  },
  noteText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.textPrimary,
    lineHeight: 20,
    fontWeight: '500',
  },
});
