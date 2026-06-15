import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Radius, Spacing, Shadows } from '../theme/Theme';

interface ChatBubbleProps {
  text: string;
  sender: 'ai' | 'parent' | 'child';
  avatar?: string;
  timestamp?: string;
}

export default function ChatBubble({ text, sender, avatar, timestamp }: ChatBubbleProps) {
  const isLeading = sender === 'ai';

  const bubbleStyle = {
    ai:     styles.bubbleAI,
    parent: styles.bubbleParent,
    child:  styles.bubbleChild,
  }[sender];

  // React Native logical properties automatically flip in RTL mode!
  // In LTR, 'start' is left, 'end' is right.
  // In RTL, 'start' is right, 'end' is left.
  const tailRadiusStyle = isLeading
    ? { borderTopStartRadius: 4 }
    : { borderTopEndRadius: 4 };

  return (
    <View
      style={[
        styles.wrapper,
        isLeading
          ? { justifyContent: 'flex-start' }
          : { justifyContent: 'flex-end' },
      ]}
    >
      {isLeading && (
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{avatar ?? '🤖'}</Text>
        </View>
      )}
      <View style={styles.bubbleCol}>
        <View style={[styles.bubble, bubbleStyle, tailRadiusStyle]}>
          <Text style={styles.text}>{text}</Text>
        </View>
        {timestamp && (
          <Text
            style={[
              styles.timestamp,
              isLeading
                ? { alignSelf: 'flex-start', marginStart: 4 }
                : { alignSelf: 'flex-end',   marginEnd: 4 },
            ]}
          >
            {timestamp}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: 6,
    paddingHorizontal: 12,
    gap: 8,
  },

  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EDE0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  avatarText: { fontSize: 18 },

  bubbleCol: { maxWidth: '72%', gap: 3 },

  bubble: {
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    ...Shadows.card,
  },
  bubbleAI: {
    backgroundColor: '#FFFDE7',
    borderColor: '#E5C97A',
  },
  bubbleParent: {
    backgroundColor: Colors.parentBubble,
    borderColor: '#6EE7B7',
  },
  bubbleChild: {
    backgroundColor: '#D1FAE5',
    borderColor: '#6EE7B7',
  },

  text: {
    fontSize: Typography.size.base,
    color: Colors.textPrimary,
    lineHeight: 22,
    textAlign: 'auto',
  },
  timestamp: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },
});
