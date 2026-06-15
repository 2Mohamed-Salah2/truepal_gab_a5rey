import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import ChatBubble from '../../components/ChatBubble';

const MOCK_MESSAGES = [
  { id: '1', text: "Hello! I'm here to help you with parenting strategies and ideas. What would you like to work on today?", sender: 'ai' as const, timestamp: '9:30 AM' },
  { id: '2', text: "I'd love some tips on how to encourage my daughter to read more.", sender: 'parent' as const, timestamp: '9:31 AM' },
  { id: '3', text: "Great question! Here are some evidence-based strategies:\n\n1. Create a cozy reading nook together\n2. Let her choose her own books at the library\n3. Read together for 15 mins before bedtime\n4. Lead by example — read where she can see you!", sender: 'ai' as const, timestamp: '9:31 AM' },
  { id: '4', text: "We tried the bedtime reading and she loves it! Any book recommendations for a 7-year-old?", sender: 'parent' as const, timestamp: '9:35 AM' },
  { id: '5', text: "Wonderful! For a 7-year-old, I'd recommend:\n• \"The Magic Tree House\" series by Mary Pope Osborne\n• \"Diary of a Wimpy Kid\" (simple and funny)\n• \"Charlotte's Web\" by E.B. White\n\nThese balance fun with meaningful lessons.", sender: 'ai' as const, timestamp: '9:35 AM' },
];

export default function ParentChatScreen({ navigation }: any) {
  const [messages, setMessages] = useState(MOCK_MESSAGES);
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;
    const newMsg = {
      id: Date.now().toString(),
      text: input.trim(),
      sender: 'parent' as const,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages(prev => [...prev, newMsg]);
    setInput('');

    setTimeout(() => {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        text: "That's a great point! I'm here to help you navigate any parenting challenge. Tell me more and we'll figure it out together.",
        sender: 'ai' as const,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }]);
    }, 1000);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack?.() ?? null} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.primary} />
        </TouchableOpacity>
        <View style={styles.aiPill}>
          <Ionicons name="hardware-chip-outline" size={18} color={Colors.primary} />
          <Text style={styles.aiPillText}>Chat with AI</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.chatScroll}
          showsVerticalScrollIndicator={false}
        >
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
          <TouchableOpacity style={styles.iconActionBtn} activeOpacity={0.8}>
            <Ionicons name="camera-outline" size={22} color={Colors.primary} />
          </TouchableOpacity>
          <TextInput
            style={styles.composerInput}
            placeholder="Type a message..."
            placeholderTextColor="#B8AECC"
            value={input}
            onChangeText={setInput}
            multiline
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={handleSend} activeOpacity={0.85}>
            {input.trim()
              ? <Ionicons name="send" size={20} color="#FFFFFF" />
              : <Ionicons name="mic-outline" size={22} color="#FFFFFF" />
            }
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
  aiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EDE0FF',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  aiPillText: { fontSize: Typography.size.base, fontWeight: Typography.weight.bold, color: Colors.primary },

  chatScroll: { paddingVertical: Spacing.xl, paddingBottom: 20 },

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
  iconActionBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#EDE0FF',
    alignItems: 'center', justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    backgroundColor: '#F3E8FF',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    fontSize: Typography.size.base,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  sendBtn: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    ...Shadows.button,
  },
});
