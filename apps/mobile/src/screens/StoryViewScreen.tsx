import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Share, Alert, Linking } from 'react-native';
import { Image } from 'expo-image';
import { NightBackground } from '../components/NightBackground';
import { colors, API_URL } from '../constants/theme';
import { api } from '../lib/api';

export default function StoryViewScreen({ navigation, route }: any) {
  const { story } = route.params;
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    setSharing(true);
    try {
      const { data } = await api.post(`/stories/${story.id}/share`);
      await Share.share({ message: `🌙 "${story.title}" — A bedtime story for ${story.childName}\n\n${data.shareUrl}`, title: story.title });
    } catch {
      Alert.alert('Error', 'Could not create share link');
    } finally {
      setSharing(false);
    }
  };

  const illustrationUrl = story.illustrationPath ? `${API_URL}${story.illustrationPath}` : null;

  return (
    <NightBackground>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Illustration */}
        <View style={styles.illustrationContainer}>
          {illustrationUrl ? (
            <Image source={{ uri: illustrationUrl }} style={styles.illustration} contentFit="cover" />
          ) : (
            <View style={styles.illustrationPlaceholder}>
              <Text style={{ fontSize: 60 }}>🌙</Text>
            </View>
          )}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.navigate('Home')}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
        </View>

        {/* Story content */}
        <View style={styles.storyCard}>
          <Text style={styles.storyTitle}>{story.title}</Text>
          <View style={styles.divider} />
          <Text style={styles.storyBody}>{story.body}</Text>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.btnOutline} onPress={() => navigation.navigate('CreateStory', {})}>
            <Text style={styles.btnOutlineText}>🔄 New Story</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnFilled, sharing && styles.btnDisabled]} onPress={handleShare} disabled={sharing}>
            <Text style={styles.btnFilledText}>{sharing ? '...' : '🔗 Share'}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </NightBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: 24 },
  illustrationContainer: { position: 'relative', width: '100%', aspectRatio: 4 / 3 },
  illustration: { width: '100%', height: '100%' },
  illustrationPlaceholder: { width: '100%', height: '100%', backgroundColor: colors.mid, alignItems: 'center', justifyContent: 'center' },
  backBtn: { position: 'absolute', top: 52, left: 20, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: 'white', fontSize: 18 },
  storyCard: { margin: 20, backgroundColor: colors.soft, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: colors.border },
  storyTitle: { fontSize: 24, fontWeight: 'bold', color: colors.star, lineHeight: 30, marginBottom: 16 },
  divider: { height: 1, backgroundColor: colors.border, marginBottom: 16 },
  storyBody: { fontSize: 18, lineHeight: 30, color: 'rgba(255,255,255,0.85)', fontWeight: '300' },
  actions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  btnOutline: { flex: 1, padding: 15, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft, alignItems: 'center' },
  btnOutlineText: { color: colors.star, fontWeight: '700', fontSize: 14 },
  btnFilled: { flex: 1, padding: 15, borderRadius: 14, backgroundColor: colors.indigo, alignItems: 'center', shadowColor: colors.violet, shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  btnDisabled: { opacity: 0.6 },
  btnFilledText: { color: 'white', fontWeight: '700', fontSize: 14 },
});
