import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTruePal } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';
import Modal from '../../components/Modal';
import HexNode from '../../components/HexNode';
import ProgressBar from '../../components/ProgressBar';
import CoinBadge from '../../components/CoinBadge';
import PressableButton from '../../components/PressableButton';

export default function ChildGrowScreen() {
  const { t } = useTranslation();
  const { skillsMap, skills, startedSkills, startSkill, completeDayOnStreak } = useTruePal();
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [streakSkillId, setStreakSkillId] = useState<string | null>(null);

  const level1Skills = skills.filter(s => s.level <= 2); // Show level 1+2 skills for demo
  const inProgressSkills = startedSkills.filter(ss => ss.progress < 100);
  const completedSkills = startedSkills.filter(ss => ss.progress >= 100);
  const streakSkillMeta = skills.find(s => s.id === streakSkillId);

  if (selectedLevel !== null) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar style="light" />
        <LinearGradient colors={[Colors.primary, Colors.secondary]} style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedLevel(null)} style={styles.backBtn}>
            <Ionicons
              name="arrow-back"
              size={20}
              color="#FFFFFF"
              style={{ transform: [{ scaleX: 1 }] }}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('childGrowScreen.levelSkills', { level: selectedLevel })}</Text>
          <View style={{ width: 40 }} />
        </LinearGradient>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Level Progress Card */}
          <Card style={styles.levelProgressCard}>
            <Text style={styles.levelProgressLabel}>{t('childGrowScreen.levelProgress', { level: selectedLevel })}</Text>
            <ProgressBar progress={startedSkills.length > 0 ? startedSkills[0].progress : 0} />
            <Text style={styles.levelProgressPct}>{startedSkills.length > 0 ? startedSkills[0].progress : 0}%</Text>
          </Card>

          {/* In Progress Skills */}
          {inProgressSkills.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>{t('childGrowScreen.inProgress')}</Text>
              {inProgressSkills.map(ss => (
                <Card key={ss.skillId} style={styles.skillCard}>
                  <View style={styles.skillTop}>
                    <View style={styles.skillIconBox}>
                      <Ionicons name="brush-outline" size={22} color={Colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.skillTitle}>{ss.title}</Text>
                      <Text style={styles.skillMeta}>Level {ss.level} · {ss.daysLeft} days left</Text>
                    </View>
                    <CoinBadge amount={ss.coins} size="sm" />
                  </View>
                  <ProgressBar progress={ss.progress} height={8} />
                  <PressableButton
                    title={t('childGrowScreen.continue')}
                    onPress={() => setStreakSkillId(ss.skillId)}
                    variant="secondary"
                    size="sm"
                    style={{ marginTop: Spacing.md, alignSelf: 'flex-start', backgroundColor: Colors.warningOrange }}
                  />
                </Card>
              ))}
            </>
          )}

          {/* Completed Skills */}
          {completedSkills.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>{t('childGrowScreen.completed')}</Text>
              {completedSkills.map(ss => (
                <Card key={ss.skillId} style={[styles.skillCard, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1 }]}>
                  <View style={styles.skillTop}>
                    <View style={[styles.skillIconBox, { backgroundColor: '#DCFCE7' }]}>
                      <Ionicons name="checkmark-done" size={22} color={Colors.successGreen} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.skillTitle}>{ss.title}</Text>
                      <Text style={[styles.skillMeta, { color: Colors.successGreen }]}>{t('childGrowScreen.completedEmoji', { coins: ss.coins })}</Text>
                    </View>
                    <CoinBadge amount={ss.coins} size="sm" />
                  </View>
                </Card>
              ))}
            </>
          )}

          {/* Available Skills */}
          <Text style={styles.sectionLabel}>{t('childGrowScreen.availableSkills')}</Text>
          {level1Skills.map(skill => {
            const isStarted = startedSkills.some(ss => ss.skillId === skill.id);
            if (isStarted) return null;
            return (
              <Card key={skill.id} style={styles.skillCard}>
                <View style={styles.skillTop}>
                  <View style={styles.skillIconBox}>
                    <Ionicons name={skill.id === 's4' ? 'brush-outline' : 'book-outline'} size={22} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.skillTitle}>{skill.title}</Text>
                    <Text style={styles.skillMeta}>Level {skill.level} · {skill.difficulty} · {skill.duration}</Text>
                  </View>
                  <CoinBadge amount={skill.coins} size="sm" />
                </View>
                <PressableButton
                  title={t('childGrowScreen.start')}
                  onPress={() => { startSkill(skill.id); setStreakSkillId(skill.id); }}
                  size="sm"
                  style={{ marginTop: Spacing.md, alignSelf: 'flex-start' }}
                />
              </Card>
            );
          })}
        </ScrollView>

        {/* Streak Modal */}
        <Modal
          visible={streakSkillId !== null}
          onClose={() => setStreakSkillId(null)}
          variant="slideUp"
          scrollable
        >
          {(() => {
            const ss = startedSkills.find(s => s.skillId === streakSkillId);
            if (!ss || !streakSkillMeta) return null;
            return (
              <>
                <View style={styles.streakModalHeader}>
                  <Text style={styles.streakModalTitle}>{ss.title}</Text>
                  <TouchableOpacity onPress={() => setStreakSkillId(null)} style={styles.closeBtn}>
                    <Ionicons name="close" size={16} color={Colors.textPrimary} />
                  </TouchableOpacity>
                </View>

                <ProgressBar progress={ss.progress} height={12} />
                <Text style={styles.streakPct}>{t('childGrowScreen.complete', { count: ss.progress, days: ss.daysLeft })}</Text>

                <Text style={styles.streakSectionLabel}>{t('childGrowScreen.dailyCheckIn')}</Text>
                {Array.from({ length: ss.totalDays }).map((_, i) => {
                  const done = ss.completedDays.includes(i);
                  return (
                    <TouchableOpacity
                      key={i}
                      style={[styles.dayRow, done && styles.dayRowDone]}
                      onPress={() => completeDayOnStreak(ss.skillId, i)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.dayCheckbox, done && styles.dayCheckboxDone]}>
                        {done && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
                      </View>
                      <Text style={[styles.dayLabel, done && styles.dayLabelDone]}>{t('childGrowScreen.day', { number: i + 1 })}</Text>
                      {done && <Ionicons name="star" size={18} color={Colors.gold} />}
                    </TouchableOpacity>
                  );
                })}

                {ss.progress >= 100 && (
                  <Card variant="lavender" style={{ marginTop: Spacing.xl, alignItems: 'center', padding: Spacing['2xl'] }}>
                    <Ionicons name="partly-sunny" size={48} color={Colors.secondary} style={{ marginBottom: Spacing.md }} />
                    <Text style={styles.completedText}>{t('childGrowScreen.skillComplete', { coins: ss.coins })}</Text>
                  </Card>
                )}
              </>
            );
          })()}
        </Modal>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.growHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={styles.growTitle}>{t('navigation.grow')}</Text>
          <Ionicons name="leaf-outline" size={28} color={Colors.successGreen} />
        </View>
        <Text style={styles.growSub}>{t('childGrowScreen.breakRecord')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.mapScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hintContainer}>
          <Ionicons name="sparkles-outline" size={16} color={Colors.gold} />
          <Text style={[styles.mapHint, { textAlign: 'auto' }]}>{t('childGrowScreen.tapLevel')}</Text>
        </View>

        {/* Level Cards */}
        <View style={styles.levelCardsContainer}>
          {skillsMap.map((lvl, i) => {
            const levelSkills = skills.filter(s => s.level === lvl.level);
            const startedCount = levelSkills.filter(s => startedSkills.some(ss => ss.skillId === s.id)).length;
            const completedCount = levelSkills.filter(s => {
              const ss = startedSkills.find(ss => ss.skillId === s.id);
              return ss && ss.progress >= 100;
            }).length;
            return (
              <TouchableOpacity
                key={lvl.level}
                style={[styles.levelCard, !lvl.unlocked && styles.levelCardLocked]}
                onPress={() => lvl.unlocked && setSelectedLevel(lvl.level)}
                activeOpacity={lvl.unlocked ? 0.85 : 1}
              >
                <View style={[styles.levelNumberCircle, lvl.unlocked ? styles.levelNumberUnlocked : styles.levelNumberLocked]}>
                  {lvl.unlocked ? (
                    <Text style={styles.levelNumber}>{lvl.level}</Text>
                  ) : (
                    <Ionicons name="lock-closed" size={18} color="#B8AECC" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.levelTitle, !lvl.unlocked && { color: Colors.textSecondary }]}>
                    {t('childGrowScreen.levelPrefix')} {lvl.level}
                  </Text>
                  <Text style={styles.levelSub}>
                    {lvl.unlocked
                      ? t('childGrowScreen.skillsAvailable', { total: levelSkills.length, completed: completedCount })
                      : t('childGrowScreen.completePrevious')}
                  </Text>
                </View>
                {lvl.unlocked && (
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={Colors.secondary}
                    style={{ transform: [{ scaleX: 1 }] }}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {startedSkills.length > 0 && (
          <Card style={styles.progressSummary}>
            <View style={styles.progressHeader}>
              <Ionicons name="medal-outline" size={20} color={Colors.gold} />
              <Text style={styles.progressSummaryTitle}>{t('childGrowScreen.yourProgress')}</Text>
            </View>
            {startedSkills.map(ss => (
              <View key={ss.skillId} style={styles.progressSummaryRow}>
                <Text style={styles.progressSummarySkill}>{ss.title}</Text>
                <ProgressBar progress={ss.progress} height={6} />
                <Text style={styles.progressSummaryPct}>{ss.progress}%</Text>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  growHeader: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.md },
  growTitle: { fontSize: Typography.size['2xl'], fontWeight: Typography.weight.extrabold, color: Colors.textPrimary },
  growSub: { fontSize: Typography.size.sm, color: Colors.textSecondary, marginTop: 4 },

  mapScroll: { paddingHorizontal: Spacing.xl, paddingBottom: 120, alignItems: 'center', gap: 20 },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: Radius.full,
    marginBottom: 8,
  },
  mapHint: { fontSize: Typography.size.sm, color: '#92400E', fontWeight: '500' },

  levelCardsContainer: { width: '100%', gap: Spacing.md },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    gap: 16,
    ...Shadows.card,
  },
  levelCardLocked: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    opacity: 0.8,
  },
  levelNumberCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelNumberUnlocked: {
    backgroundColor: '#EDE0FF',
    borderWidth: 2,
    borderColor: Colors.secondary,
  },
  levelNumberLocked: {
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  levelNumber: {
    fontSize: Typography.size.lg,
    fontWeight: '800',
    color: Colors.secondary,
  },
  levelTitle: {
    fontSize: Typography.size.base,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  levelSub: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  progressSummary: { width: '100%', marginTop: Spacing.xl },
  progressHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md },
  progressSummaryTitle: { fontSize: Typography.size.md, fontWeight: '700', color: Colors.textPrimary, textAlign: 'auto' },
  progressSummaryRow: { marginBottom: Spacing.md },
  progressSummarySkill: { fontSize: Typography.size.sm, color: Colors.textPrimary, marginBottom: 4, fontWeight: '500' },
  progressSummaryPct: { fontSize: Typography.size.xs, color: Colors.textSecondary, marginTop: 2 },

  // Level detail
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingVertical: Spacing.xl },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: '#FFFFFF' },

  scroll: { padding: Spacing.xl, paddingBottom: 120 },

  levelProgressCard: { marginBottom: Spacing.xl },
  levelProgressLabel: { fontSize: Typography.size.sm, fontWeight: '600', color: Colors.textSecondary, marginBottom: 8 },
  levelProgressPct: { fontSize: Typography.size.sm, fontWeight: '700', color: Colors.textPrimary, marginTop: 4 },

  sectionLabel: { fontSize: Typography.size.sm, fontWeight: Typography.weight.bold, color: Colors.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md, marginTop: Spacing.md },

  skillCard: { marginBottom: Spacing.md },
  skillTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: Spacing.md },
  skillIconBox: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#EDE0FF', alignItems: 'center', justifyContent: 'center' },
  skillTitle: { fontSize: Typography.size.base, fontWeight: Typography.weight.bold, color: Colors.textPrimary, textAlign: 'auto' },
  skillMeta: { fontSize: Typography.size.xs, color: Colors.textSecondary, marginTop: 2, textAlign: 'auto' },

  // Streak modal
  streakModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xl },
  streakModalTitle: { fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold, color: Colors.textPrimary, flex: 1, marginEnd: 12 },
  closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center' },

  streakPct: { fontSize: Typography.size.sm, color: Colors.textSecondary, marginTop: 6, marginBottom: Spacing.xl },
  streakSectionLabel: { fontSize: Typography.size.sm, fontWeight: '700', color: Colors.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md },

  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: '#F9F7FF', marginBottom: Spacing.sm, borderWidth: 1.5, borderColor: 'transparent' },
  dayRowDone: { backgroundColor: '#EDE0FF', borderColor: '#DDD6FE' },
  dayCheckbox: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#DDD6FE', alignItems: 'center', justifyContent: 'center' },
  dayCheckboxDone: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  dayLabel: { flex: 1, fontSize: Typography.size.base, color: Colors.textPrimary, fontWeight: '600' },
  dayLabelDone: { color: Colors.secondary, fontWeight: '700' },

  completedText: { fontSize: Typography.size.base, fontWeight: '700', color: Colors.primary, textAlign: 'center', marginTop: Spacing.md },
});
