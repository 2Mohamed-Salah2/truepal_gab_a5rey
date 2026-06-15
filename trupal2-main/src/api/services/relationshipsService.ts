/**
 * Relationships Service
 * Handles parent-child linking and relationship management
 */

import client from '../httpClient';
import { API_ENDPOINTS } from '../config';
import {
  ParentChildRequestCreate,
  ParentChildRequest,
  ParentChildResponse,
} from '../types';

export const relationshipsService = {
  /**
   * Parent sends a connection request to a child
   */
  async sendConnectionRequest(
    childEmail: string
  ): Promise<{ message: string }> {
    try {
      const data: ParentChildRequestCreate = { child_email: childEmail };
      const response = await client.post<{ message: string }>(
        API_ENDPOINTS.relationships.sendRequest,
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get pending connection requests for current user
   */
  async getPendingRequests(): Promise<ParentChildRequest[]> {
    try {
      const response = await client.get<ParentChildRequest[]>(
        API_ENDPOINTS.relationships.getPendingRequests
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Child responds to a connection request
   */
  async respondToRequest(
    requestId: number,
    accepted: boolean
  ): Promise<{ message: string }> {
    try {
      const response = await client.post<{ message: string }>(
        API_ENDPOINTS.relationships.respondToRequest,
        {
          request_id: requestId,
          accepted,
        }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get list of linked children (for parents)
   */
  async getLinkedChildren(): Promise<ParentChildResponse[]> {
    try {
      const response = await client.get<ParentChildResponse[]>(
        API_ENDPOINTS.relationships.getLinkedChildren
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
