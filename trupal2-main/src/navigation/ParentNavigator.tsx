import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { I18nManager } from 'react-native';
import { Colors, Shadows } from '../theme/Theme';
import { useTruePal } from '../context/TruePalContext';
import { createDynamicStyles } from '../utils/dynamicRtl';

import ParentHomeScreen from '../screens/parent/ParentHomeScreen';
import ChildAnalyticsScreen from '../screens/parent/ChildAnalyticsScreen';
import ParentProfileScreen from '../screens/parent/ParentProfileScreen';
import ParentSkillsScreen from '../screens/parent/ParentSkillsScreen';
import ParentChallengesScreen from '../screens/parent/ParentChallengesScreen';
import ParentChatScreen from '../screens/parent/ParentChatScreen';
import ParentRewardsScreen from '../screens/parent/ParentRewardsScreen';
import ParentNotificationsScreen from '../screens/parent/ParentNotificationsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ParentHome" component={ParentHomeScreen} />
      <Stack.Screen name="ChildAnalytics" component={ChildAnalyticsScreen} />
      <Stack.Screen name="ParentProfile" component={ParentProfileScreen} />
      <Stack.Screen name="ParentNotifications" component={ParentNotificationsScreen} />
    </Stack.Navigator>
  );
}

export default function ParentNavigator() {
  const { t } = useTranslation();
  const { childrenList } = useTruePal();
  const hasLinkedChild = childrenList.filter(c => c.status === 'linked').length > 0;

  // CRITICAL: Create styles dynamically - they update when I18nManager.isRTL changes
  const tabBarStyles = createDynamicStyles(() => ({
    tabBarStyle: {
      position: 'absolute' as any,
      bottom: 24,
      left: 20,
      right: 20,
      backgroundColor: Colors.navBg,
      borderRadius: 36,
      borderTopWidth: 0,
      height: 66,
      paddingBottom: 8,
      paddingTop: 8,
      ...Shadows.floatingNav,
    },
  }));

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.navActive,
        tabBarInactiveTintColor: Colors.navInactive,
        tabBarStyle: route.name === 'Chat' ? { display: 'none' } : tabBarStyles.tabBarStyle,
        tabBarIcon: ({ color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'Chat')       iconName = 'hardware-chip-outline';
          if (route.name === 'Skills')     iconName = 'star-outline';
          if (route.name === 'Challenges') iconName = 'trophy-outline';
          if (route.name === 'Rewards')    iconName = 'gift-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeStack}
        options={{ title: t('navigation.home') }}
      />
      <Tab.Screen 
        name="Chat" 
        component={ParentChatScreen}
        options={{ title: t('navigation.chat') }}
      />
      {hasLinkedChild && (
        <>
          <Tab.Screen 
            name="Skills" 
            component={ParentSkillsScreen}
            options={{ title: t('navigation.skills') }}
          />
          <Tab.Screen 
            name="Challenges" 
            component={ParentChallengesScreen}
            options={{ title: t('navigation.challenges') }}
          />
          <Tab.Screen 
            name="Rewards" 
            component={ParentRewardsScreen}
            options={{ title: t('navigation.rewards') }}
          />
        </>
      )}
    </Tab.Navigator>
  );
}
