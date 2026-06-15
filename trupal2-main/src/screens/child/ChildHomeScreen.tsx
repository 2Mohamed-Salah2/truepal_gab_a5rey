import React, { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTruePal } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';
import ProgressBar from '../../components/ProgressBar';
import CoinBadge from '../../components/CoinBadge';

const STORY_COLORS = ['#C4A8FF', '#FDA4AF', '#86EFAC', '#FDE047', '#A7F3D0'];
const STORY_ICONS: Array<keyof typeof Ionicons.glyphMap> = [
  'book-outline',
  'home-outline',
  'leaf-outline',
];

export default function ChildHomeScreen({ navigation }: any) {
  const { user, childCoins, startedSkills, challenges, stories, readStory, pendingRequests, notifications } = useTruePal();
  const { t } = useTranslation();



  const bellAnim = useRef(new Animated.Value(0)).current;
  const hasNotif = pendingRequests.length > 0 || notifications.some(n => !n.read);

  useEffect(() => {
    if (hasNotif) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(bellAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
          Animated.timing(bellAnim, { toValue: -1, duration: 120, useNativeDriver: true }),
          Animated.timing(bellAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
          Animated.timing(bellAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
          Animated.delay(2000),
        ])
      ).start();
    }
  }, [hasNotif]);

  const bellRotate = bellAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-15deg', '15deg'],
  });

  const activeChallenges = challenges.filter(c => c.status === 'active');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* ── Header Bar ── */}
      <View style={styles.headerContainer}>
        {/* Background decorative circles */}
        {/* <View style={styles.headerDecoCircle1} />
        <View style={styles.headerDecoCircle2} /> */}
        <View style={styles.headerTopRow}>
          <View style={styles.headerGreeting}>
            <TouchableOpacity onPress={() => navigation.navigate('ChildProfile')} activeOpacity={0.8} style={styles.headerProfileBtn}>
              <Text style={{ fontSize: 24 }}>{user.avatar}</Text>
            </TouchableOpacity>
            <View>
              <Text style={styles.headerWelcomeText}>
                {user.isNewUser ? t('home.welcome') : t('home.welcomeBack')}
              </Text>
              <Text style={styles.headerNameText}>
                {t('home.greeting', { name: user.name })} 👋
              </Text>
            </View>
          </View>
          <Animated.View style={{ transform: [{ rotate: bellRotate }] }}>
            <TouchableOpacity
              style={styles.notifBtn}
              onPress={() => navigation.navigate('ChildNotifications')}
            >
              <Ionicons name="notifications-outline" size={24} color="#FFFFFF" />
              {hasNotif && <View style={styles.notifDot} />}
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* ── Gamification Stats Widget ── */}
        <Card style={styles.statsCard}>
          <View style={styles.statColumn}>
            <Ionicons name="star-outline" size={24} color={Colors.secondary} style={{ marginBottom: 6 }} />
            <Text style={styles.statValueText}>{startedSkills.filter(s => s.progress >= 100).length}</Text>
            <Text style={styles.statLabelText}>{t('home.skills')}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statColumn}>
            <MaterialCommunityIcons name="gold" size={24} color={Colors.gold} style={{ marginBottom: 6 }} />
            <Text style={styles.statValueText}>{childCoins}</Text>
            <Text style={styles.statLabelText}>{t('home.coins')}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statColumn}>
            <Ionicons name="trophy-outline" size={24} color={Colors.warningOrange} style={{ marginBottom: 6 }} />
            <Text style={styles.statValueText}>{challenges.filter(c => c.status === 'completed').length}</Text>
            <Text style={styles.statLabelText}>{t('home.challenges')}</Text>
          </View>
        </Card>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── AI Welcome Panel ── */}
        <TouchableOpacity
          style={styles.welcomePanel}
          onPress={() => navigation.navigate('Chat')}
          activeOpacity={0.85}
        >
          <View style={styles.speechBubble}>
            <Text style={styles.speechText}>
              {t('home.yayYouHere')}{'\n'}{t('home.howHaveYou')}
            </Text>
            <View style={styles.speechTailRow}>
              <Ionicons name="chatbubble-ellipses-outline" size={14} color={Colors.secondary} />
              <Text style={styles.tapToChat}>{t('home.tapToChat')}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── Stories ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="book-outline" size={20} color={Colors.primary} />
            <Text style={styles.sectionTitle}>{t('home.yourStories')}</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rowGap}
          >
            {stories.map((story, i) => (
              <TouchableOpacity
                key={story.id}
                style={[styles.storyCard, { backgroundColor: STORY_COLORS[i % STORY_COLORS.length] }]}
                onPress={() => readStory(story.id)}
                activeOpacity={0.85}
              >
                <View style={styles.storyIconCircle}>
                  <Ionicons
                    name={STORY_ICONS[i % STORY_ICONS.length]}
                    size={28}
                    color={Colors.primary}
                  />
                </View>
                <Text style={styles.storyTitle}>{story.title}</Text>
                {story.completed && (
                  <View style={styles.storyDone}>
                    <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                    <Text style={styles.storyDoneText}>Read</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── Active Quests ── */}
        {startedSkills.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="map-outline" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>{t('home.activeQuests')}</Text>
            </View>
            {startedSkills.map(ss => (
              <Card key={ss.skillId} style={styles.questCard}>
                <View style={styles.questTop}>
                  <View style={styles.questIconBox}>
                    <Feather name="edit-3" size={18} color={Colors.secondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.questTitle}>{ss.title}</Text>
                    <View style={styles.questMetaRow}>
                      <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
                      <Text style={styles.questMeta}>Level {ss.level} · {ss.daysLeft} days left</Text>
                    </View>
                  </View>
                  <CoinBadge amount={ss.coins} size="sm" />
                </View>
                <View style={styles.questProgressRow}>
                  <View style={{ flex: 1 }}>
                    <ProgressBar progress={ss.progress} color={Colors.gold} height={8} />
                  </View>
                  <Text style={styles.questPct}>{ss.progress}%</Text>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ── Challenges ── */}
        {activeChallenges.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="trophy-outline" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>{t('home.activeChallenges')}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rowGap}
            >
              {activeChallenges.map(ch => (
                <Card key={ch.id} style={styles.challengeCard}>
                  <View style={styles.challengeIconBox}>
                    <Text style={{ fontSize: 26 }}>{ch.rewardIcon}</Text>
                  </View>
                  <Text style={styles.challengeTitle}>{ch.title}</Text>
                  <View style={styles.challengeMetaRow}>
                    <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
                    <Text style={styles.challengeDays}>{ch.daysLeft} days</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.showRewardBtn}
                    onPress={() => navigation.navigate('Challenges')}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.showRewardText}>{t('home.showReward')}</Text>
                    <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </Card>
              ))}
            </ScrollView>
          </View>
        )}

        {/* bottom spacing for floating nav */}
        <View style={{ height: 24 }} />
      </ScrollView>


    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  /* ── Header & Stats ── */
  headerContainer: {
    backgroundColor: '#B596E5',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xl,
    borderBottomLeftRadius: Radius['3xl'],
    borderBottomRightRadius: Radius['3xl'],
    marginBottom: Spacing.xl,
    overflow: 'hidden',
    position: 'relative',
    ...Shadows.card,
  },
  headerDecoCircle1: {
    position: 'absolute',
    top: -40,
    end: -20,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerDecoCircle2: {
    position: 'absolute',
    bottom: -60,
    start: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
  },
  headerGreeting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerProfileBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerWelcomeText: {
    fontSize: Typography.size.sm,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  headerNameText: {
    fontSize: Typography.size.lg,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 10,
    end: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.warningOrange,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },

  statsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius['2xl'],
    marginTop: 4,
  },
  statColumn: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#F3E8FF',
  },
  statValueText: {
    fontSize: Typography.size.lg,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  statLabelText: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },

  scroll: { paddingHorizontal: Spacing.xl, paddingBottom: 120 },

  /* ── Welcome Panel ── */
  welcomePanel: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: 10,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    borderTopEndRadius: 4,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    ...Shadows.card,
    position: 'relative',
  },
  speechText: {
    fontSize: Typography.size.base,
    color: Colors.textPrimary,
    lineHeight: 24,
    fontWeight: '500',
    textAlign: 'auto',
  },
  speechTailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  tapToChat: {
    fontSize: Typography.size.xs,
    color: Colors.secondary,
    fontWeight: '700',
  },

  /* ── Sections ── */
  section: { marginBottom: Spacing['2xl'] },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    textAlign: 'auto',
  },
  rowGap: {
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },

  /* ── Story Cards ── */
  storyCard: {
    width: 150,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    height: 170,
    justifyContent: 'flex-end',
    ...Shadows.card,
  },
  storyIconCircle: {
    position: 'absolute',
    top: Spacing.lg,
    start: Spacing.lg,
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center', justifyContent: 'center',
  },
  storyTitle: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    lineHeight: 18,
    textAlign: 'auto',
  },
  storyDone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    position: 'absolute', top: 10,
    end: 10,
    backgroundColor: Colors.successGreen,
    borderRadius: Radius.full,
    paddingHorizontal: 7, paddingVertical: 3,
  },
  storyDoneText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },

  /* ── Quest Cards ── */
  questCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md, overflow: 'hidden' },
  questTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: Spacing.md },
  questIconBox: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  questTitle: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    marginBottom: 4,
    textAlign: 'auto',
  },
  questMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  questMeta: { fontSize: Typography.size.xs, color: Colors.textSecondary, textAlign: 'auto' },
  questProgressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: Spacing.sm },
  questPct: { fontSize: Typography.size.xs, fontWeight: '700', color: Colors.textSecondary, minWidth: 34 },

  /* ── Challenge Cards ── */
  challengeCard: { width: 200, gap: 6 },
  challengeIconBox: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 4,
  },
  challengeTitle: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    textAlign: 'auto',
  },
  challengeMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  challengeDays: { fontSize: Typography.size.xs, color: Colors.textSecondary },
  showRewardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.secondary,
    borderRadius: Radius.full,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  showRewardText: {
    color: '#FFFFFF',
    fontWeight: Typography.weight.bold,
    fontSize: Typography.size.xs,
  },

  modalTitle: { fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold, color: Colors.textPrimary, marginBottom: Spacing.xl },
});
