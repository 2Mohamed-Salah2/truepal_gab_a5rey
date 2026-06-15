import React, { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, Dimensions, TouchableOpacity, Animated, I18nManager,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import MascotRobot from '../../components/MascotRobot';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }: any) {
  const { t } = useTranslation();
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, bounciness: 6, speed: 8, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, bounciness: 6, speed: 8, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  return (
    <LinearGradient
      colors={['#EDE0FF', '#D8B4FE', '#C4A8FF']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.container}
    >
      <StatusBar style="dark" />

      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />
      <View style={[styles.circle, styles.circle3]} />

      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] },
        ]}
      >
        {/* Mascot */}
        <View style={styles.mascotWrapper}>
          <MascotRobot size={150} showSpeechBubble speechText="Hello!" />
        </View>

        {/* Logo */}
        <Text style={styles.logo}>{t('app.name')}</Text>
        <Text style={styles.tagline}>Your trusted companion</Text>

        {/* Decorative stars */}
        <View style={styles.starsRow}>
          {['✨', '⭐', '✨'].map((s, i) => (
            <Text key={i} style={styles.star}>{s}</Text>
          ))}
        </View>

        {/* CTAs */}
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => navigation.navigate('Signup')}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaText}>Let's get started</Text>
          <Text style={[styles.ctaArrow, I18nManager.isRTL && { transform: [{ rotate: '180deg' }] }]}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => navigation.navigate('Login')}
          activeOpacity={0.85}
        >
          <Text style={styles.loginText}>{t('auth.signup.loginLink')}</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>Safe. Trusted. Fun for the whole family.</Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  circle1: { width: 260, height: 260, top: -80,  end: -60  },
  circle2: { width: 180, height: 180, bottom: 60, start: -60   },
  circle3: { width: 100, height: 100, top: 120,   start: 30    },

  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing['3xl'],
    width: '100%',
  },
  mascotWrapper: {
    marginBottom: Spacing['2xl'],
    ...Shadows.hexNode,
  },
  logo: {
    fontFamily: 'serif',
    fontSize: 52,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: -1,
    textShadowColor: 'rgba(75,0,130,0.2)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  tagline: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    fontWeight: Typography.weight.medium,
    marginTop: 6,
    marginBottom: Spacing['2xl'],
  },
  starsRow: {
    flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row',
    gap: 12,
    marginBottom: Spacing['3xl'],
  },
  star: { fontSize: 22 },

  ctaButton: {
    flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.primary,
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: Radius.full,
    width: '100%',
    justifyContent: 'center',
    ...Shadows.button,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
  },
  ctaArrow: {
    color: '#FFFFFF',
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
  },
  loginButton: {
    marginTop: Spacing.md,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: Radius.full,
    borderWidth: 2,
    borderColor: 'rgba(75,0,130,0.2)',
    width: '100%',
    alignItems: 'center',
  },
  loginText: {
    color: Colors.primary,
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
  },
  footer: {
    marginTop: Spacing['2xl'],
    color: Colors.textSecondary,
    fontSize: Typography.size.xs,
    opacity: 0.8,
  },
});
