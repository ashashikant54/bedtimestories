import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator } from 'react-native';
import { NightBackground } from '../components/NightBackground';
import { colors } from '../constants/theme';
import { api } from '../lib/api';

const BADGE_COLORS: Record<string, { bg: string; text: string }> = {
  Adventure: { bg: 'rgba(245,200,66,0.2)', text: colors.gold },
  Magic:     { bg: 'rgba(240,180,255,0.2)', text: '#E8A8FF' },
  Friendship:{ bg: 'rgba(107,72,200,0.25)', text: '#B09EFF' },
  Silly:     { bg: 'rgba(245,168,35,0.2)', text: colors.amber },
  Calming:   { bg: 'rgba(100,200,180,0.2)', text: '#80EED8' },
  Nature:    { bg: 'rgba(100,200,100,0.2)', text: '#80EE80' },
  Space:     { bg: 'rgba(100,150,255,0.2)', text: '#A0B0FF' },
  Ocean:     { bg: 'rgba(50,150,200,0.2)', text: '#80C8F0' },
};

export default function HomeScreen({ navigation }: any) {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [quota, setQuota] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [profilesRes, quotaRes] = await Promise.all([
        api.get('/profiles'),
        api.get('/quota'),
      ]);

      const profiles = profilesRes.data;
      const active = profiles.find((p: any) => p.isActive) || profiles[0];
      setProfile(active);
      setQuota(quotaRes.data);

      if (active) {
        const sugRes = await api.get(`/suggestions?profileId=${active.id}`);
        setSuggestions(sugRes.data);
      }
    } catch (err: any) {
      if (err.response?.status === 401) navigation.replace('Login');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, []);
  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const tapSuggestion = async (s: any) => {
    await api.post(`/suggestions/${s.id}/tap`).catch(() => {});
    navigation.navigate('StoryLoading', {
      jobPayload: { childName: profile?.name || 'Child', activities: ['explored', 'played', 'rested'], character: profile?.favCharacter || 'Bluey', mood: 'magical', childProfileId: profile?.id },
      suggestionTitle: s.title,
    });
  };

  if (loading) return (
    <NightBackground>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    </NightBackground>
  );

  return (
    <NightBackground>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>✦ Moonlit</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Profiles')} style={styles.profileChip}>
            <View style={[styles.avatar, { backgroundColor: profile?.avatarColor || colors.violet }]}>
              <Text style={styles.avatarText}>{profile?.name?.[0] || '?'}</Text>
            </View>
            <Text style={styles.profileName}>{profile?.name || 'Add Child'}</Text>
            <Text style={styles.chevron}>▾</Text>
          </TouchableOpacity>
        </View>

        {/* Quota banner */}
        {quota?.tier === 'free' && (
          <View style={styles.quotaBanner}>
            <Text style={styles.quotaText}>
              {quota.storiesLimit - quota.storiesUsed} free {quota.storiesLimit - quota.storiesUsed === 1 ? 'story' : 'stories'} left today
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Paywall')}>
              <Text style={styles.quotaUpgrade}>Upgrade ✦</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Big CTA */}
        <TouchableOpacity style={styles.createBtn} onPress={() => navigation.navigate('CreateStory', { profile })}>
          <Text style={styles.createIcon}>✨</Text>
          <View>
            <Text style={styles.createTitle}>Create Tonight's Story</Text>
            <Text style={styles.createSub}>Personalised for {profile?.name || 'your child'}</Text>
          </View>
        </TouchableOpacity>

        {/* Suggestions */}
        {suggestions.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Tonight's Picks</Text>
            {suggestions.map((s) => {
              const badge = BADGE_COLORS[s.themeTag] || BADGE_COLORS.Magic;
              return (
                <TouchableOpacity key={s.id} style={styles.storyCard} onPress={() => tapSuggestion(s)}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle} numberOfLines={2}>{s.title}</Text>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.badgeText, { color: badge.text }]}>{s.themeTag}</Text>
                    </View>
                  </View>
                  <Text style={styles.cardTeaser} numberOfLines={2}>{s.teaser}</Text>
                </TouchableOpacity>
              );
            })}
          </>
        )}

        {!profile && (
          <TouchableOpacity style={styles.addProfileBtn} onPress={() => navigation.navigate('Profiles')}>
            <Text style={styles.addProfileText}>+ Add your first child's profile</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </NightBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  logo: { fontSize: 22, fontWeight: 'bold', color: colors.gold },
  profileChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.soft, borderRadius: 24, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
  profileName: { color: colors.star, fontWeight: 'bold', fontSize: 13 },
  chevron: { color: colors.textMuted, fontSize: 11 },
  quotaBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(245,168,35,0.1)', borderRadius: 12, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(245,168,35,0.25)' },
  quotaText: { color: colors.amber, fontSize: 13, fontWeight: '600' },
  quotaUpgrade: { color: colors.gold, fontWeight: 'bold', fontSize: 13 },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.indigo, borderRadius: 18, padding: 20, marginBottom: 28, shadowColor: colors.violet, shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  createIcon: { fontSize: 28 },
  createTitle: { color: 'white', fontWeight: 'bold', fontSize: 17 },
  createSub: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 2 },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', color: colors.textMuted, marginBottom: 12 },
  storyCard: { backgroundColor: colors.soft, borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6, gap: 8 },
  cardTitle: { color: colors.star, fontWeight: 'bold', fontSize: 15, flex: 1 },
  badge: { borderRadius: 20, paddingVertical: 3, paddingHorizontal: 8, flexShrink: 0 },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  cardTeaser: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  addProfileBtn: { backgroundColor: colors.soft, borderRadius: 14, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  addProfileText: { color: colors.violet, fontWeight: 'bold', fontSize: 15 },
});
