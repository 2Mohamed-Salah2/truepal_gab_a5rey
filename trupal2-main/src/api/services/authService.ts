/**
 * Authentication Service
 * Handles all authentication-related API calls
 */

import client from '../httpClient';
import { API_ENDPOINTS } from '../config';
import {
  SignupRequest,
  LoginRequest,
  TokenResponse,
  UserProfile,
} from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const authService = {
  /**
   * Sign up a new user (parent or child)
   */
  async signup(data: SignupRequest): Promise<UserProfile> {
    try {
      const response = await client.post<UserProfile>(
        API_ENDPOINTS.auth.signup,
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Login user and get JWT token
   */
  async login(credentials: LoginRequest): Promise<TokenResponse> {
    try {
      // Backend expects OAuth2PasswordRequestForm
      const formData = new URLSearchParams();
      formData.append('username', credentials.username);
      formData.append('password', credentials.password);

      const response = await client.post<TokenResponse>(
        API_ENDPOINTS.auth.login,
        formData,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      // Save token to AsyncStorage
      await AsyncStorage.setItem('auth_token', response.data.access_token);

      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get current user profile
   */
  async getProfile(): Promise<UserProfile> {
    try {
      const response = await client.get<UserProfile>(API_ENDPOINTS.auth.profile);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Logout user (clear token from storage)
   */
  async logout(): Promise<void> {
    try {
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('user_data');
      await AsyncStorage.removeItem('user_role');
    } catch (error) {
      console.error('Error during logout:', error);
      throw error;
    }
  },

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (!token) return false;

      // Verify token is still valid by fetching profile
      await this.getProfile();
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Get stored auth token
   */
  async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('auth_token');
    } catch (error) {
      console.error('Error retrieving auth token:', error);
      return null;
    }
  },
};
