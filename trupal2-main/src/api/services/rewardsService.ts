/**
 * Rewards Service
 * Handles reward creation, listing, and redemption
 */

import client from '../httpClient';
import { API_ENDPOINTS } from '../config';
import {
  CreateRewardRequest,
  Reward,
  RedemptionRequest,
} from '../types';

export const rewardsService = {
  /**
   * Create a new reward (parent only)
   */
  async createReward(data: CreateRewardRequest): Promise<Reward> {
    try {
      const response = await client.post<Reward>(
        API_ENDPOINTS.rewards.create,
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get list of available rewards for the child
   */
  async getRewards(childId?: number): Promise<Reward[]> {
    try {
      const params = childId ? { child_id: childId } : {};
      const response = await client.get<Reward[]>(
        API_ENDPOINTS.rewards.list,
        { params }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Child requests to redeem a reward
   */
  async redeemReward(rewardId: number): Promise<{ message: string }> {
    try {
      const url = API_ENDPOINTS.rewards.redeem.replace('{id}', String(rewardId));
      const response = await client.post<{ message: string }>(url);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get pending redemption requests (parent view)
   */
  async getPendingRedemptions(): Promise<RedemptionRequest[]> {
    try {
      const response = await client.get<RedemptionRequest[]>(
        API_ENDPOINTS.rewards.getPendingRedemptions
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Parent approves a redemption request
   */
  async approveRedemption(redemptionId: number): Promise<{ message: string }> {
    try {
      const url = API_ENDPOINTS.rewards.approveRedemption.replace(
        '{id}',
        String(redemptionId)
      );
      const response = await client.post<{ message: string }>(url);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Parent rejects a redemption request
   */
  async rejectRedemption(redemptionId: number): Promise<{ message: string }> {
    try {
      const url = API_ENDPOINTS.rewards.rejectRedemption.replace(
        '{id}',
        String(redemptionId)
      );
      const response = await client.post<{ message: string }>(url);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get redemption history
   */
  async getRedemptionHistory(): Promise<RedemptionRequest[]> {
    try {
      const response = await client.get<RedemptionRequest[]>(
        API_ENDPOINTS.rewards.getRedemptionHistory
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
