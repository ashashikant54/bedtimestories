import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { NightBackground } from '../components/NightBackground';
import { colors } from '../constants/theme';
import { api, setTokens } from '../lib/api';

export default function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password) { Alert.alert('Error', 'Please fill in all fields'); return; }
    setLoading(true);
    try {
      const endpoint = isSignup ? '/auth/signup' : '/auth/login';
      const { data } = await api.post(endpoint, { email, password });
      await setTokens(data.tokens.accessToken, data.tokens.refreshToken);
      navigation.replace('Main');
    } catch (err: any) {
      const msg = err.response?.data?.error;
      Alert.alert('Error', msg === 'EMAIL_TAKEN' ? 'Email already registered' : msg === 'INVALID_CREDENTIALS' ? 'Incorrect email or password' : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <NightBackground>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>✦ Moonlit</Text>
          <Text style={styles.tagline}>Bedtime stories, made just for your little one</Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{isSignup ? 'Create Account' : 'Welcome Back'}</Text>

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Min 6 characters"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
            />

            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleSubmit} disabled={loading}>
              <Text style={styles.btnText}>{loading ? '...' : isSignup ? 'Create Account' : 'Sign In'}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setIsSignup(!isSignup)} style={styles.switchRow}>
              <Text style={styles.switchText}>
                {isSignup ? 'Already have an account? ' : "Don't have an account? "}
                <Text style={styles.switchLink}>{isSignup ? 'Sign In' : 'Sign Up'}</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </NightBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  logo: { fontSize: 36, color: colors.gold, fontWeight: 'bold', marginBottom: 8, textAlign: 'center' },
  tagline: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginBottom: 40, lineHeight: 20 },
  card: { width: '100%', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 22, fontWeight: 'bold', color: colors.star, marginBottom: 24, textAlign: 'center' },
  label: { fontSize: 12, fontWeight: '700', color: colors.textMuted, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 },
  input: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 15, color: colors.star, marginBottom: 16 },
  btn: { backgroundColor: colors.indigo, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, shadowColor: colors.violet, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  switchRow: { marginTop: 16, alignItems: 'center' },
  switchText: { color: colors.textMuted, fontSize: 14 },
  switchLink: { color: colors.gold, fontWeight: 'bold' },
});
