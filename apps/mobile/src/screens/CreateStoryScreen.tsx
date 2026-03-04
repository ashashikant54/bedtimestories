import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { NightBackground } from '../components/NightBackground';
import { colors } from '../constants/theme';
import { api } from '../lib/api';

const MOODS = [
  { key: 'calming', label: '😴 Calming' },
  { key: 'magical', label: '✨ Magical' },
  { key: 'silly', label: '🤪 Silly' },
  { key: 'adventurous', label: '🗺 Adventure' },
];

export default function CreateStoryScreen({ navigation, route }: any) {
  const profile = route.params?.profile;
  const [childName, setChildName] = useState(profile?.name || '');
  const [character, setCharacter] = useState(profile?.favCharacter || '');
  const [activity1, setActivity1] = useState('');
  const [activity2, setActivity2] = useState('');
  const [activity3, setActivity3] = useState('');
  const [mood, setMood] = useState('calming');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!childName.trim()) { Alert.alert('Missing', "What's your child's name?"); return; }
    if (!character.trim()) { Alert.alert('Missing', 'Which character should appear?'); return; }
    if (!activity1.trim() || !activity2.trim() || !activity3.trim()) { Alert.alert('Missing', 'Please fill in all 3 activities'); return; }

    setLoading(true);
    try {
      const { data } = await api.post('/stories/generate', {
        childName: childName.trim(),
        character: character.trim(),
        activities: [activity1.trim(), activity2.trim(), activity3.trim()],
        mood,
        childProfileId: profile?.id,
      });
      navigation.navigate('StoryLoading', { jobId: data.jobId });
    } catch (err: any) {
      const errorCode = err.response?.data?.error;
      if (errorCode === 'QUOTA_EXCEEDED') {
        Alert.alert("You've used all 3 free stories today", 'Upgrade to premium for unlimited stories.', [
          { text: 'Upgrade', onPress: () => navigation.navigate('Paywall') },
          { text: 'Cancel', style: 'cancel' },
        ]);
      } else {
        Alert.alert('Error', 'Failed to start story generation. Check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <NightBackground>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
              <Text style={styles.backText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Tonight's Story</Text>
          </View>

          {/* Child name */}
          <Text style={styles.label}>Child's Name</Text>
          <TextInput style={styles.input} value={childName} onChangeText={setChildName} placeholder="e.g. Mia" placeholderTextColor={colors.textMuted} />

          {/* Character */}
          <Text style={styles.label}>Favourite Character</Text>
          <TextInput style={styles.input} value={character} onChangeText={setCharacter} placeholder="e.g. Bluey, Peppa Pig..." placeholderTextColor={colors.textMuted} />

          {/* Activities */}
          <Text style={styles.label}>3 Things From Today</Text>
          {[{ val: activity1, set: setActivity1, n: '1', ph: 'e.g. went to the park' },
            { val: activity2, set: setActivity2, n: '2', ph: 'e.g. ate ice cream' },
            { val: activity3, set: setActivity3, n: '3', ph: 'e.g. played with blocks' }].map(({ val, set, n, ph }) => (
            <View key={n} style={styles.activityRow}>
              <View style={styles.activityNum}><Text style={styles.activityNumText}>{n}</Text></View>
              <TextInput style={[styles.input, styles.activityInput]} value={val} onChangeText={set} placeholder={ph} placeholderTextColor={colors.textMuted} />
            </View>
          ))}

          {/* Mood */}
          <Text style={styles.label}>Story Mood</Text>
          <View style={styles.moodRow}>
            {MOODS.map((m) => (
              <TouchableOpacity key={m.key} style={[styles.moodChip, mood === m.key && styles.moodChipActive]} onPress={() => setMood(m.key)}>
                <Text style={[styles.moodText, mood === m.key && styles.moodTextActive]}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Generate */}
          <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleGenerate} disabled={loading}>
            <Text style={styles.btnText}>{loading ? 'Starting...' : '🌙 Generate Story'}</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </NightBackground>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, paddingTop: 56 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 28 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backText: { color: colors.star, fontSize: 18 },
  title: { fontSize: 22, fontWeight: 'bold', color: colors.star },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', color: colors.textMuted, marginBottom: 8 },
  input: { backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 15, color: colors.star, marginBottom: 16, flex: 1 },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  activityInput: { marginBottom: 10 },
  activityNum: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.indigo, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  activityNumText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  moodChip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft },
  moodChipActive: { backgroundColor: colors.indigo, borderColor: colors.violet },
  moodText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  moodTextActive: { color: 'white' },
  btn: { backgroundColor: colors.indigo, borderRadius: 16, padding: 18, alignItems: 'center', shadowColor: colors.violet, shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 17 },
});
