import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import PressableButton from '../../components/PressableButton';
import { useTruePal } from '../../context/TruePalContext';

export default function LoginScreen({ navigation }: any) {
  const { login, isLoading, error, setError } = useTruePal();

  const [form, setForm] = useState({
    username: '',
    password: '',
  });

  const update = (key: string, val: string) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const handleLogin = async () => {
    if (!form.username || !form.password) {
      Alert.alert('Missing Fields', 'Please enter both username and password');
      return;
    }

    try {
      await login(form.username, form.password);
      // Navigation happens automatically via RootNavigator based on auth state
    } catch (err: any) {
      const message = err.response?.data?.detail || err.message || 'Login failed';
      Alert.alert('Login Error', message);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <StatusBar style="light" />
      <LinearGradient
        colors={[Colors.primary, Colors.secondary, '#B45FFF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <Text style={styles.headerLogo}>TruePal</Text>
        <Text style={styles.headerTitle}>Welcome Back</Text>
        <Text style={styles.headerSub}>Your growth journey continues!</Text>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Log In</Text>

          <InputField
            label="Email or Username"
            placeholder="you@example.com or username"
            value={form.username}
            onChangeText={(v: string) => update('username', v)}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!isLoading}
          />
          <InputField
            label="Password"
            placeholder="••••••••"
            value={form.password}
            onChangeText={(v: string) => update('password', v)}
            secureTextEntry
            editable={!isLoading}
          />

          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.forgotPassword} activeOpacity={0.8} disabled={isLoading}>
            <Text style={styles.forgotText}>Remember me</Text>
          </TouchableOpacity>

          <PressableButton
            title={isLoading ? 'Loading...' : 'Log In'}
            onPress={handleLogin}
            fullWidth
            size="lg"
            style={{ marginTop: Spacing.xl }}
            disabled={isLoading}
          />

          {isLoading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          )}

          <TouchableOpacity onPress={() => navigation.replace('Signup')} style={styles.backRow} disabled={isLoading}>
            <Text style={styles.backText}>Don't have an account? Sign up</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backRow, { marginTop: Spacing.lg }]} disabled={isLoading}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InputField({
  label, placeholder, value, onChangeText, secureTextEntry = false,
  keyboardType = 'default', autoCapitalize = 'words', editable = true,
}: any) {
  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, !editable && styles.inputDisabled]}
        placeholder={placeholder}
        placeholderTextColor="#B8AECC"
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        editable={editable}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 56,
    paddingBottom: 32,
    paddingHorizontal: Spacing['2xl'],
  },
  headerLogo: {
    fontFamily: 'serif',
    fontSize: 28,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 6,
    textAlign: 'auto',
  },
  headerTitle: {
    fontSize: Typography.size['2xl'],
    fontWeight: Typography.weight.extrabold,
    color: '#FFFFFF',
    textAlign: 'auto',
  },
  headerSub: {
    fontSize: Typography.size.base,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4,
    textAlign: 'auto',
  },
  scroll: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: Spacing.xl, paddingBottom: 60 },

  card: {
    backgroundColor: Colors.cardBg,
    borderRadius: Radius['2xl'],
    padding: Spacing['2xl'],
    ...Shadows.card,
  },
  sectionLabel: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.secondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.lg,
    textAlign: 'auto',
  },

  fieldLabel: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
    color: Colors.textSecondary,
    marginBottom: 6,
    textAlign: 'auto',
  },
  roleToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3E8FF',
    borderRadius: Radius.lg,
    padding: 4,
    marginBottom: Spacing.xl,
  },
  roleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: Radius.md,
  },
  roleBtnActive: {
    backgroundColor: '#FFFFFF',
    ...Shadows.button,
  },
  roleBtnText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.textSecondary,
  },
  roleBtnTextActive: {
    color: Colors.primary,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: Typography.size.base,
    color: Colors.textPrimary,
    backgroundColor: '#FAFAFA',
    textAlign: 'auto',
  },
  inputDisabled: {
    opacity: 0.6,
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    color: '#DC2626',
    fontSize: Typography.size.sm,
    textAlign: 'auto',
  },
  loadingContainer: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.md,
  },
  forgotText: {
    color: Colors.primary,
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
  },

  backRow: { alignItems: 'center', marginTop: Spacing.xl },
  backText: { color: Colors.textSecondary, fontSize: Typography.size.sm },
  boldLink: { color: Colors.primary, fontWeight: Typography.weight.bold },
});
