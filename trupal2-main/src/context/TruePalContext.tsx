import React, { createContext, useContext, useReducer, ReactNode, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Types ────────────────────────────────────────────────────────────────────
export type Role = 'parent' | 'child';

export interface Child {
  id: string;
  name: string;
  email: string;
  status: 'linked' | 'pending';
}

export interface PendingRequest {
  email: string;
  childName?: string;
  status: 'sent' | 'received';
}

export interface SkillLevel {
  level: number;
  title: string;
  unlocked: boolean;
}

export interface Skill {
  id: string;
  title: string;
  level: number;
  difficulty: 'Easy' | 'Med' | 'Hard';
  duration: string;
  coins: number;
  category: string;
}

export interface StartedSkill {
  skillId: string;
  title: string;
  level: number;
  coins: number;
  progress: number;       // 0–100
  completedDays: number[];// array of checked day indices (0-based)
  totalDays: number;
  daysLeft: number;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  duration: string;
  rewardType: 'item' | 'currency';
  cost: number;
  rewardName: string;
  rewardIcon: string;
  status: 'active' | 'pending_approval' | 'completed';
  daysLeft: number;
  inProgress?: boolean;
  completedDays: number[];
}

export interface Reward {
  id: string;
  type: 'item' | 'currency';
  name: string;
  cost: number;
  status: 'available' | 'used';
  icon: string;
}

export interface Story {
  id: string;
  title: string;
  image: string;
  completed: boolean;
}

export interface Analytics {
  avgTime: number;   // minutes
  storiesCompleted: number;
  emotionalInsights: string[];
  commonTopics: Array<{ label: string; color: string }>;
}

export interface Notification {
  id: string;
  message: string;
  type: 'link_request' | 'reward' | 'challenge' | 'skill';
  read: boolean;
  recipient: 'parent' | 'child';
}

export interface TruePalState {
  currentRole: Role;
  user: { name: string; avatar: string; isNewUser?: boolean };
  userProfile: any | null;
  childrenList: Child[];
  pendingRequests: PendingRequest[];
  childCoins: number;
  skillsMap: SkillLevel[];
  skills: Skill[];
  startedSkills: StartedSkill[];
  challenges: Challenge[];
  rewards: Reward[];
  stories: Story[];
  analytics: Analytics;
  notifications: Notification[];
  selectedMood: number | null;
  // Authentication state
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  // API state
  missions: any[];
  traits: any[];
  linkedChildren: Child[];
}

// ─── Initial State ────────────────────────────────────────────────────────────
const initialState: TruePalState = {
  currentRole: 'parent',
  user: { name: 'User', avatar: '👨' },
  userProfile: null,
  childrenList: [
    {
      id: 'child1',
      name: 'Ahmed',
      email: 'ahmed@example.com',
      status: 'linked',
    },
  ],
  pendingRequests: [
    {
      email: 'parent@example.com',
      childName: 'Fatima',
      status: 'received',
    },
  ],
  childCoins: 150,

  skillsMap: [
    { level: 1, title: 'Level 1', unlocked: true },
    { level: 2, title: 'Level 2', unlocked: false },
    { level: 3, title: 'Level 3', unlocked: false },
    { level: 4, title: 'Level 4', unlocked: false },
    { level: 5, title: 'Level 5', unlocked: false },
  ],

  skills: [
    {
      id: 's1',
      title: 'Drawing Basics',
      level: 1,
      difficulty: 'Easy',
      duration: '3 Days',
      coins: 50,
      category: 'Arts',
    },
    {
      id: 's2',
      title: 'Reading Time',
      level: 1,
      difficulty: 'Easy',
      duration: '1 Week',
      coins: 75,
      category: 'Learning',
    },
    {
      id: 's3',
      title: 'Music Lessons',
      level: 2,
      difficulty: 'Med',
      duration: '2 Days',
      coins: 100,
      category: 'Arts',
    },
    {
      id: 's4',
      title: 'Sports Training',
      level: 2,
      difficulty: 'Hard',
      duration: '1 Week',
      coins: 150,
      category: 'Sports',
    },
  ],

  startedSkills: [
    {
      skillId: 's1',
      title: 'Drawing Basics',
      level: 1,
      coins: 50,
      progress: 66,
      completedDays: [0, 1],
      totalDays: 3,
      daysLeft: 1,
    },
    {
      skillId: 's2',
      title: 'Reading Time',
      level: 1,
      coins: 75,
      progress: 28,
      completedDays: [0, 1],
      totalDays: 7,
      daysLeft: 5,
    },
  ],

  challenges: [
    {
      id: 'c1',
      title: 'Complete 5 Stories',
      description: 'Read and complete 5 stories to earn bonus coins',
      duration: '1 Week',
      rewardType: 'item',
      cost: 50,
      rewardName: 'Special Badge',
      rewardIcon: '🏅',
      status: 'active',
      daysLeft: 5,
      inProgress: false,
      completedDays: [0],
    },
    {
      id: 'c2',
      title: 'Morning Workout',
      description: 'Do 10 minutes of morning exercise',
      duration: '3 Days',
      rewardType: 'currency',
      cost: 30,
      rewardName: 'Bonus Coins',
      rewardIcon: '🪙',
      status: 'active',
      daysLeft: 2,
      inProgress: true,
      completedDays: [0, 1],
    },
  ],
  rewards: [
    {
      id: 'r1',
      type: 'item',
      name: 'Ice Cream',
      cost: 50,
      status: 'available',
      icon: '🍦',
    },
    {
      id: 'r2',
      type: 'item',
      name: 'Movie Night',
      cost: 100,
      status: 'available',
      icon: '🎬',
    },
    {
      id: 'r3',
      type: 'item',
      name: 'Extra Playtime',
      cost: 30,
      status: 'available',
      icon: '🎮',
    },
  ],

  stories: [
    {
      id: 'story1',
      title: 'Adventure Island',
      image: 'book-outline',
      completed: false,
    },
    {
      id: 'story2',
      title: 'Mystery Castle',
      image: 'home-outline',
      completed: true,
    },
    {
      id: 'story3',
      title: 'Forest Quest',
      image: 'leaf-outline',
      completed: false,
    },
  ],

  analytics: {
    avgTime: 0,
    storiesCompleted: 0,
    emotionalInsights: [],
    commonTopics: [],
  },

  notifications: [
    {
      id: 'n1',
      message: 'Ahmed completed the "Drawing Basics" skill! 🎨',
      type: 'skill',
      read: false,
    },
    {
      id: 'n2',
      message: 'Ahmed completed the "Morning Workout" challenge! 🏆',
      type: 'challenge',
      read: false,
    },
    {
      id: 'n3',
      message: 'Ahmed redeemed the prize: "Ice Cream" 🍦',
      type: 'reward',
      read: false,
    },
  ],
  selectedMood: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  missions: [],
  traits: [],
  linkedChildren: [
    {
      id: 'child1',
      name: 'Ahmed',
      email: 'ahmed@example.com',
      status: 'linked',
    },
  ],
};

// ─── Actions ──────────────────────────────────────────────────────────────────
// ─── Actions ──────────────────────────────────────────────────────────────────
type Action =
  | { type: 'SET_ROLE'; payload: Role }
  | { type: 'SET_USER'; payload: { name: string; avatar: string; isNewUser?: boolean } }
  | { type: 'SET_USER_PROFILE'; payload: any }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_AUTHENTICATED'; payload: boolean }
  | { type: 'SET_MISSIONS'; payload: any[] }
  | { type: 'SET_TRAITS'; payload: any[] }
  | { type: 'SET_LINKED_CHILDREN'; payload: Child[] }
  | { type: 'ADD_NOTIFICATION'; payload: Notification }
  | { type: 'SEND_LINK_REQUEST'; payload: { email: string; childName?: string } }
  | { type: 'ACCEPT_LINK_REQUEST'; payload: string }
  | { type: 'ADD_CHALLENGE'; payload: Omit<Challenge, 'id' | 'status' | 'daysLeft' | 'inProgress' | 'completedDays'> }
  | { type: 'UPDATE_CHALLENGE_STATUS'; payload: { id: string; status: 'active' | 'pending_approval' | 'completed' } }
  | { type: 'START_CHALLENGE'; payload: string }
  | { type: 'TOGGLE_CHALLENGE_DAY'; payload: { id: string; dayIndex: number } }
  | { type: 'ADD_REWARD'; payload: Omit<Reward, 'id' | 'status'> }
  | { type: 'REDEEM_REWARD'; payload: string }
  | { type: 'START_SKILL'; payload: string }
  | { type: 'COMPLETE_DAY_ON_STREAK'; payload: { skillId: string; dayIndex: number } }
  | { type: 'SET_MOOD'; payload: number }
  | { type: 'READ_STORY'; payload: string };

// ─── Reducer ──────────────────────────────────────────────────────────────────
function reducer(state: TruePalState, action: Action): TruePalState {
  switch (action.type) {
    case 'SET_ROLE':
      return { ...state, currentRole: action.payload };

    case 'SET_USER':
      return { ...state, user: action.payload };

    case 'SET_USER_PROFILE':
      return { ...state, userProfile: action.payload };

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_ERROR':
      return { ...state, error: action.payload };

    case 'SET_AUTHENTICATED':
      return { ...state, isAuthenticated: action.payload };

    case 'SET_MISSIONS':
      return { ...state, missions: action.payload };

    case 'SET_TRAITS':
      return { ...state, traits: action.payload };

    case 'SET_LINKED_CHILDREN':
      return { ...state, linkedChildren: action.payload };

    case 'ADD_NOTIFICATION': {
      const newNotif = action.payload;
      return {
        ...state,
        notifications: [...state.notifications, newNotif],
      };
    }

    case 'SEND_LINK_REQUEST': {
      const alreadySent = state.pendingRequests.some(r => r.email === action.payload.email);
      if (alreadySent) return state;
      return {
        ...state,
        pendingRequests: [...state.pendingRequests, { email: action.payload.email, childName: action.payload.childName, status: 'sent' }],
      };
    }

    case 'ACCEPT_LINK_REQUEST': {
      const req = state.pendingRequests.find(r => r.email === action.payload);
      if (!req) return state;
      const newChild: Child = {
        id: Date.now().toString(),
        name: req.childName || action.payload.split('@')[0],
        email: action.payload,
        status: 'linked',
      };
      return {
        ...state,
        childrenList: [...state.childrenList, newChild],
        pendingRequests: state.pendingRequests.filter(r => r.email !== action.payload),
      };
    }

    case 'ADD_CHALLENGE': {
      const newChallenge: Challenge = {
        ...action.payload,
        id: `c${Date.now()}`,
        status: 'active',
        daysLeft: action.payload.duration === '3 Days' ? 3 : action.payload.duration === '1 Week' ? 7 : 14,
        inProgress: false,
        completedDays: [],
      };
      return { ...state, challenges: [...state.challenges, newChallenge] };
    }

    case 'START_CHALLENGE': {
      return {
        ...state,
        challenges: state.challenges.map(c =>
          c.id === action.payload ? { ...c, inProgress: true } : c
        ),
      };
    }

    case 'TOGGLE_CHALLENGE_DAY': {
      const { id, dayIndex } = action.payload;
      return {
        ...state,
        challenges: state.challenges.map(c => {
          if (c.id !== id) return c;
          const totalDays = c.duration === '3 Days' ? 3 : c.duration === '1 Week' ? 7 : 14;
          const alreadyDone = c.completedDays.includes(dayIndex);
          const newDays = alreadyDone
            ? c.completedDays.filter(d => d !== dayIndex)
            : [...c.completedDays, dayIndex];
          return { ...c, completedDays: newDays, daysLeft: totalDays - newDays.length };
        }),
      };
    }

    case 'UPDATE_CHALLENGE_STATUS': {
      const { id, status } = action.payload;
      const challenge = state.challenges.find(c => c.id === id);
      if (!challenge) return state;

      const newlyCompleted = status === 'completed' && challenge.status !== 'completed';
      const coinAward = newlyCompleted ? challenge.cost : 0;

      const newState = {
        ...state,
        challenges: state.challenges.map(c =>
          c.id === id ? { ...c, status } : c
        ),
        childCoins: state.childCoins + coinAward,
      };

      if (newlyCompleted && challenge) {
        newState.notifications = [
          ...newState.notifications,
            {
              id: Date.now().toString(),
              message: `${(state.linkedChildren[0] && state.linkedChildren[0].name) || (state.childrenList[0] && state.childrenList[0].name) || state.user.name} completed the "${challenge.title}" challenge! 🏆`,
              type: 'challenge',
              read: false,
              recipient: 'parent',
            },
            {
              id: (Date.now()+1).toString(),
              message: `${(state.linkedChildren[0] && state.linkedChildren[0].name) || (state.childrenList[0] && state.childrenList[0].name) || state.user.name} completed the "${challenge.title}" challenge! 🏆`,
              type: 'challenge',
              read: false,
              recipient: 'child',
            },
        ];
      }

      return newState;
    }

    case 'ADD_REWARD': {
      const newReward: Reward = {
        ...action.payload,
        id: `r${Date.now()}`,
        status: 'available',
      };
      return { ...state, rewards: [...state.rewards, newReward] };
    }

      case 'REDEEM_REWARD': {
        const reward = state.rewards.find(r => r.id === action.payload);
        if (!reward || reward.status === 'used' || state.childCoins < reward.cost) return state;
        const newState = {
          ...state,
          rewards: state.rewards.map(r =>
            r.id === action.payload ? { ...r, status: 'used' } : r
          ),
          childCoins: state.childCoins - reward.cost,
        };

        newState.notifications = [
          ...newState.notifications,
          {
            id: Date.now().toString(),
            message: `${state.user.name} redeemed the prize: "${reward.name}" ${reward.icon}`,
            type: 'reward',
            read: false,
          },
        ];

        return newState;
      }

    case 'START_SKILL': {
      const skill = state.skills.find(s => s.id === action.payload);
      if (!skill) return state;
      const alreadyStarted = state.startedSkills.some(ss => ss.skillId === action.payload);
      if (alreadyStarted) return state;
      const totalDays = skill.duration.includes('Week') ? 7 : skill.duration.includes('2 Days') ? 2 : 3;
      const newStarted: StartedSkill = {
        skillId: skill.id,
        title: skill.title,
        level: skill.level,
        coins: skill.coins,
        progress: 0,
        completedDays: [],
        totalDays,
        daysLeft: totalDays,
      };
      return { ...state, startedSkills: [...state.startedSkills, newStarted] };
    }

    case 'COMPLETE_DAY_ON_STREAK': {
      const { skillId, dayIndex } = action.payload;
      let newCoins = state.childCoins;
      
      const prevSkill = state.startedSkills.find(ss => ss.skillId === skillId);
      const wasCompleted = prevSkill ? prevSkill.progress >= 100 : false;

      const newStartedSkills = state.startedSkills.map(ss => {
        if (ss.skillId !== skillId) return ss;
        const alreadyDone = ss.completedDays.includes(dayIndex);
        const newDays = alreadyDone
          ? ss.completedDays.filter(d => d !== dayIndex)
          : [...ss.completedDays, dayIndex];
        const progress = Math.round((newDays.length / ss.totalDays) * 100);

        const isCompleted = progress >= 100;
        if (!wasCompleted && isCompleted) {
          newCoins += ss.coins;
        } else if (wasCompleted && !isCompleted) {
          newCoins -= ss.coins;
        }

        return { ...ss, completedDays: newDays, progress, daysLeft: ss.totalDays - newDays.length };
      });

      const newState = {
        ...state,
        startedSkills: newStartedSkills,
        childCoins: newCoins,
      };

      const updatedSkill = newStartedSkills.find(ss => ss.skillId === skillId);
      const isNowCompleted = updatedSkill ? updatedSkill.progress >= 100 : false;

      if (!wasCompleted && isNowCompleted && updatedSkill) {
        newState.notifications = [
          ...newState.notifications,
            {
              id: Date.now().toString(),
              message: `${(state.linkedChildren[0] && state.linkedChildren[0].name) || (state.childrenList[0] && state.childrenList[0].name) || state.user.name} completed the "${updatedSkill.title}" skill! 🎨`,
              type: 'skill',
              read: false,
              recipient: 'parent',
            },
            {
              id: (Date.now()+1).toString(),
              message: `${(state.linkedChildren[0] && state.linkedChildren[0].name) || (state.childrenList[0] && state.childrenList[0].name) || state.user.name} completed the "${updatedSkill.title}" skill! 🎨`,
              type: 'skill',
              read: false,
              recipient: 'child',
            },
        ];
      }

      return newState;
    }

    case 'SET_MOOD':
      return { ...state, selectedMood: action.payload };

    case 'READ_STORY': {
      return {
        ...state,
        stories: state.stories.map(s =>
          s.id === action.payload ? { ...s, completed: true } : s
        ),
        analytics: {
          ...state.analytics,
          storiesCompleted: state.analytics.storiesCompleted + 1,
        },
      };
    }

    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────
interface TruePalContextValue extends TruePalState {
  // Authentication methods
  signup: (data: any) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  // UI dispatch methods
  setRole: (role: Role) => void;
  setUser: (user: { name: string; avatar: string }) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  // Relationship methods
  sendLinkRequest: (email: string, childName?: string) => Promise<void>;
  acceptLinkRequest: (email: string) => Promise<void>;
  getPendingRequests: () => Promise<void>;
  getLinkedChildren: () => Promise<void>;
  // Challenge/Skill methods
  addChallenge: (data: Omit<Challenge, 'id' | 'status' | 'daysLeft' | 'inProgress' | 'completedDays'>) => void;
  updateChallengeStatus: (id: string, status: 'active' | 'pending_approval' | 'completed') => void;
  startChallenge: (id: string) => void;
  toggleChallengeDay: (id: string, dayIndex: number) => void;
  // Reward methods
  addCustomReward: (type: 'item' | 'currency', name: string, cost: number, icon?: string) => void;
  redeemReward: (id: string) => Promise<void>;
  getRewards: (childId?: number) => Promise<void>;
  // Mission/Trait methods
  proposeMission: (data: any) => Promise<void>;
  respondToMission: (missionId: number, accepted: boolean, objection?: string) => Promise<void>;
  getActiveMissions: (childId?: number) => Promise<void>;
  getTraits: (childId?: number) => Promise<void>;
  submitTraitFeedback: (feedback: any) => Promise<void>;
  // Chat methods
  sendChatMessage: (message: string) => Promise<any>;
  getChatHistory: (params?: any) => Promise<any>;
  // Analytics methods
  getDailyAnalytics: (childId: number) => Promise<void>;
  // Story methods
  getStoryHistory: (childId?: number) => Promise<void>;
  // Story UI methods
  readStory: (storyId: string) => void;
  startSkill: (skillId: string) => void;
  completeDayOnStreak: (skillId: string, dayIndex: number) => void;
  setMood: (mood: number) => void;
}

const TruePalContext = createContext<TruePalContextValue | null>(null);

export function TruePalProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // ═══ AUTHENTICATION METHODS ═══
  // NOTE: Backend connection removed - using local storage only
  const signup = useCallback(async (data: any) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });
      
      // Mock signup response (no backend call)
      const response = {
        id: Date.now(),
        name: data.name || 'New User',
        email: data.email || '',
        role: data.role || 'parent',
      };
      
      await AsyncStorage.setItem('user_role', data.role);
      await AsyncStorage.setItem('user_data', JSON.stringify(response));
      dispatch({
        type: 'SET_USER_PROFILE',
        payload: response,
      });
      dispatch({
        type: 'SET_ROLE',
        payload: data.role === 'parent' ? 'parent' : 'child',
      });
      dispatch({ type: 'SET_AUTHENTICATED', payload: true });
    } catch (error: any) {
      const message = 'Signup failed';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });
      
      // Mock login (no backend call)
      const profile = {
        id: 1,
        name: username,
        email: username,
        role: 'parent',
      };
      
      await AsyncStorage.setItem('user_data', JSON.stringify(profile));
      await AsyncStorage.setItem('user_role', profile.role);
      
      dispatch({ type: 'SET_USER_PROFILE', payload: profile });
      dispatch({ type: 'SET_ROLE', payload: profile.role as Role });
      dispatch({
        type: 'SET_USER',
        payload: {
          name: profile.name,
          avatar: profile.role === 'parent' ? '👨' : '👦',
          isNewUser: false,
        },
      });
      dispatch({ type: 'SET_AUTHENTICATED', payload: true });
    } catch (error: any) {
      const message = 'Login failed';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      // No backend call needed
      dispatch({ type: 'SET_AUTHENTICATED', payload: false });
      dispatch({ type: 'SET_USER_PROFILE', payload: null });
      dispatch({
        type: 'SET_USER',
        payload: { name: 'User', avatar: '👨' },
      });
    } catch (error: any) {
      console.error('Logout error:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      // Check if user data exists in local storage
      const userData = await AsyncStorage.getItem('user_data');
      const savedRole = await AsyncStorage.getItem('user_role');
      
      if (userData) {
        const profile = JSON.parse(userData);
        const activeRole = (savedRole || profile.role || 'parent') as Role;
        dispatch({ type: 'SET_USER_PROFILE', payload: profile });
        dispatch({ type: 'SET_ROLE', payload: activeRole });
        dispatch({
          type: 'SET_USER',
          payload: {
            name: profile.name,
            avatar: activeRole === 'parent' ? '👨' : '👦',
          },
        });
        dispatch({ type: 'SET_AUTHENTICATED', payload: true });
      } else {
        dispatch({ type: 'SET_AUTHENTICATED', payload: false });
      }
    } catch (error) {
      dispatch({ type: 'SET_AUTHENTICATED', payload: false });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  // ═══ RELATIONSHIP METHODS ═══
  // NOTE: Backend connection removed - using local state only
  const sendLinkRequest = useCallback(async (email: string, childName?: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      // No backend call
      dispatch({
        type: 'SEND_LINK_REQUEST',
        payload: { email, childName },
      });
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: {
          id: Date.now().toString(),
          message: `Link request sent to ${email}`,
          type: 'link_request',
          read: false,
          recipient: 'parent',
        },
      });
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: {
          id: (Date.now()+1).toString(),
          message: `Link request sent to ${email}`,
          type: 'link_request',
          read: false,
          recipient: 'child',
        },
      });
    } catch (error: any) {
      const message = 'Failed to send link request';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const getPendingRequests = useCallback(async () => {
    try {
      // No backend call - just use local state
      return state.pendingRequests;
    } catch (error) {
      console.error('Error fetching pending requests:', error);
    }
  }, [state.pendingRequests]);

  const acceptLinkRequest = useCallback(async (email: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({
        type: 'ACCEPT_LINK_REQUEST',
        payload: email,
      });
    } catch (error) {
      console.error('Error accepting link request:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const getLinkedChildren = useCallback(async () => {
    try {
      // No backend call - just use local state
      return state.linkedChildren;
    } catch (error) {
      console.error('Error fetching linked children:', error);
    }
  }, [state.linkedChildren]);

  // ═══ MISSION/PLANNING METHODS ═══
  // NOTE: Backend connection removed - using local state only
  const proposeMission = useCallback(async (data: any) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      // Mock mission (no backend call)
      const mission = {
        id: Date.now(),
        ...data,
      };
      const currentMissions = [...state.missions, mission];
      dispatch({ type: 'SET_MISSIONS', payload: currentMissions });
    } catch (error: any) {
      const message = 'Failed to propose mission';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [state.missions]);

  const respondToMission = useCallback(async (missionId: number, accepted: boolean, objection?: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      // No backend call
      const updatedMissions = state.missions.map(m =>
        m.id === missionId
          ? { ...m, status: accepted ? 'accepted' : 'rejected', objection_reason: objection }
          : m
      );
      dispatch({ type: 'SET_MISSIONS', payload: updatedMissions });
    } catch (error: any) {
      const message = 'Failed to respond to mission';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [state.missions]);

  const getActiveMissions = useCallback(async (childId?: number) => {
    try {
      // No backend call - return local state
      return state.missions;
    } catch (error) {
      console.error('Error fetching missions:', error);
    }
  }, [state.missions]);

  const getTraits = useCallback(async (childId?: number) => {
    try {
      // No backend call - return local state
      return state.traits;
    } catch (error) {
      console.error('Error fetching traits:', error);
    }
  }, [state.traits]);

  const submitTraitFeedback = useCallback(async (feedback: any) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      // No backend call
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: {
          id: Date.now().toString(),
          message: 'Trait feedback submitted successfully',
          type: 'link_request',
          read: false,
        },
      });
    } catch (error: any) {
      const message = 'Failed to submit feedback';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  // ═══ CHAT METHODS ═══
  // NOTE: Backend connection removed
  const sendChatMessage = useCallback(async (message: string) => {
    try {
      // No backend call
      return { message, timestamp: Date.now() };
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }, []);

  const getChatHistory = useCallback(async (params?: any) => {
    try {
      // No backend call - return empty array
      return [];
    } catch (error) {
      console.error('Error fetching chat history:', error);
      throw error;
    }
  }, []);

  // ═══ REWARD METHODS ═══
  // NOTE: Backend connection removed
  const getRewards = useCallback(async (childId?: number) => {
    try {
      // No backend call - return local rewards
      return state.rewards;
    } catch (error) {
      console.error('Error fetching rewards:', error);
    }
  }, [state.rewards]);

  const redeemReward = useCallback(async (rewardId: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      // No backend call
      dispatch({ type: 'REDEEM_REWARD', payload: rewardId });
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: {
          id: Date.now().toString(),
          message: 'Congratulations on earning your reward!\nNow it\'s time to celebrate with this special moment',
          type: 'reward',
          read: false,
          recipient: 'parent',
        },
      });
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: {
          id: (Date.now()+1).toString(),
          message: 'Congratulations on earning your reward!\nNow it\'s time to celebrate with this special moment',
          type: 'reward',
          read: false,
          recipient: 'child',
        },
      });
    } catch (error: any) {
      const message = 'Failed to redeem reward';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  // ═══ ANALYTICS METHODS ═══
  // NOTE: Backend connection removed
  const getDailyAnalytics = useCallback(async (childId: number) => {
    try {
      // No backend call - return local analytics
      return state.analytics;
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  }, [state.analytics]);

  // ═══ STORIES METHODS ═══
  // NOTE: Backend connection removed
  const getStoryHistory = useCallback(async (childId?: number) => {
    try {
      // No backend call - return local stories
      return state.stories;
    } catch (error) {
      console.error('Error fetching stories:', error);
    }
  }, [state.stories]);

  // ═══ UI HELPER METHODS ═══
  const setRole = useCallback((role: Role) => {
    AsyncStorage.setItem('user_role', role);
    dispatch({ type: 'SET_ROLE', payload: role });
  }, []);

  const setUser = useCallback((user: { name: string; avatar: string }) => {
    dispatch({ type: 'SET_USER', payload: user });
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  }, []);

  const setError = useCallback((error: string | null) => {
    dispatch({ type: 'SET_ERROR', payload: error });
  }, []);

  const addChallenge = useCallback((data) => {
    dispatch({ type: 'ADD_CHALLENGE', payload: data });
  }, []);

  const updateChallengeStatus = useCallback((id, status) => {
    dispatch({ type: 'UPDATE_CHALLENGE_STATUS', payload: { id, status } });
  }, []);

  const startChallenge = useCallback((id) => {
    dispatch({ type: 'START_CHALLENGE', payload: id });
  }, []);

  const toggleChallengeDay = useCallback((id, dayIndex) => {
    dispatch({ type: 'TOGGLE_CHALLENGE_DAY', payload: { id, dayIndex } });
  }, []);

  const addCustomReward = useCallback((type, name, cost, icon = '🎁') => {
    dispatch({ type: 'ADD_REWARD', payload: { type, name, cost, icon } });
  }, []);

  const startSkill = useCallback((skillId) => {
    dispatch({ type: 'START_SKILL', payload: skillId });
  }, []);

  const completeDayOnStreak = useCallback((skillId, dayIndex) => {
    dispatch({ type: 'COMPLETE_DAY_ON_STREAK', payload: { skillId, dayIndex } });
  }, []);

  const setMood = useCallback((mood) => {
    dispatch({ type: 'SET_MOOD', payload: mood });
  }, []);

  const readStory = useCallback((storyId) => {
    dispatch({ type: 'READ_STORY', payload: storyId });
  }, []);

  // Check authentication on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const value: TruePalContextValue = {
    ...state,
    signup,
    login,
    logout,
    checkAuth,
    setRole,
    setUser,
    setLoading,
    setError,
    sendLinkRequest,
    acceptLinkRequest,
    getPendingRequests,
    getLinkedChildren,
    addChallenge,
    updateChallengeStatus,
    startChallenge,
    toggleChallengeDay,
    addCustomReward,
    redeemReward,
    getRewards,
    proposeMission,
    respondToMission,
    getActiveMissions,
    getTraits,
    submitTraitFeedback,
    sendChatMessage,
    getChatHistory,
    getDailyAnalytics,
    getStoryHistory,
    readStory,
    startSkill,
    completeDayOnStreak,
    setMood,
  };

  return (
    <TruePalContext.Provider value={value}>
      {children}
    </TruePalContext.Provider>
  );
}

export function useTruePal(): TruePalContextValue {
  const ctx = useContext(TruePalContext);
  if (!ctx) throw new Error('useTruePal must be used inside TruePalProvider');
  return ctx;
}
