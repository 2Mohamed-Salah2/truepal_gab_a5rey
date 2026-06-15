import React, { useEffect, useRef } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { View, StyleSheet, ActivityIndicator } from 'react-native';

import SplashScreen from '../screens/auth/SplashScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import ParentNavigator from './ParentNavigator';
import ChildNavigator from './ChildNavigator';
import RoleSwitcher from '../components/RoleSwitcher';
import { useTruePal } from '../context/TruePalContext';
import { useLanguage } from '../context/LanguageContext';
import { Colors } from '../theme/Theme';

const Stack = createNativeStackNavigator();

function MainView() {
  const { currentRole } = useTruePal();

  return (
    <View style={styles.container}>
      <RoleSwitcher />
      {currentRole === 'parent' ? <ParentNavigator /> : <ChildNavigator />}
    </View>
  );
}

export default function RootNavigator() {
  const { isAuthenticated, isLoading } = useTruePal();
  const { isInitialized, isRTL } = useLanguage();
  const [isCheckingAuth, setIsCheckingAuth] = React.useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsCheckingAuth(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [isAuthenticated]);

  const navigationTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: Colors.background,
      card: Colors.cardBg,
      text: Colors.textPrimary,
      border: '#DDD6FE',
      notification: Colors.primary,
    },
  };

  // ─────────────────────────────────────────────────────────────────────────
  // THE KEY RTL FIX:
  // Wrap everything in a View with `direction: 'rtl' | 'ltr'`.
  // In React Native, this style CASCADES to all children (like CSS direction).
  // It flips:
  //   • flexDirection: 'row' — items flow right-to-left automatically
  //   • text baseline direction — text auto-aligns to the start of writing direction
  //   • marginStart/marginEnd, paddingStart/paddingEnd — logical properties flip
  //
  // This is driven by React STATE (isRTL from LanguageContext), so it updates
  // INSTANTLY when the user switches language. No app reload needed.
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={[styles.root, { direction: isRTL ? 'rtl' : 'ltr' }]}>
      {(isCheckingAuth || isLoading || !isInitialized) ? (
        <View style={styles.splashContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <NavigationContainer theme={navigationTheme}>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animationEnabled: true,
              presentation: 'card',
            }}
          >
            {isAuthenticated ? (
              <>
                <Stack.Screen
                  name="Main"
                  component={MainView}
                  options={{ animationEnabled: false }}
                />
              </>
            ) : (
              <>
                <Stack.Screen name="Splash" component={SplashScreen} />
                <Stack.Screen name="Signup" component={SignupScreen} />
                <Stack.Screen name="Login" component={LoginScreen} />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
});
