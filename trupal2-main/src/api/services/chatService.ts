/**
 * Chat Service
 * Handles all chat-related API calls
 */

import client from '../httpClient';
import { API_ENDPOINTS } from '../config';
import {
  ChatMessageRequest,
  ChatMessageResponse,
  ConversationHistoryRequest,
  ConversationHistoryResponse,
} from '../types';

export const chatService = {
  /**
   * Send a message to the AI and get response
   */
  async sendMessage(message: ChatMessageRequest): Promise<ChatMessageResponse> {
    try {
      const response = await client.post<ChatMessageResponse>(
        API_ENDPOINTS.chat.send,
        message
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get conversation history
   */
  async getHistory(
    params?: ConversationHistoryRequest
  ): Promise<ConversationHistoryResponse> {
    try {
      const response = await client.post<ConversationHistoryResponse>(
        API_ENDPOINTS.chat.history,
        params || {}
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Initiate a new conversation
   */
  async initiate(): Promise<any> {
    try {
      const response = await client.post(API_ENDPOINTS.chat.initiate);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * End day conversation and vectorize
   */
  async endDay(data?: any): Promise<any> {
    try {
      const response = await client.post(API_ENDPOINTS.chat.endDay, data || {});
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Search past conversations
   */
  async search(query: string): Promise<any> {
    try {
      const response = await client.post(API_ENDPOINTS.chat.search, { query });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
