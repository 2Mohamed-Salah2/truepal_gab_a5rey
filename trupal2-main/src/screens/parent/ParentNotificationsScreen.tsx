import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTruePal } from '../../context/TruePalContext';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import Card from '../../components/Card';

export default function ParentNotificationsScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { pendingRequests, acceptLinkRequest, notifications, currentRole } = useTruePal();
  const filteredNotifications = notifications.filter(notif => notif.recipient === 'parent');
  // Use filteredNotifications instead of notifications


  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('parentNotificationsScreen.notifications')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {filteredNotifications.length > 0 ? (
          <>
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
        ) : (
          /* Empty state */
          <Card variant="lavender" style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="checkmark-done-circle-outline" size={44} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>{t('parentNotificationsScreen.allDone')}</Text>
            <Text style={styles.emptySub}>{t('parentNotificationsScreen.noNotifications')}</Text>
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
