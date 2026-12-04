import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck, Eye, EyeOff, Lock, User, KeyRound, Server } from 'lucide-react-native';
import { colors, radius, shadows } from '../../theme/theme';
import { FormInput } from '../../shared/components/FormInput';
import { useAuth } from './AuthContext';
import { apiRequest } from '../../data/apiClient';
import { API_ENVIRONMENTS, ApiEnvironment } from '../../config/env';

export function LoginScreen() {
  const { login, apiEnv, setApiEnv, sessionExpiredMessage, clearExpiredMessage } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEnvPicker, setShowEnvPicker] = useState(false);

  // Forgot Password OTP Flow
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'verify'>('request');
  const [forgotUser, setForgotUser] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }
    setLoading(true);
    setError(null);
    clearExpiredMessage();
    try {
      await login(username.trim(), password, 'admin');
    } catch (err: any) {
      setError(err?.message || 'Sign in failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    if (!forgotUser.trim()) {
      setError('Enter your registered hotel admin or staff username.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<any>('/api/auth/forgot-password/request-otp', {
        method: 'POST',
        skipAuth: true,
        body: { username: forgotUser.trim(), portalMode: 'admin' },
      });
      setMaskedEmail(res?.maskedEmail || 'your registered email');
      setForgotStep('verify');
      setForgotMsg(`OTP sent to ${res?.maskedEmail || 'registered email'} (valid 10 mins).`);
    } catch (err: any) {
      setError(err?.message || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyReset = async () => {
    if (!otp.trim() || newPassword.length < 6) {
      setError('Enter the 6-digit OTP and a new password (min 6 characters).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiRequest<any>('/api/auth/forgot-password/verify-reset', {
        method: 'POST',
        skipAuth: true,
        body: { username: forgotUser.trim(), otp: otp.trim(), newPassword },
      });
      setForgotMode(false);
      setForgotStep('request');
      setUsername(forgotUser.trim());
      setPassword('');
      setForgotMsg('Password updated! Please sign in with your new password.');
    } catch (err: any) {
      setError(err?.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* DirectStay Executive Dark Header Brand Block */}
          <View style={styles.brandHeader}>
            <View style={styles.logoTile}>
              <Text style={styles.logoText}>DS</Text>
            </View>
            <Text style={styles.brandTitle}>DirectStay PMS</Text>
            <Text style={styles.brandSubtitle}>
              Hotel Admin Portal • Complete Operations Suite
            </Text>
            <View style={styles.secureBadge}>
              <ShieldCheck size={13} color={colors.gold} />
              <Text style={styles.secureBadgeText}>
                Authoritative Sync • {API_ENVIRONMENTS[apiEnv].label}
              </Text>
            </View>
          </View>

          {/* Auth Card */}
          <View style={styles.card}>
            {sessionExpiredMessage ? (
              <View style={styles.warningBanner}>
                <Text style={styles.warningText}>{sessionExpiredMessage}</Text>
              </View>
            ) : null}

            {forgotMsg ? (
              <View style={styles.successBanner}>
                <Text style={styles.successText}>{forgotMsg}</Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {!forgotMode ? (
              <>
                <Text style={styles.cardTitle}>Sign In to /admin</Text>
                <Text style={styles.cardDesc}>
                  Enter your hotel admin, manager, receptionist, or accountant credentials.
                </Text>

                <FormInput
                  label="Username"
                  required
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Enter admin or staff username"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <View style={{ position: 'relative' }}>
                  <FormInput
                    label="Password"
                    required
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter password"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword((v) => !v)}
                    accessibilityLabel="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={colors.textSecondary} />
                    ) : (
                      <Eye size={18} color={colors.textSecondary} />
                    )}
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  onPress={handleLogin}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.espresso} />
                  ) : (
                    <>
                      <Lock size={16} color={colors.espresso} />
                      <Text style={styles.primaryBtnText}>Sign In to Admin Panel</Text>
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.footerRow}>
                  <TouchableOpacity
                    onPress={() => {
                      setForgotMode(true);
                      setForgotUser(username);
                      setError(null);
                      setForgotMsg(null);
                    }}
                  >
                    <Text style={styles.linkText}>Forgot Password (Email OTP)?</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.envToggle}
                    onPress={() => setShowEnvPicker((v) => !v)}
                  >
                    <Server size={13} color={colors.textSecondary} />
                    <Text style={styles.envToggleText}>
                      {apiEnv === 'staging' ? 'Local Test' : 'Production'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.cardTitle}>Reset Password via Email OTP</Text>
                <Text style={styles.cardDesc}>
                  {forgotStep === 'request'
                    ? 'Enter your username to receive a 6-digit verification code on your registered email.'
                    : `Enter the OTP sent to ${maskedEmail} and choose a new password.`}
                </Text>

                <FormInput
                  label="Registered Username"
                  required
                  value={forgotUser}
                  onChangeText={setForgotUser}
                  placeholder="Enter username"
                  autoCapitalize="none"
                  editable={forgotStep === 'request'}
                />

                {forgotStep === 'verify' ? (
                  <>
                    <FormInput
                      label="6-Digit OTP"
                      required
                      value={otp}
                      onChangeText={setOtp}
                      placeholder="123456"
                      keyboardType="number-pad"
                    />
                    <FormInput
                      label="New Password (min 6 chars)"
                      required
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder="Enter new password"
                      secureTextEntry
                    />
                  </>
                ) : null}

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  onPress={forgotStep === 'request' ? handleRequestOtp : handleVerifyReset}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.espresso} />
                  ) : (
                    <>
                      <KeyRound size={16} color={colors.espresso} />
                      <Text style={styles.primaryBtnText}>
                        {forgotStep === 'request' ? 'Send Verification OTP' : 'Verify & Update Password'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.backToLoginBtn}
                  onPress={() => {
                    setForgotMode(false);
                    setForgotStep('request');
                    setError(null);
                  }}
                >
                  <User size={14} color={colors.textSecondary} />
                  <Text style={styles.backToLoginText}>Back to Sign In</Text>
                </TouchableOpacity>
              </>
            )}

            {showEnvPicker ? (
              <View style={styles.envPanel}>
                <Text style={styles.envTitle}>Server Environment</Text>
                <View style={styles.envRow}>
                  {(['staging', 'production'] as ApiEnvironment[]).map((envKey) => {
                    const active = apiEnv === envKey;
                    return (
                      <TouchableOpacity
                        key={envKey}
                        style={[styles.envChip, active && styles.envChipActive]}
                        onPress={() => setApiEnv(envKey)}
                      >
                        <Text style={[styles.envChipText, active && styles.envChipTextActive]}>
                          {API_ENVIRONMENTS[envKey].label}
                        </Text>
                        <Text style={styles.envUrlText} numberOfLines={1}>
                          {API_ENVIRONMENTS[envKey].baseUrl}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.espresso },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoTile: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoText: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.espresso,
    letterSpacing: -0.5,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.68)',
    marginTop: 4,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: 'rgba(196,154,58,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(196,154,58,0.3)',
  },
  secureBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.gold,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 20,
    ...shadows.card,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 18,
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    top: 30,
    padding: 6,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
    marginTop: 6,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.espresso,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.goldDark,
  },
  envToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  envToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  backToLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 8,
  },
  backToLoginText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  errorBanner: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.danger,
  },
  warningBanner: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 12,
  },
  warningText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.warning,
  },
  successBanner: {
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 12,
  },
  successText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.success,
  },
  envPanel: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  envTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  envRow: {
    flexDirection: 'row',
    gap: 8,
  },
  envChip: {
    flex: 1,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  envChipActive: {
    borderColor: colors.gold,
    backgroundColor: colors.goldSoft,
  },
  envChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  envChipTextActive: {
    color: colors.espresso,
  },
  envUrlText: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
});
