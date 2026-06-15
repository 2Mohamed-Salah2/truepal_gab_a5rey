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
import CoinBadge from '../../components/CoinBadge';

export default function ParentRewardsScreen() {
  const { t } = useTranslation();
  const { childCoins, rewards, addCustomReward } = useTruePal();

  const [showCreate, setShowCreate] = useState(false);
  const [rewardType, setRewardType] = useState<'item' | 'currency'>('item');
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [icon, setIcon] = useState('gift');

  const availableRewards = rewards.filter(r => r.status === 'available');
  const usedRewards = rewards.filter(r => r.status === 'used');

  const handleAdd = () => {
    if (!name.trim()) { Alert.alert(t('parentRewardsScreen.missingName'), t('parentRewardsScreen.missingNameMessage')); return; }
    const c = parseInt(cost, 10);
    if (isNaN(c) || c <= 0) { Alert.alert(t('parentRewardsScreen.invalidCost'), t('parentRewardsScreen.invalidCostMessage')); return; }
    addCustomReward(rewardType, name.trim(), c, icon);
    setName(''); setCost(''); setIcon('gift');
    setShowCreate(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header Banner */}
      <View style={styles.headerArea}>
        <View style={styles.bannerPill}>
          <Ionicons name="gift-outline" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.bannerText}>{t('parentRewardsScreen.rewards')}</Text>
        </View>
        <Text style={styles.headerSub}>{t('parentRewardsScreen.manageStore')}</Text>
      </View>

      {/* Coin Balance Banner */}
      <LinearGradient
        colors={[Colors.primary, Colors.secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceBanner}
      >
        <View>
          <Text style={styles.balanceLabel}>{t('parentRewardsScreen.totalAvailable')}</Text>
          <View style={styles.balanceRow}>
            <MaterialCommunityIcons name="gold" size={28} color={Colors.gold} />
            <Text style={styles.balanceValue}>{childCoins}</Text>
            <Text style={styles.balanceSuffix}>{t('parentRewardsScreen.coins')}</Text>
          </View>
        </View>
        <View style={styles.balanceCircle}>
          <MaterialCommunityIcons name="wallet" size={38} color="rgba(255,255,255,0.85)" />
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Active Rewards */}
        <Text style={styles.sectionLabel}>{t('parentRewardsScreen.activeRewards')}</Text>
        {availableRewards.length === 0 && (
          <Card variant="lavender" style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t('parentRewardsScreen.noRewardsAdded')}</Text>
          </Card>
        )}
        {availableRewards.map(r => (
          <Card key={r.id} style={styles.rewardCard}>
            <View style={styles.rewardRow}>
              <View style={styles.rewardIconBox}>
                <Text style={{ fontSize: 26 }}>{r.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rewardName}>{r.name}</Text>
                <Text style={styles.rewardType}>{r.type === 'item' ? t('parentRewardsScreen.itemActivity') : t('parentRewardsScreen.currency')}</Text>
              </View>
              <CoinBadge amount={r.cost} />
            </View>
          </Card>
        ))}

        {/* Used Rewards */}
        {usedRewards.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { marginTop: Spacing.xl }]}>{t('parentRewardsScreen.used')}</Text>
            <View style={styles.usedNote}>
              <Ionicons name="alert-circle-outline" size={16} color="#991B1B" style={{ marginRight: 6 }} />
              <Text style={styles.usedNoteText}>
                {t('parentRewardsScreen.rewardsRedeemed')}
              </Text>
            </View>
            {usedRewards.map(r => (
              <Card key={r.id} variant="used" style={styles.rewardCard}>
                <View style={styles.rewardRow}>
                  <View style={[styles.rewardIconBox, styles.rewardIconBoxUsed]}>
                    <Text style={{ fontSize: 26 }}>{r.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rewardName, { color: Colors.textSecondary }]}>{r.name}</Text>
                    <Text style={styles.usedBadge}>{t('parentRewardsScreen.redeemed')}</Text>
                  </View>
                  <CoinBadge amount={r.cost} />
                </View>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowCreate(true)} activeOpacity={0.85}>
        <Ionicons name="add" size={30} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Create Reward Modal */}
      <Modal visible={showCreate} onClose={() => setShowCreate(false)} variant="slideUp">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{t('parentRewardsScreen.addReward')}</Text>
          <TouchableOpacity onPress={() => setShowCreate(false)} style={styles.closeBtn}>
            <Ionicons name="close" size={16} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Type Toggle */}
        <View style={styles.typeToggle}>
          <TouchableOpacity
            style={[styles.typeBtn, rewardType === 'item' && styles.typeBtnActive]}
            onPress={() => setRewardType('item')}
          >
            <Ionicons name="gift-outline" size={28} color={rewardType === 'item' ? Colors.primary : Colors.textSecondary} style={{ marginBottom: 6 }} />
            <Text style={[styles.typeBtnLabel, rewardType === 'item' && styles.typeBtnLabelActive]}>
              {t('parentRewardsScreen.itemOrActivity')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, rewardType === 'currency' && styles.typeBtnActive]}
            onPress={() => setRewardType('currency')}
          >
            <MaterialCommunityIcons name="gold" size={28} color={rewardType === 'currency' ? Colors.primary : Colors.textSecondary} style={{ marginBottom: 6 }} />
            <Text style={[styles.typeBtnLabel, rewardType === 'currency' && styles.typeBtnLabelActive]}>
              {t('parentRewardsScreen.currencyExchange')}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.fieldLabel}>{t('parentRewardsScreen.rewardName')}</Text>
        <TextInput
          style={styles.input}
          placeholder={rewardType === 'item' ? 'e.g. Candy treat' : 'e.g. Allowance'}
          placeholderTextColor="#B8AECC"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.fieldLabel}>{t('parentRewardsScreen.costCoins')}</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 100"
          placeholderTextColor="#B8AECC"
          value={cost}
          onChangeText={setCost}
          keyboardType="numeric"
        />

        <Text style={styles.fieldLabel}>{t('parentRewardsScreen.icon')}</Text>
        <View style={styles.iconRow}>
          {['🎁', '🍬', '🍦', '🎮', '📚', '⚽', '🎸', '🏕️', '💰', '🌟'].map(ic => (
            <TouchableOpacity
              key={ic}
              style={[styles.iconBtn, icon === ic && styles.iconBtnActive]}
              onPress={() => setIcon(ic)}
            >
              <Text style={{ fontSize: 20 }}>{ic}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <PressableButton title={t('parentRewardsScreen.addRewardBtn')} onPress={handleAdd} fullWidth size="lg" style={{ marginTop: Spacing.xl }} />
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerArea: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.md },
  bannerPill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EDE0FF', borderRadius: Radius.full,
    paddingHorizontal: Spacing['2xl'], paddingVertical: Spacing.md,
    alignSelf: 'flex-start', borderWidth: 1, borderColor: '#DDD6FE', marginBottom: 6,
  },
  bannerText: { fontSize: Typography.size.lg, fontWeight: Typography.weight.bold, color: Colors.primary },
  headerSub: { fontSize: Typography.size.sm, color: Colors.textSecondary },

  balanceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: Spacing.xl,
    borderRadius: Radius['2xl'],
    padding: Spacing['2xl'],
    marginBottom: Spacing.xl,
    ...Shadows.button,
  },
  balanceLabel: { color: 'rgba(255,255,255,0.75)', fontSize: Typography.size.sm, marginBottom: 6 },
  balanceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  balanceCoin: { fontSize: 28 },
  balanceValue: { fontSize: Typography.size['3xl'], fontWeight: Typography.weight.extrabold, color: '#FFFFFF' },
  balanceSuffix: { fontSize: Typography.size.base, color: 'rgba(255,255,255,0.75)', fontWeight: '500' },
  balanceCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

  scroll: { paddingHorizontal: Spacing.xl, paddingBottom: 120 },

  sectionLabel: { fontSize: Typography.size.sm, fontWeight: Typography.weight.bold, color: Colors.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md },
  emptyCard: { alignItems: 'center', paddingVertical: Spacing['2xl'] },
  emptyText: { color: Colors.textSecondary, fontSize: Typography.size.sm },

  rewardCard: { marginBottom: Spacing.md },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rewardIconBox: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#EDE0FF', alignItems: 'center', justifyContent: 'center' },
  rewardIconBoxUsed: { backgroundColor: '#FEE2E2' },
  rewardName: { fontSize: Typography.size.base, fontWeight: Typography.weight.bold, color: Colors.textPrimary },
  rewardType: { fontSize: Typography.size.xs, color: Colors.textSecondary, marginTop: 2 },
  usedBadge: { fontSize: Typography.size.xs, color: Colors.usedRed, fontWeight: '700', marginTop: 2 },
  usedNote: { backgroundColor: '#FEE2E2', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md, borderWidth: 1, borderColor: '#FCA5A5' },
  usedNoteText: { color: '#991B1B', fontSize: Typography.size.sm, lineHeight: 18 },

  fab: {
    position: 'absolute', right: 24, bottom: 100,
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    ...Shadows.button,
  },
  fabText: { color: '#FFFFFF', fontSize: 30, fontWeight: '300', lineHeight: 36 },

  // Modal
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xl },
  modalTitle: { fontSize: Typography.size.xl, fontWeight: Typography.weight.extrabold, color: Colors.textPrimary },
  closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: Colors.textPrimary, fontSize: 14, fontWeight: '700' },

  typeToggle: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl },
  typeBtn: { flex: 1, alignItems: 'center', paddingVertical: Spacing.xl, borderRadius: Radius.lg, borderWidth: 2, borderColor: '#DDD6FE', backgroundColor: Colors.cardBg },
  typeBtnActive: { borderColor: Colors.secondary, backgroundColor: '#EDE0FF' },
  typeBtnIcon: { fontSize: 28, marginBottom: 6 },
  typeBtnLabel: { fontSize: Typography.size.xs, fontWeight: '600', color: Colors.textSecondary, textAlign: 'center' },
  typeBtnLabelActive: { color: Colors.primary },

  fieldLabel: { fontSize: Typography.size.sm, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6, marginTop: Spacing.md },
  input: { borderWidth: 1.5, borderColor: '#DDD6FE', borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, fontSize: Typography.size.base, color: Colors.textPrimary },

  iconRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  iconBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center' },
  iconBtnActive: { backgroundColor: '#DDD6FE', borderWidth: 2, borderColor: Colors.secondary },
});
