import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { NightBackground } from '../components/NightBackground';
import { colors } from '../constants/theme';
import { api } from '../lib/api';

export default function PaywallScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      await api.post('/quota/mock-upgrade');
      Alert.alert('⭐ Premium Unlocked!', 'You now have unlimited stories, 5 profiles, and full history.', [
        { text: 'Awesome!', onPress: () => navigation.navigate('Home') },
      ]);
    } catch {
      Alert.alert('Error', 'Upgrade failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <NightBackground>
      <View style={styles.container}>
        <TouchableOpacity style={styles.close} onPress={() => navigation.goBack()}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>

        <Text style={styles.moon}>🌙</Text>
        <Text style={styles.title}>Unlock Moonlit Premium</Text>
        <Text style={styles.subtitle}>Tell unlimited bedtime stories, every night</Text>

        <View style={styles.features}>
          {[
            ['✨', 'Unlimited stories per day'],
            ['👦', 'Up to 5 child profiles'],
            ['📚', 'Unlimited story history'],
            ['⚡', 'Priority generation queue'],
          ].map(([icon, text]) => (
            <View key={text} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{icon}</Text>
              <Text style={styles.featureText}>{text}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleUpgrade} disabled={loading}>
          <Text style={styles.btnPrice}>$4.99 / month</Text>
          <Text style={styles.btnText}>{loading ? 'Processing...' : 'Start Premium'}</Text>
        </TouchableOpacity>

        <Text style={styles.note}>Mock upgrade for local dev. No real payment processed.</Text>

        <TouchableOpacity style={styles.skipBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.skipText}>Maybe later</Text>
        </TouchableOpacity>
      </View>
    </NightBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  close: { position: 'absolute', top: 52, right: 24, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: colors.textMuted, fontSize: 16 },
  moon: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 26, fontWeight: 'bold', color: colors.star, textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', marginBottom: 32 },
  features: { width: '100%', gap: 14, marginBottom: 32 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.soft, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border },
  featureIcon: { fontSize: 22 },
  featureText: { color: colors.star, fontSize: 15, fontWeight: '600' },
  btn: { width: '100%', backgroundColor: colors.indigo, borderRadius: 18, padding: 20, alignItems: 'center', shadowColor: colors.violet, shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  btnDisabled: { opacity: 0.6 },
  btnPrice: { color: colors.gold, fontSize: 13, fontWeight: '700', marginBottom: 4 },
  btnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  note: { color: colors.textMuted, fontSize: 11, textAlign: 'center', marginTop: 12 },
  skipBtn: { marginTop: 20 },
  skipText: { color: colors.textMuted, fontSize: 14 },
});
