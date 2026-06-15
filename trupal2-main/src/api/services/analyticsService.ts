/**
 * Analytics Service
 * Handles emotion tracking, alerts, and dashboard data for parents
 */

import client from '../httpClient';
import { API_ENDPOINTS } from '../config';
import {
  DailyEmotionResponse,
  EmotionPatternResponse,
  Alert,
} from '../types';

export const analyticsService = {
  /**
   * Get daily emotion summary for a child (parent view)
   */
  async getDailyEmotions(
    targetUserId: number
  ): Promise<DailyEmotionResponse> {
    try {
      const response = await client.get<DailyEmotionResponse>(
        API_ENDPOINTS.analytics.dailyEmotions,
        {
          params: { target_user_id: targetUserId },
        }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get emotion patterns over time
   */
  async getEmotionPatterns(
    targetUserId: number,
    days?: number
  ): Promise<Record<string, EmotionPatternResponse>> {
    try {
      const params: any = { target_user_id: targetUserId };
      if (days) params.days = days;

      const response = await client.get<
        Record<string, EmotionPatternResponse>
      >(API_ENDPOINTS.analytics.emotionPatterns, { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get alerts for a child
   */
  async getAlerts(targetUserId?: number): Promise<Alert[]> {
    try {
      const params = targetUserId ? { target_user_id: targetUserId } : {};
      const response = await client.get<Alert[]>(
        API_ENDPOINTS.analytics.alerts,
        { params }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get daily dashboard for parent
   */
  async getDailyDashboard(targetUserId: number): Promise<any> {
    try {
      const response = await client.get(
        API_ENDPOINTS.analytics.dailyDashboard,
        {
          params: { target_user_id: targetUserId },
        }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get weekly dashboard for parent
   */
  async getWeeklyDashboard(targetUserId: number): Promise<any> {
    try {
      const response = await client.get(
        API_ENDPOINTS.analytics.weeklyDashboard,
        {
          params: { target_user_id: targetUserId },
        }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
