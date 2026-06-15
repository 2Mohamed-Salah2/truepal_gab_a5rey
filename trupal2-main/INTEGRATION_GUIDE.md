# Frontend-Backend Integration Guide

## Overview
This document outlines the complete integration between the React Native/Expo frontend (TruePal) and the FastAPI Python backend.

## Setup Instructions

### 1. Configure Backend URL

Update `src/api/config.ts` with your backend server address:

```typescript
// For local development (backend running on your machine)
export const API_BASE_URL = 'http://localhost:8000';

// For production
export const API_BASE_URL = 'https://your-backend-domain.com';
```

Or set environment variable:
```bash
export EXPO_PUBLIC_API_URL=http://localhost:8000
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Start the Application

```bash
npm start
# or
expo start
```

---

## Architecture

### API Service Layer (`src/api/`)

- **config.ts**: Centralized API endpoint configuration
- **httpClient.ts**: Axios instance with request/response interceptors
- **types.ts**: TypeScript interfaces for all API models
- **services/**: Individual service modules for each API domain

### Service Modules

1. **authService** - Authentication (signup, login, logout, profile)
2. **chatService** - Chat messaging and history
3. **relationshipsService** - Parent-child linking
4. **rewardsService** - Reward management and redemption
5. **planningService** - Mission proposals and trait tracking
6. **analyticsService** - Emotion tracking and dashboard data
7. **storiesService** - Story history and retrieval

### State Management (Context API)

- **TruePalContext.tsx**: Central context with all API integration
  - Authentication state and methods
  - API methods for all services
  - Local state for UI (challenges, skills, rewards, etc.)

---

## Features Implemented

### Authentication ✅
- [x] Sign up (parent/child)
- [x] Login with JWT token
- [x] Token persistence with AsyncStorage
- [x] Auto-authentication check on app launch
- [x] Logout functionality

### Chat Integration ✅
- [x] Send messages to AI
- [x] Receive AI responses
- [x] Chat history retrieval
- [ ] Real-time updates (optional - requires WebSocket)

### Relationships ✅
- [x] Send parent-child connection requests
- [x] View pending requests
- [x] Accept/reject requests
- [x] Get linked children list

### Missions & Traits ✅
- [x] Propose missions
- [x] Respond to missions (accept/reject with objections)
- [x] View active missions
- [x] Get trait scores
- [x] Submit trait feedback

### Rewards ✅
- [x] Create rewards (parent)
- [x] List available rewards (child)
- [x] Redeem rewards
- [x] View pending redemptions
- [x] Approve/reject redemptions

### Analytics ✅
- [x] Get daily emotion summary
- [x] Get emotion patterns over time
- [x] Get alerts
- [x] Daily/weekly dashboard

### Stories ✅
- [x] Get story history
- [x] Get active stories

---

## Key Files Modified

### Frontend Screens

#### Authentication Screens
- `src/screens/auth/LoginScreen.tsx` - Updated with real authentication
- `src/screens/auth/SignupScreen.tsx` - [TODO] Update with real signup

#### Child Screens
- `src/screens/child/ChildHomeScreen.tsx` - Shows child dashboard
- `src/screens/child/ChildChatScreen.tsx` - [TODO] Integrate real chat
- `src/screens/child/ChildChallengesScreen.tsx` - [TODO] Load from backend
- `src/screens/child/ChildGrowScreen.tsx` - [TODO] Integrate missions
- `src/screens/child/ChildCelebrateScreen.tsx` - [TODO] Integrate rewards
- `src/screens/child/ChildProfileScreen.tsx` - [TODO] Load user profile

#### Parent Screens
- `src/screens/parent/ParentHomeScreen.tsx` - [TODO] Show linked children
- `src/screens/parent/ParentChallengesScreen.tsx` - [TODO] View child challenges
- `src/screens/parent/ParentChatScreen.tsx` - [TODO] View child conversations
- `src/screens/parent/ChildAnalyticsScreen.tsx` - [TODO] Show emotion analytics
- `src/screens/parent/ParentRewardsScreen.tsx` - [TODO] Manage rewards
- `src/screens/parent/ParentSkillsScreen.tsx` - [TODO] Manage skills/goals
- `src/screens/parent/ParentProfileScreen.tsx` - [TODO] Show parent profile

### Core Infrastructure
- `src/context/TruePalContext.tsx` - Updated with API integration
- `src/api/config.ts` - API endpoint configuration
- `src/api/httpClient.ts` - Axios HTTP client with interceptors
- `src/api/types.ts` - TypeScript interfaces for all API models
- `src/api/services/*.ts` - Service modules for each API domain
- `package.json` - Added axios and expo-async-storage

---

## API Integration Patterns

### Using Services in Components

```typescript
import { chatService } from '../../api/services';

// Send message
const response = await chatService.sendMessage({
  message: 'Hello AI!',
  is_voice: false,
});

// Handle response
console.log(response.response_text);
```

### Using Context Methods

```typescript
import { useTruePal } from '../../context/TruePalContext';

function MyComponent() {
  const { 
    sendChatMessage, 
    login, 
    getActiveMissions,
    isLoading,
    error,
  } = useTruePal();

  // Call API methods
  const handleLogin = async () => {
    try {
      await login('user@example.com', 'password');
      // Redirect happens automatically
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  return <View>...</View>;
}
```

### Error Handling

```typescript
try {
  const missions = await getActiveMissions();
} catch (error: any) {
  // Error response from backend
  const errorMessage = error.response?.data?.detail || error.message;
  console.error('Failed to fetch missions:', errorMessage);
}
```

---

## Remaining Implementation Tasks

### Priority 1 - Core Features
1. Update SignupScreen with real registration
2. Connect ChildChatScreen to real AI chat
3. Load challenges and skills from missions API
4. Implement parent-child linking flow

### Priority 2 - Data Sync
5. Load rewards from backend
6. Display analytics on parent dashboard
7. Real-time mission and challenge updates
8. Sync trait scores with backend

### Priority 3 - Polish
9. Add loading indicators to all screens
10. Implement error boundaries
11. Add retry logic for failed requests
12. Comprehensive form validation
13. Success/error toast notifications

---

## Environment Variables

Create `.env` file in project root:

```bash
EXPO_PUBLIC_API_URL=http://localhost:8000
```

Or for production:

```bash
EXPO_PUBLIC_API_URL=https://your-backend.com
```

---

## Testing the Integration

### 1. Start Backend
```bash
cd app  # backend directory
python -m uvicorn main:app --reload --port 8000
```

### 2. Update API_BASE_URL
In `src/api/config.ts`, set to `http://localhost:8000` (or your backend IP)

### 3. Start Frontend
```bash
npm start
```

### 4. Test Authentication
- Create a test account by signing up
- Login with created credentials
- Verify token is saved in AsyncStorage

### 5. Test API Calls
- Navigate through different screens
- Check network requests in React Native debugger
- Verify API responses match expected data

---

## Troubleshooting

### Connection Refused
- Verify backend is running on correct port
- Check `API_BASE_URL` in config.ts
- For Android emulator, use `10.0.2.2` instead of `localhost`
- For iOS simulator, use `localhost` or specific IP

### 401 Unauthorized
- Token may have expired
- Check AsyncStorage has valid token
- Login again to get new token

### CORS Errors
- Backend should have CORS middleware enabled
- Check backend `main.py` has CORS configuration

### Type Errors
- Ensure TypeScript definitions in `api/types.ts` match backend models
- Run `npm run tsc` to check type compilation

---

## API Endpoint Reference

See `API_DOCUMENTATION.md` in backend for complete endpoint reference.

### Key Endpoints

- `POST /auth/users/` - Sign up
- `POST /auth/token` - Login
- `GET /auth/me` - Get current user
- `POST /chat/send` - Send message
- `POST /chat/history` - Get history
- `POST /planning/propose-mission` - Propose mission
- `GET /rewards` - List rewards
- `GET /analytics/emotions/daily` - Get emotion summary

---

## Best Practices

1. **Always use services** - Import from `api/services/` rather than making fetch calls directly
2. **Handle loading states** - Show loading indicators during API calls
3. **Validate inputs** - Check form data before sending to API
4. **Display errors** - Show user-friendly error messages
5. **Cache strategically** - Use context to avoid redundant API calls
6. **Retry failed requests** - httpClient has built-in retry logic
7. **Handle token expiration** - Logout and redirect to login on 401

---

## Security Notes

- JWT tokens are stored in AsyncStorage (reasonably secure for mobile)
- Tokens are automatically added to all requests via httpClient interceptor
- Tokens are cleared on logout
- Sensitive data should not be logged in production
- Always validate on both frontend and backend

---

## Performance Tips

1. Implement pagination for long lists (missions, rewards, etc.)
2. Cache API responses when appropriate
3. Use React.memo() for expensive components
4. Implement lazy loading for large datasets
5. Use debouncing for search/filter operations

---

Last Updated: May 28, 2026
