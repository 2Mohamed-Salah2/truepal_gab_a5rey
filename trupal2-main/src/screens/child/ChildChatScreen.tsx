import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import ChatBubble from '../../components/ChatBubble';
import MascotRobot from '../../components/MascotRobot';

const INITIAL_MESSAGES = [
  {
    id: '1',
    text: "Yay, you're here! 🎉 How have you been? Tell me everything!",
    sender: 'ai' as const,
    timestamp: '3:00 PM',
  },
  {
    id: '2',
    text: "I learned about dinosaurs today at school! Did you know a T-Rex had tiny arms?",
    sender: 'child' as const,
    timestamp: '3:01 PM',
  },
  {
    id: '3',
    text: "That's SO cool! 🦕 T-Rex arms were actually really powerful even though they were short. What's your favourite dinosaur? Mine is the Triceratops because it has three horns!",
    sender: 'ai' as const,
    timestamp: '3:01 PM',
  },
  {
    id: '4',
    text: "I like Brachiosaurus because it's super tall and can eat from tall trees! 🌳",
    sender: 'child' as const,
    timestamp: '3:02 PM',
  },
  {
    id: '5',
    text: "Amazing choice! 🌟 The Brachiosaurus was one of the tallest dinosaurs ever — about as tall as a 4-story building! You really know your dinosaurs. Have you read any dinosaur books lately?",
    sender: 'ai' as const,
    timestamp: '3:02 PM',
  },
];

const AI_RESPONSES = [
  "That's wonderful! Tell me more about it 😊",
  "Wow, you're so smart! I'm really proud of you! 🌟",
  "That sounds amazing! What did you feel when that happened?",
  "I love hearing about your day! What was the best part? ✨",
  "Great job! You're getting better every day! Keep it up! 💪",
];

export default function ChildChatScreen({ navigation }: any) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const childMsg = {
      id: Date.now().toString(),
      text: input.trim(),
      sender: 'child' as const,
      timestamp: now,
    };
    setMessages(prev => [...prev, childMsg]);
    setInput('');

    setTimeout(() => {
      const aiReply = AI_RESPONSES[Math.floor(Math.random() * AI_RESPONSES.length)];
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          text: aiReply,
          sender: 'ai' as const,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }, 900);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack?.()}
          style={styles.backBtn}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.tomAvatar}>
            <Text style={{ fontSize: 20 }}>🤖</Text>
          </View>
          <View>
            <Text style={styles.headerName}>Tom</Text>
            <View style={styles.onlineDot}>
              <View style={styles.onlineDotInner} />
              <Text style={styles.onlineText}>Online</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.callBtn} activeOpacity={0.8}>
          <Text style={{ fontSize: 20 }}>📞</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.chatScroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Date chip */}
          <View style={styles.dateChip}>
            <Text style={styles.dateChipText}>Today</Text>
          </View>

          {messages.map(msg => (
            <ChatBubble
              key={msg.id}
              text={msg.text}
              sender={msg.sender}
              timestamp={msg.timestamp}
            />
          ))}
        </ScrollView>

        {/* Composer */}
        <View style={styles.composer}>
          <TouchableOpacity style={styles.cameraBtn} activeOpacity={0.8}>
            <Text style={{ fontSize: 20 }}>📷</Text>
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder={`${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${t('childChatScreen.typeMessage')}`}
            placeholderTextColor="#B8AECC"
            value={input}
            onChangeText={setInput}
            multiline
            onSubmitEditing={handleSend}
          />

          <TouchableOpacity
            style={[styles.micBtn, input.trim() && styles.micBtnSend]}
            onPress={handleSend}
            activeOpacity={0.85}
          >
            <Text style={{ fontSize: 22 }}>
              {input.trim() ? '➤' : '🎤'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.cardBg,
    borderBottomWidth: 1,
    borderColor: '#EDE0FF',
    ...Shadows.card,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  backIcon: { fontSize: 18, color: Colors.primary },

  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tomAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.secondary,
  },
  headerName: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },
  onlineDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  onlineDotInner: {
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: Colors.successGreen,
  },
  onlineText: {
    fontSize: Typography.size.xs,
    color: Colors.successGreen,
    fontWeight: '600',
  },

  callBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },

  chatScroll: {
    paddingVertical: Spacing.xl,
    paddingBottom: 20,
  },
  dateChip: {
    alignSelf: 'center',
    backgroundColor: '#EDE0FF',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 4,
    marginBottom: Spacing.lg,
  },
  dateChipText: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    fontWeight: '600',
  },

  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? Spacing['2xl'] : Spacing.lg,
    backgroundColor: Colors.cardBg,
    borderTopWidth: 1,
    borderColor: '#EDE0FF',
  },
  cameraBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    backgroundColor: '#F3E8FF',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    fontSize: Typography.size.sm,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  micBtn: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    ...Shadows.button,
  },
  micBtnSend: {
    backgroundColor: Colors.secondary,
  },
});
