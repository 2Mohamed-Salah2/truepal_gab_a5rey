import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTruePal } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';
import PressableButton from '../../components/PressableButton';

export default function ChildNotificationsScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { pendingRequests, acceptLinkRequest, notifications } = useTruePal();
  const filteredNotifications = notifications.filter(notif => notif.recipient === 'child');
  // Use filteredNotifications for rendering

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('childNotificationsScreen.notifications')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Active Requests */}
        {pendingRequests.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>{t('childNotificationsScreen.pendingRequests')}</Text>
            {pendingRequests.map(req => (
              <Card key={req.email} style={styles.requestCard}>
                <View style={styles.requestRow}>
                  <View style={styles.requestIconCircle}>
                    <Ionicons name="person-add" size={22} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.requestTitle}>{t('childNotificationsScreen.linkRequest')}</Text>
                    <Text style={styles.requestSub}>{t('childNotificationsScreen.wantsToLink', { email: req.email })}</Text>
                  </View>
                </View>
                <View style={styles.requestActions}>
                  <PressableButton
                    title={t('childNotificationsScreen.accept')}
                    onPress={() => {
                      acceptLinkRequest(req.email);
                      Alert.alert(t('childNotificationsScreen.linkedSuccess'), t('childNotificationsScreen.youAreNowLinked', { email: req.email }));
                    }}
                    size="sm"
                    style={{ flex: 1 }}
                  />
                  <PressableButton
                    title={t('childNotificationsScreen.decline')}
                    onPress={() => Alert.alert(t('childNotificationsScreen.declinedSuccess'), t('childNotificationsScreen.requestDeclined'))}
                    variant="outline"
                    size="sm"
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            ))}
          </>
        )}

        {/* Past Notifications */}
        {filteredNotifications.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { marginTop: Spacing.xl }]}>{t('childNotificationsScreen.pastActivity')}</Text>
            {filteredNotifications.map(notif => (
              <Card key={notif.id} style={styles.notifCard}>
                <View style={styles.notifRow}>
                  <View style={[styles.notifIconCircle, {
                    backgroundColor: notif.type === 'link_request' ? '#EDE0FF'
                      : notif.type === 'challenge' ? '#FEF3C7'
                      : '#DCFCE7',
                  }]}>
                    <Ionicons
                      name={
                        notif.type === 'link_request' ? 'person-add-outline'
                        : notif.type === 'challenge' ? 'trophy-outline'
                        : 'gift-outline'
                      }
                      size={18}
                      color={
                        notif.type === 'link_request' ? Colors.primary
                        : notif.type === 'challenge' ? Colors.warningOrange
                        : Colors.successGreen
                      }
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                     <Text style={styles.notifMessage}>{notif.type === 'reward' ? t('congratulations') : notif.message}</Text>
                    <Text style={styles.notifTime}>Just now</Text>
                  </View>
                  {!notif.read && <View style={styles.unreadDot} />}
                </View>
              </Card>
            ))}
          </>
        )}

        {/* Empty state */}
        {pendingRequests.length === 0 && filteredNotifications.length === 0 && (
          <Card variant="lavender" style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="notifications-off-outline" size={36} color={Colors.secondary} />
            </View>
            <Text style={styles.emptyTitle}>{t('childNotificationsScreen.allCaughtUp')}</Text>
            <Text style={styles.emptySub}>{t('childNotificationsScreen.noNewNotifications')}</Text>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    flex: 1, textAlign: 'center',
    fontSize: Typography.size.lg, fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },

  scroll: { padding: Spacing.xl, paddingBottom: 120 },

  sectionLabel: {
    fontSize: Typography.size.sm, fontWeight: Typography.weight.bold,
    color: Colors.secondary, textTransform: 'uppercase',
    letterSpacing: 1, marginBottom: Spacing.md,
  },

  requestCard: { marginBottom: Spacing.md },
  requestRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 14, marginBottom: Spacing.lg,
  },
  requestIconCircle: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  requestTitle: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },
  requestSub: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary, marginTop: 2,
  },
  requestActions: {
    flexDirection: 'row', gap: Spacing.md,
  },

  notifCard: { marginBottom: Spacing.sm },
  notifRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  notifIconCircle: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  notifMessage: {
    fontSize: Typography.size.sm,
    color: Colors.textPrimary,
    fontWeight: '500', lineHeight: 20,
  },
  notifTime: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary, marginTop: 2,
  },
  unreadDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: Colors.secondary,
  },

  emptyCard: { alignItems: 'center', paddingVertical: Spacing['4xl'] },
  emptyIconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  emptyTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },
  emptySub: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    marginTop: 4,
  },
});
