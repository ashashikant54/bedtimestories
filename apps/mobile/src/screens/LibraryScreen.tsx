import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { NightBackground } from '../components/NightBackground';
import { colors, API_URL } from '../constants/theme';
import { api } from '../lib/api';

export default function LibraryScreen({ navigation }: any) {
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStories = useCallback(async () => {
    try {
      const { data } = await api.get('/stories?limit=50');
      setStories(data.stories);
    } catch {
      Alert.alert('Error', 'Could not load stories');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchStories(); }, [fetchStories]));

  const deleteStory = (id: string) => {
    Alert.alert('Delete Story', 'This story will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await api.delete(`/stories/${id}`).catch(() => {});
          setStories(prev => prev.filter(s => s.id !== id));
        },
      },
    ]);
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
      <View style={styles.container}>
        <Text style={styles.heading}>Story Library</Text>

        {stories.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📚</Text>
            <Text style={styles.emptyTitle}>No stories yet</Text>
            <Text style={styles.emptySub}>Your generated stories will appear here</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('CreateStory', {})}>
              <Text style={styles.emptyBtnText}>Create First Story</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={stories}
            keyExtractor={s => s.id}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchStories(); }} tintColor={colors.gold} />}
            renderItem={({ item: s }) => (
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('StoryView', { story: s })}
                onLongPress={() => deleteStory(s.id)}
              >
                <View style={styles.thumb}>
                  {s.illustrationPath
                    ? <Image source={{ uri: `${API_URL}${s.illustrationPath}` }} style={styles.thumbImg} contentFit="cover" />
                    : <Text style={{ fontSize: 24 }}>🌙</Text>
                  }
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{s.title}</Text>
                  <Text style={styles.cardMeta}>{s.childName} · {new Date(s.createdAt).toLocaleDateString()}</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    </NightBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 56 },
  heading: { fontSize: 24, fontWeight: 'bold', color: colors.star, paddingHorizontal: 24, marginBottom: 16 },
  list: { padding: 24, paddingTop: 0 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.soft, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  thumb: { width: 60, height: 60, borderRadius: 10, backgroundColor: colors.mid, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbImg: { width: 60, height: 60, borderRadius: 10 },
  cardText: { flex: 1 },
  cardTitle: { color: colors.star, fontWeight: '700', fontSize: 14, lineHeight: 20 },
  cardMeta: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: colors.star, marginBottom: 8 },
  emptySub: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginBottom: 24 },
  emptyBtn: { backgroundColor: colors.indigo, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 24 },
  emptyBtnText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
});
