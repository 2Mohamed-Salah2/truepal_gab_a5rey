/**
 * Stories Service
 * Handles story history and retrieval
 */

import client from '../httpClient';
import { API_ENDPOINTS } from '../config';
import { Story } from '../types';

export const storiesService = {
  /**
   * Get story history (completed stories)
   */
  async getStoryHistory(targetUserId?: number): Promise<Story[]> {
    try {
      const params = targetUserId ? { target_user_id: targetUserId } : {};
      const response = await client.get<Story[]>(
        API_ENDPOINTS.stories.history,
        { params }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get active/in-progress stories
   */
  async getActiveStories(targetUserId?: number): Promise<Story[]> {
    try {
      const params = targetUserId ? { target_user_id: targetUserId } : {};
      const response = await client.get<Story[]>(
        API_ENDPOINTS.stories.active,
        { params }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
