import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { I18nManager } from 'react-native';
import { Colors, Shadows } from '../theme/Theme';
import { createDynamicStyles } from '../utils/dynamicRtl';

import ChildHomeScreen from '../screens/child/ChildHomeScreen';
import ChildProfileScreen from '../screens/child/ChildProfileScreen';
import ChildNotificationsScreen from '../screens/child/ChildNotificationsScreen';
import ChildGrowScreen from '../screens/child/ChildGrowScreen';
import ChildChatScreenNew from '../screens/child/ChildChatScreenNew';
import ChildCelebrateScreen from '../screens/child/ChildCelebrateScreen';
import ChildChallengesScreen from '../screens/child/ChildChallengesScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function ChildHomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ChildHome" component={ChildHomeScreen} />
      <Stack.Screen name="ChildProfile" component={ChildProfileScreen} />
      <Stack.Screen name="ChildNotifications" component={ChildNotificationsScreen} />
    </Stack.Navigator>
  );
}

export default function ChildNavigator() {
  const { t } = useTranslation();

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
          if (route.name === 'Grow')       iconName = 'rocket-outline';
          if (route.name === 'Chat')       iconName = 'chatbubble-ellipses-outline';
          if (route.name === 'Celebrate')  iconName = 'gift-outline';
          if (route.name === 'Challenges') iconName = 'medal-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={ChildHomeStack}
        options={{ title: t('navigation.home') }}
      />
      <Tab.Screen 
        name="Grow" 
        component={ChildGrowScreen}
        options={{ title: t('navigation.grow') }}
      />
      <Tab.Screen 
        name="Chat" 
        component={ChildChatScreenNew}
        options={{ title: t('navigation.chat') }}
      />
      <Tab.Screen 
        name="Celebrate" 
        component={ChildCelebrateScreen}
        options={{ title: t('navigation.celebrate') }}
      />
      <Tab.Screen 
        name="Challenges" 
        component={ChildChallengesScreen}
        options={{ title: t('navigation.challenges') }}
      />
    </Tab.Navigator>
  );
}
