import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Colors, Radius } from '../theme/Theme';

interface ProgressBarProps {
  progress: number; // 0–100
  color?: string;
  height?: number;
  backgroundColor?: string;
  animated?: boolean;
}

export default function ProgressBar({
  progress,
  color = Colors.gold,
  height = 8,
  backgroundColor = '#EDE0FF',
  animated = true,
}: ProgressBarProps) {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (animated) {
      Animated.timing(widthAnim, {
        toValue: Math.min(progress, 100),
        duration: 600,
        useNativeDriver: false,
      }).start();
    }
  }, [progress]);

  const widthInterpolated = animated
    ? widthAnim.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%'],
      })
    : `${Math.min(progress, 100)}%`;

  return (
    <View style={[styles.track, { height, backgroundColor, borderRadius: Radius.full }]}>
      <Animated.View
        style={[
          styles.fill,
          {
            width: widthInterpolated as any,
            height,
            backgroundColor: color,
            borderRadius: Radius.full,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    overflow: 'hidden',
    width: '100%',
  },
  fill: {},
});
