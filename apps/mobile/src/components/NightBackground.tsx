import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

const STAR_COUNT = 80;

const Star = ({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) => {
  const opacity = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(opacity, { toValue: 0.9, duration: 1500, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.2, duration: 1500, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View
      style={[styles.star, { left: x, top: y, width: size, height: size, borderRadius: size, opacity }]}
    />
  );
};

const stars = Array.from({ length: STAR_COUNT }, (_, i) => ({
  id: i,
  x: Math.random() * width,
  y: Math.random() * height,
  size: Math.random() * 2.5 + 0.5,
  delay: Math.random() * 4000,
}));

export const NightBackground = ({ children }: { children: React.ReactNode }) => (
  <View style={styles.container}>
    <LinearGradient
      colors={['#0B0C2A', '#12143D', '#0B0C2A']}
      style={StyleSheet.absoluteFillObject}
    />
    {stars.map((s) => <Star key={s.id} {...s} />)}
    {children}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0C2A' },
  star: { position: 'absolute', backgroundColor: 'white' },
});
