import React, { useState } from 'react';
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
import TagPill, { DifficultyTag } from '../../components/TagPill';
import CoinBadge from '../../components/CoinBadge';

export default function ParentSkillsScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { skills, startedSkills, skillsMap } = useTruePal();
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);

  const currentLevelSkills = skills.filter(s => s.level === selectedLevel);
  const notStartedSkills = currentLevelSkills.filter(s => !startedSkills.find(ss => ss.skillId === s.id));
  const inProgressSkills = currentLevelSkills.filter(s => {
    const ss = startedSkills.find(ss => ss.skillId === s.id);
    return ss && ss.progress < 100;
  });
  const completedSkills = currentLevelSkills.filter(s => {
    const ss = startedSkills.find(ss => ss.skillId === s.id);
    return ss && ss.progress >= 100;
  });

  if (selectedLevel !== null) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar style="light" />
        <LinearGradient
          colors={[Colors.primary, Colors.secondary]}
          style={styles.header}
        >
          <TouchableOpacity onPress={() => setSelectedLevel(null)} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('parentSkillsScreen.level')} {selectedLevel}</Text>
          <View style={{ width: 40 }} />
        </LinearGradient>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Filters */}
          <View style={styles.filtersRow}>
            <TouchableOpacity style={styles.filterDropdown} activeOpacity={0.8}>
              <Text style={styles.filterText}>Health</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.filterDropdown} activeOpacity={0.8}>
              <Text style={styles.filterText}>6 - 9</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* In Progress Skills */}
          {inProgressSkills.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>{t('parentSkillsScreen.inProgress')}</Text>
              {inProgressSkills.map(skill => {
                const started = startedSkills.find(ss => ss.skillId === skill.id)!;
                return (
                  <Card key={skill.id} style={styles.skillCard}>
                    <View style={styles.skillCardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.skillTitle}>{skill.title}</Text>
                        <View style={styles.skillMeta}>
                          <DifficultyTag difficulty={skill.difficulty} />
                          <View style={styles.durationBadge}>
                            <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                            <Text style={styles.durationText}>{skill.duration}</Text>
                          </View>
                        </View>
                      </View>
                      <CoinBadge amount={skill.coins} />
                    </View>
                    <View style={styles.progressRow}>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${started.progress}%` }]} />
                      </View>
                      <Text style={styles.progressText}>{started.progress}%</Text>
                    </View>
                    <View style={styles.skillActions}>
                      <View style={[styles.statusBadge, styles.statusBadgeActive]}>
                        <Ionicons name="checkmark-circle" size={14} color={Colors.successGreen} />
                        <Text style={[styles.skillStatus, styles.skillStatusActive]}>{t('parentSkillsScreen.inProgress')} — {started.progress}%</Text>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </>
          )}

          {/* Not Started Skills */}
          {notStartedSkills.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>{t('parentSkillsScreen.availableSkills')}</Text>
              {notStartedSkills.map(skill => (
                <Card key={skill.id} style={styles.skillCard}>
                  <View style={styles.skillCardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.skillTitle}>{skill.title}</Text>
                      <View style={styles.skillMeta}>
                        <DifficultyTag difficulty={skill.difficulty} />
                        <View style={styles.durationBadge}>
                          <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                          <Text style={styles.durationText}>{skill.duration}</Text>
                        </View>
                      </View>
                    </View>
                    <CoinBadge amount={skill.coins} />
                  </View>
                  <View style={styles.skillActions}>
                    <View style={[styles.statusBadge, styles.statusBadgeInactive]}>
                      <Ionicons name="ellipse-outline" size={14} color={Colors.textSecondary} />
                      <Text style={styles.skillStatus}>{t('parentSkillsScreen.notStarted')}</Text>
                    </View>
                  </View>
                </Card>
              ))}
            </>
          )}

          {/* Completed Skills */}
          {completedSkills.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>{t('parentSkillsScreen.completed')}</Text>
              {completedSkills.map(skill => (
                <Card key={skill.id} style={[styles.skillCard, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1 }]}>
                  <View style={styles.skillCardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.skillTitle}>{skill.title}</Text>
                      <View style={styles.skillMeta}>
                        <DifficultyTag difficulty={skill.difficulty} />
                        <View style={styles.durationBadge}>
                          <Ionicons name="checkmark-done" size={14} color={Colors.successGreen} />
                          <Text style={[styles.durationText, { color: Colors.successGreen }]}>{t('parentSkillsScreen.finished')}</Text>
                        </View>
                      </View>
                    </View>
                    <CoinBadge amount={skill.coins} />
                  </View>
                </Card>
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header Banner */}
      <View style={styles.bannerContainer}>
        <View style={styles.bannerPill}>
          <Ionicons name="star-outline" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.bannerText}>{t('parentSkillsScreen.childSkills')}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.mapScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hintContainer}>
          <Ionicons name="information-circle-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.mapHint}>{t('parentSkillsScreen.tapToViewLevel')}</Text>
        </View>

        {/* Level Cards */}
        <View style={styles.levelCardsContainer}>
          {skillsMap.map((lvl, i) => {
            const levelSkills = skills.filter(s => s.level === lvl.level);
            const completedCount = levelSkills.filter(s => {
              const ss = startedSkills.find(ss => ss.skillId === s.id);
              return ss && ss.progress >= 100;
            }).length;

            return (
              <TouchableOpacity
                key={lvl.level}
                style={[styles.levelCard, !lvl.unlocked && styles.levelCardLocked]}
                onPress={() => setSelectedLevel(lvl.level)}
                activeOpacity={0.85}
              >
                <View style={[styles.levelNumberCircle, lvl.unlocked ? styles.levelNumberUnlocked : styles.levelNumberLocked]}>
                  {lvl.unlocked ? (
                    <Text style={styles.levelNumber}>{lvl.level}</Text>
                  ) : (
                    <Ionicons name="lock-closed" size={18} color="#B8AECC" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.levelTitle, !lvl.unlocked && { color: Colors.textSecondary }]}>{t('parentSkillsScreen.level')} {lvl.level}</Text>
                  <Text style={styles.levelSub}>
                    {lvl.title} · {levelSkills.length} skills ({completedCount} {t('parentSkillsScreen.done')})
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={lvl.unlocked ? Colors.primary : Colors.textSecondary} />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Legend */}
        <Card style={styles.legend}>
          <View style={styles.legendHeader}>
            <Ionicons name="stats-chart" size={20} color={Colors.secondary} />
            <Text style={styles.legendTitle}>{t('parentSkillsScreen.progressSummary')}</Text>
          </View>
          {startedSkills.map(ss => (
            <View key={ss.skillId} style={styles.legendRow}>
              <Text style={styles.legendSkill}>{ss.title}</Text>
              <Text style={styles.legendPct}>{ss.progress}%</Text>
            </View>
          ))}
          {startedSkills.length === 0 && (
            <View style={styles.emptyLegend}>
              <Ionicons name="leaf-outline" size={24} color={Colors.textSecondary} style={{ marginBottom: 4 }} />
              <Text style={styles.legendEmpty}>{t('parentSkillsScreen.noSkillsStarted')}</Text>
            </View>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  bannerContainer: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.md },
  bannerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDE0FF',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing['2xl'],
    paddingVertical: Spacing.md,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  bannerText: { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.primary },

  mapScroll: { paddingHorizontal: Spacing.xl, paddingBottom: 100, alignItems: 'center', gap: 16 },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.md,
    backgroundColor: '#F3E8FF',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  mapHint: { fontSize: Typography.size.sm, color: Colors.textSecondary },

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

  legend: { width: '100%', marginTop: Spacing.xl },
  legendHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md },
  legendTitle: { fontSize: Typography.size.md, fontWeight: Typography.weight.bold, color: Colors.textPrimary },
  legendRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderColor: '#F3E8FF' },
  legendSkill: { fontSize: Typography.size.sm, color: Colors.textPrimary, flex: 1, fontWeight: '500' },
  legendPct:   { fontSize: Typography.size.sm, fontWeight: '800', color: Colors.secondary },
  emptyLegend: { alignItems: 'center', paddingVertical: Spacing.lg },
  legendEmpty: { color: Colors.textSecondary, fontSize: Typography.size.sm },

  // Level detail
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.xl,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: '#FFFFFF' },

  scroll:      { padding: Spacing.xl, paddingBottom: 100 },
  filtersRow:  { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl },
  filterDropdown: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: Colors.cardBg,
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  filterText: { fontSize: Typography.size.base, fontWeight: '600', color: Colors.textPrimary },
  sectionLabel: { fontSize: Typography.size.sm, fontWeight: Typography.weight.bold, color: Colors.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md, marginTop: Spacing.md },

  skillCard:    { marginBottom: Spacing.md },
  skillCardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  skillTitle:   { fontSize: Typography.size.base, fontWeight: Typography.weight.bold, color: Colors.textPrimary, flex: 1, marginBottom: 8 },
  skillMeta:    { flexDirection: 'row', alignItems: 'center', gap: 12 },
  durationBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F3E8FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm },
  durationText: { fontSize: Typography.size.xs, color: Colors.textSecondary, fontWeight: '500' },

  progressRow:  { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.md, gap: 10 },
  progressTrack: { flex: 1, height: 8, backgroundColor: '#EDE0FF', borderRadius: Radius.full, overflow: 'hidden' },
  progressFill:  { height: '100%', backgroundColor: Colors.gold, borderRadius: Radius.full },
  progressText:  { fontSize: Typography.size.xs, fontWeight: '700', color: Colors.textSecondary, minWidth: 32 },

  skillActions:  { marginTop: Spacing.md },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  statusBadgeInactive: { backgroundColor: '#F3E8FF' },
  statusBadgeActive: { backgroundColor: '#DCFCE7' },
  skillStatus:   { fontSize: Typography.size.xs, color: Colors.textSecondary, fontWeight: '600' },
  skillStatusActive: { color: '#15803D' },
});
