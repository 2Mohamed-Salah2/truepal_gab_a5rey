/**
 * Chat Screen with Real AI Integration
 * Connects to backend AI via chatService
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme/Theme';
import ChatBubble from '../../components/ChatBubble';
import { useTruePal } from '../../context/TruePalContext';
import { Ionicons } from '@expo/vector-icons';

interface Message {
  id: string;
  text: string;
  sender: 'ai' | 'child';
  timestamp: string;
}

export default function ChildChatScreen({ navigation }: any) {
  const { sendChatMessage, getChatHistory, isLoading } = useTruePal();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // Load chat history on mount
  useEffect(() => {
    loadChatHistory();
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const loadChatHistory = async () => {
    try {
      setIsLoadingHistory(true);
      const history = await getChatHistory({ limit: 50 });

      // Convert backend format to UI format
      const formattedMessages: Message[] = history.messages.map((msg: any, index: number) => ({
        id: `${index}`,
        text: msg.content,
        sender: msg.sender as 'ai' | 'child',
        timestamp: new Date(msg.created_at * 1000).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));

      // Add initial greeting if no messages
      if (formattedMessages.length === 0) {
        formattedMessages.push({
          id: '0',
          text: "Yay, you're here! 🎉 How have you been? Tell me everything!",
          sender: 'ai',
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
      }

      setMessages(formattedMessages);
    } catch (error) {
      console.error('Error loading chat history:', error);
      // Fallback to initial greeting if fetch fails
      setMessages([{
        id: '0',
        text: "Yay, you're here! 🎉 How have you been? Tell me everything!",
        sender: 'ai',
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }]);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isSending) return;

    const userMessage = input.trim();
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Add user message to UI immediately
    const userMsg: Message = {
      id: Date.now().toString(),
      text: userMessage,
      sender: 'child',
      timestamp: now,
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      // Send to backend AI
      const response = await sendChatMessage(userMessage);

      // Add AI response
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: response.response_text || 'Sorry, I could not understand that. Please try again.',
        sender: 'ai',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error: any) {
      console.error('Error sending message:', error);

      // Show error message
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Oops! Something went wrong. Please try again.',
        sender: 'ai',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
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
          <Ionicons
            name="arrow-back"
            size={20}
            color={Colors.primary}
            style={{ transform: [{ scaleX: 1 }] }}
          />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.tomAvatar}>
            <Text style={{ fontSize: 20 }}>🤖</Text>
          </View>
          <View>
            <Text style={styles.headerName}>TruePal AI</Text>
            <View style={styles.onlineDot}>
              <View style={styles.onlineDotInner} />
              <Text style={styles.onlineText}>Online</Text>
            </View>
          </View>
        </View>

        <View style={{ width: 40, height: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {isLoadingHistory ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading chat history...</Text>
          </View>
        ) : (
          <>
            <ScrollView
              ref={scrollViewRef}
              contentContainerStyle={styles.chatScroll}
              showsVerticalScrollIndicator={false}
            >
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

              {isSending && (
                <View style={styles.typingIndicator}>
                  <View style={styles.typingDot} />
                  <View style={styles.typingDot} />
                  <View style={styles.typingDot} />
                </View>
              )}
            </ScrollView>

            {/* Composer */}
            <View style={styles.composer}>
              <TouchableOpacity
                style={styles.cameraBtn}
                activeOpacity={0.8}
                disabled={isSending}
              >
                <Text style={{ fontSize: 20 }}>📷</Text>
              </TouchableOpacity>

              <TextInput
                style={styles.input}
                placeholder="Type a message..."
                placeholderTextColor="#B8AECC"
                value={input}
                onChangeText={setInput}
                multiline
                editable={!isSending}
                maxLength={500}
              />

              <TouchableOpacity
                style={[
                  styles.micBtn,
                  input.trim() && styles.micBtnSend,
                  isSending && styles.micBtnDisabled,
                ]}
                onPress={handleSend}
                activeOpacity={0.85}
                disabled={isSending || !input.trim()}
              >
                {isSending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={{ fontSize: 22 }}>
                    {input.trim() ? '➤' : '🎤'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EDE0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tomAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EDE0FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.secondary,
  },
  headerName: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },
  onlineDot: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  onlineDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  onlineText: {
    fontSize: Typography.size.xs,
    color: '#10B981',
    fontWeight: Typography.weight.semibold,
  },

  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EDE0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: Spacing.lg,
    color: Colors.textSecondary,
    fontSize: Typography.size.sm,
  },

  chatScroll: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  dateChip: {
    alignSelf: 'center',
    backgroundColor: '#EDE0FF',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    marginBottom: Spacing.lg,
  },
  dateChipText: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginVertical: Spacing.md,
    marginStart: Spacing.md,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.secondary,
  },

  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: '#EDE0FF',
  },
  cameraBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EDE0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.cardBg,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: Typography.size.base,
    color: Colors.textPrimary,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  micBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#DDD6FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  micBtnSend: {
    backgroundColor: Colors.secondary,
  },
  micBtnDisabled: {
    opacity: 0.5,
  },
});
