import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { NightBackground } from '../components/NightBackground';
import { colors } from '../constants/theme';
import { api } from '../lib/api';

const COPIES = ['Weaving your story...', 'Sprinkling some magic...', 'Drawing the illustration...', 'Almost ready...'];

export default function StoryLoadingScreen({ navigation, route }: any) {
  const { jobId, jobPayload } = route.params || {};
  const [copy, setCopy] = useState(COPIES[0]);
  const moonY = useRef(new Animated.Value(0)).current;
  const copyIdx = useRef(0);

  useEffect(() => {
    // Moon float animation
    const float = Animated.loop(Animated.sequence([
      Animated.timing(moonY, { toValue: -12, duration: 1500, useNativeDriver: true }),
      Animated.timing(moonY, { toValue: 0, duration: 1500, useNativeDriver: true }),
    ]));
    float.start();

    // Rotating copy
    const copyInterval = setInterval(() => {
      copyIdx.current = (copyIdx.current + 1) % COPIES.length;
      setCopy(COPIES[copyIdx.current]);
    }, 2500);

    // If we received a jobPayload instead of jobId, create the job first
    let activeJobId = jobId;

    const startPolling = (id: string) => {
      const poll = setInterval(async () => {
        try {
          const { data } = await api.get(`/stories/job/${id}`);
          if (data.status === 'done') {
            clearInterval(poll);
            float.stop();
            clearInterval(copyInterval);
            const storyRes = await api.get(`/stories/${data.storyId}`);
            navigation.replace('StoryView', { story: storyRes.data });
          } else if (data.status === 'failed') {
            clearInterval(poll);
            float.stop();
            clearInterval(copyInterval);
            navigation.replace('CreateStory', {});
          }
        } catch {
          // keep polling
        }
      }, 2000);
      return poll;
    };

    let pollTimer: ReturnType<typeof setInterval>;

    if (jobPayload) {
      // Generate from a suggestion tap
      api.post('/stories/generate', jobPayload)
        .then(({ data }) => {
          activeJobId = data.jobId;
          pollTimer = startPolling(activeJobId);
        })
        .catch(() => navigation.goBack());
    } else if (activeJobId) {
      pollTimer = startPolling(activeJobId);
    }

    return () => {
      float.stop();
      clearInterval(copyInterval);
      if (pollTimer) clearInterval(pollTimer);
    };
  }, []);

  return (
    <NightBackground>
      <View style={styles.center}>
        <Animated.Text style={[styles.moon, { transform: [{ translateY: moonY }] }]}>🌙</Animated.Text>
        <Text style={styles.copyText}>{copy}</Text>
        <Text style={styles.subText}>Creating something magical...</Text>
        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
      </View>
    </NightBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  moon: { fontSize: 80 },
  copyText: { fontSize: 20, fontWeight: 'bold', color: colors.star, textAlign: 'center', paddingHorizontal: 32 },
  subText: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  progressTrack: { width: 200, height: 3, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 3, width: '70%', backgroundColor: colors.violet, borderRadius: 4 },
});
