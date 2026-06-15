/**
 * Planning Service
 * Handles mission proposals, negotiations, and trait tracking
 */

import client from '../httpClient';
import { API_ENDPOINTS } from '../config';
import {
  MissionPlan,
  TraitScore,
  TraitFeedback,
} from '../types';

export const planningService = {
  /**
   * Propose a new mission/goal
   */
  async proposeMission(data: {
    title: string;
    description: string;
    target_child_id?: number;
    target_trait?: string;
  }): Promise<MissionPlan> {
    try {
      const response = await client.post<MissionPlan>(
        API_ENDPOINTS.planning.proposeMission,
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Child responds to a proposed mission (accept/reject with optional objection)
   */
  async respondToMission(
    missionId: number,
    data: {
      accepted: boolean;
      objection_reason?: string;
    }
  ): Promise<{ message: string; mission: MissionPlan }> {
    try {
      const url = API_ENDPOINTS.planning.respondToMission.replace(
        '{mission_id}',
        String(missionId)
      );
      const response = await client.post<{
        message: string;
        mission: MissionPlan;
      }>(url, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get active missions for a child
   */
  async getActiveMissions(childId?: number): Promise<MissionPlan[]> {
    try {
      const params = childId ? { child_id: childId } : {};
      const response = await client.get<MissionPlan[]>(
        API_ENDPOINTS.planning.getActiveMissions,
        { params }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get child's trait scores and information
   */
  async getTraits(childId?: number): Promise<{
    traits: TraitScore[];
    wallet: any;
  }> {
    try {
      const params = childId ? { child_id: childId } : {};
      const response = await client.get<{
        traits: TraitScore[];
        wallet: any;
      }>(API_ENDPOINTS.planning.getTraits, { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Parent provides feedback on child's trait behavior
   */
  async submitTraitFeedback(feedback: TraitFeedback): Promise<{
    message: string;
    trait: TraitScore;
  }> {
    try {
      const response = await client.post<{
        message: string;
        trait: TraitScore;
      }>(API_ENDPOINTS.traits.feedback, feedback);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
