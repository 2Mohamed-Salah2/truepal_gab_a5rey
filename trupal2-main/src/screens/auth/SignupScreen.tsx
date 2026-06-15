import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import { useTruePal } from '../../context/TruePalContext';
import PressableButton from '../../components/PressableButton';

export default function SignupScreen({ navigation }: any) {
  const { signup, isLoading } = useTruePal();
  
  const [form, setForm] = useState({
    username: '',
    name: '',
    email: '',
    password: '',
    confirm: '',
    role: 'Parent',
    date_of_birth: '',
    gender: '',
    countery: '',
    agreed: false,
  });
  const [showRolePicker, setShowRolePicker] = useState(false);

  const update = (key: string, val: string | boolean) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const handleSignup = async () => {
    if (!form.username || !form.name || !form.email || !form.password) {
      Alert.alert('Missing Fields', 'Please fill in all required fields');
      return;
    }
    if (form.password !== form.confirm) {
      Alert.alert('Passwords Do Not Match', 'Passwords and confirm password must match');
      return;
    }
    if (!form.agreed) {
      Alert.alert('Terms Required', 'You must agree to the terms and conditions');
      return;
    }
    if (!form.date_of_birth) {
      Alert.alert('Date Required', 'Please enter your date of birth');
      return;
    }

    try {
      const signupData = {
        username: form.username,
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role === 'Parent' ? 'parent' : 'child',
        date_of_birth: form.date_of_birth,
        gender: form.gender,
        countery: form.countery,
      };

      await signup(signupData);
      // User is now logged in and app will redirect automatically
    } catch (error: any) {
      const message = error.response?.data?.detail || error.message || 'Signup failed';
      Alert.alert('Signup Error', message);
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
        <Text style={styles.headerTitle}>Create Your Account</Text>
        <Text style={styles.headerSub}>Your growth journey starts here!</Text>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Account Details */}
          <Text style={styles.sectionLabel}>Account Details</Text>

          <InputField
            label="Full Name"
            placeholder="John Doe"
            value={form.name}
            onChangeText={(v: string) => update('name', v)}
            editable={!isLoading}
          />
          <InputField
            label="Username"
            placeholder="johndoe"
            value={form.username}
            onChangeText={(v: string) => update('username', v)}
            editable={!isLoading}
          />
          <InputField
            label="Email"
            placeholder="john@example.com"
            value={form.email}
            onChangeText={(v: string) => update('email', v)}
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
          <InputField
            label="Confirm Password"
            placeholder="••••••••"
            value={form.confirm}
            onChangeText={(v: string) => update('confirm', v)}
            secureTextEntry
            editable={!isLoading}
          />

          {/* Role */}
          <Text style={styles.fieldLabel}>I am a</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => setShowRolePicker(!showRolePicker)}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            <Text style={styles.dropdownText}>
              {form.role === 'Parent' ? 'Parent' : 'Child'}
            </Text>
            <Text style={styles.dropdownChevron}>{showRolePicker ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {showRolePicker && (
            <View style={styles.dropdownMenu}>
              {['Parent', 'Child'].map((r, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.dropdownItem,
                    form.role === r ? styles.dropdownItemActive : null,
                  ]}
                  onPress={() => {
                    update('role', r);
                    setShowRolePicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      form.role === r ? styles.dropdownItemTextActive : null,
                    ]}
                  >
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Divider */}
          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>Additional Information</Text>

          <InputField
            label="Date of Birth"
            placeholder="YYYY-MM-DD"
            value={form.date_of_birth}
            onChangeText={(v: string) => update('date_of_birth', v)}
            editable={!isLoading}
          />
          <InputField
            label="Gender"
            placeholder="Male / Female / Other"
            value={form.gender}
            onChangeText={(v: string) => update('gender', v)}
            editable={!isLoading}
          />
          <InputField
            label="Country"
            placeholder="Your country"
            value={form.countery}
            onChangeText={(v: string) => update('countery', v)}
            editable={!isLoading}
          />

          {/* Checkbox */}
          <TouchableOpacity
            style={styles.checkRow}
            onPress={() => update('agreed', !form.agreed)}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            <View style={[styles.checkbox, form.agreed && styles.checkboxChecked]}>
              {form.agreed && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkLabel}>
              I agree to the 
              <Text style={styles.checkLink}> Terms of Service</Text>
            </Text>
          </TouchableOpacity>

          <PressableButton
            title={isLoading ? 'Creating Account...' : 'Sign Up'}
            onPress={handleSignup}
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

          <TouchableOpacity 
            onPress={() => navigation.replace('Login')} 
            style={styles.backRow}
            disabled={isLoading}
          >
            <Text style={styles.backText}>Already have an account? Log in</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={[styles.backRow, { marginTop: Spacing.lg }]}
            disabled={isLoading}
          >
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
  divider: { height: 1, backgroundColor: '#EDE0FF', marginVertical: Spacing.xl },

  fieldLabel: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
    color: Colors.textSecondary,
    marginBottom: 6,
    textAlign: 'auto',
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

  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: '#FAFAFA',
    marginBottom: Spacing.sm,
  },
  dropdownText:    { fontSize: Typography.size.base, color: Colors.textPrimary },
  dropdownChevron: { color: Colors.textSecondary, fontSize: 12 },
  dropdownMenu: {
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    borderRadius: Radius.md,
    backgroundColor: Colors.cardBg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    ...Shadows.card,
  },
  dropdownItem: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    alignItems: 'flex-start',
  },
  dropdownItemActive: { backgroundColor: '#EDE0FF' },
  dropdownItemText:       { fontSize: Typography.size.base, color: Colors.textPrimary },
  dropdownItemTextActive: { color: Colors.primary, fontWeight: Typography.weight.bold },

  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: Spacing.lg,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: { backgroundColor: Colors.secondary },
  checkmark: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  checkLabel: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
    textAlign: 'auto',
  },
  checkLink: { color: Colors.secondary, fontWeight: Typography.weight.semibold },
  loadingContainer: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },

  backRow: { alignItems: 'center', marginTop: Spacing.xl },
  backText: { color: Colors.textSecondary, fontSize: Typography.size.sm },
});
