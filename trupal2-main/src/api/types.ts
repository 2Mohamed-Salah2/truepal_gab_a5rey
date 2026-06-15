/**
 * API Types and Interfaces
 * All request/response models for the TruePal backend
 */

// ===== AUTH TYPES =====
export interface SignupRequest {
  username: string;
  name: string;
  email: string;
  password: string;
  role: 'parent' | 'child';
  date_of_birth: string; // YYYY-MM-DD format
  countery?: string;
  city?: string;
  gender?: string;
}

export interface LoginRequest {
  username: string; // Can be email or username
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserProfile {
  id: number;
  username: string;
  name: string;
  email: string;
  role: 'parent' | 'child';
  date_of_birth: string;
  is_active: boolean;
  created_at: string;
  current_thread_id?: string;
  thread_date?: string;
  countery?: string;
  city?: string;
  gender?: string;
  message_count_today: number;
  last_emotion_analysis_date?: string;
}

// ===== CHAT TYPES =====
export interface ChatMessageRequest {
  message: string;
  is_voice?: boolean;
  image_url?: string;
}

export interface ChatMessageResponse {
  response_text: string;
  client_action_type?: string;
  client_action_data?: any;
}

export interface ConversationMessage {
  sender: 'user' | 'ai';
  content: string;
  created_at: number; // timestamp
}

export interface ConversationHistoryRequest {
  mode?: string; // 'child_mode' | 'parent_mode'
  limit?: number;
}

export interface ConversationHistoryResponse {
  thread_id: string;
  thread_date: string;
  conversation_mode: string;
  messages: ConversationMessage[];
  total_count: number;
}

// ===== RELATIONSHIPS TYPES =====
export interface ParentChildRequestCreate {
  child_email: string;
}

export interface ParentChildRequest {
  id: number;
  parent_id: number;
  child_id: number;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  child?: UserProfile;
  parent?: UserProfile;
}

export interface ParentChildResponse {
  id: number;
  parent_id: number;
  child_id: number;
  created_at: string;
  child?: UserProfile;
}

// ===== REWARDS TYPES =====
export interface CreateRewardRequest {
  name: string;
  description?: string;
  points_cost: number;
  child_id: number;
}

export interface Reward {
  id: number;
  parent_id: number;
  child_id: number;
  name: string;
  description?: string;
  points_cost: number;
  is_active: boolean;
  created_at: string;
}

export interface RedemptionRequest {
  id: number;
  reward_id: number;
  child_id: number;
  parent_id: number;
  status: 'pending' | 'approved' | 'rejected';
  requested_at: string;
  responded_at?: string;
  reward?: Reward;
}

// ===== PLANNING/MISSIONS TYPES =====
export interface MissionPlan {
  id: number;
  child_id: number;
  parent_id?: number;
  title: string;
  description: string;
  target_trait?: string;
  status: 'proposed' | 'accepted' | 'rejected' | 'in_progress' | 'completed';
  difficulty?: string;
  reward_points?: number;
  created_at: string;
  deadline?: string;
  objection_reason?: string;
}

export interface TraitScore {
  id: number;
  child_id: number;
  trait_name: string;
  score: number;
  last_updated: string;
}

export interface TraitFeedback {
  child_id: number;
  trait_name: string;
  behavior_description: string;
  is_positive: boolean;
}

// ===== ANALYTICS TYPES =====
export interface EmotionLog {
  id: number;
  user_id: number;
  emotion_type: string;
  confidence: number;
  intensity: number;
  risk_level: 'low' | 'medium' | 'high';
  is_detected_from_chat: boolean;
  created_at: string;
}

export interface DailyEmotionResponse {
  emotion_count: number;
  dominant_emotion?: string;
  average_intensity: number;
  high_risk_count: number;
  emotions: Array<{
    emotion: string;
    count: number;
    intensity: number;
  }>;
}

export interface EmotionPatternResponse {
  emotion: string;
  trend: string; // 'improving', 'declining', 'stable'
  average_intensity: number;
  occurrences: number;
  risk_levels: Record<string, number>;
}

export interface Alert {
  id: number;
  child_id: number;
  type: string;
  severity: 'low' | 'high';
  message: string;
  is_read: boolean;
  created_at: string;
}

// ===== STORIES TYPES =====
export interface Story {
  id: number;
  child_id: number;
  title: string;
  content?: string;
  status: 'in_progress' | 'completed';
  created_at: string;
  completed_at?: string;
}

// ===== WALLET TYPES =====
export interface Wallet {
  child_id: number;
  total_points: number;
  level: number;
  streak_days: number;
  last_activity_date?: string;
}

// ===== ERROR TYPES =====
export interface APIErrorResponse {
  detail: string;
  status_code?: number;
}
