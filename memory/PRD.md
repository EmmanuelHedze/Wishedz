# Nordic Stream - Product Requirements Document

## Overview
Nordic Stream is a Scandinavian radio/TV streaming application that allows users to listen to live radio stations from around the world with real-time translation support.

## Original Problem Statement
Develop an app that streams Scandinavian news and radio/TV stations in English, Icelandic, Greenlandic, Faroese, Swedish, Danish, and Norwegian languages. The app should allow users to select any global FM or TV station for live streaming, with an intuitive UI that includes language options and real-time news translations.

## User Personas
1. **Nordic Expats** - People living abroad who want to stay connected with Scandinavian media
2. **Language Learners** - Users learning Nordic languages through radio content
3. **Radio Enthusiasts** - Global radio listeners interested in diverse stations
4. **News Seekers** - Users looking for international news perspectives

## Core Requirements (Static)
- [x] Live radio streaming from global stations
- [x] Support for 7 languages (English, Icelandic, Greenlandic, Faroese, Swedish, Danish, Norwegian)
- [x] Real-time text translation
- [x] Station search and filtering
- [x] Favorites/saved stations
- [x] Premium purchase options
- [x] Responsive design for mobile and desktop

## Tech Stack
- **Frontend**: React 19 with Tailwind CSS, Framer Motion
- **Backend**: FastAPI with Python
- **Database**: MongoDB
- **APIs**: Radio Browser API (30k+ stations)
- **Translation**: OpenAI GPT-5.2 via Emergent LLM Key
- **Payments**: Stripe (test key available)

## What's Been Implemented
*Date: Feb 21, 2026*

### MVP Features
1. **Home Page**
   - Hero section with Nordic Stream branding
   - Featured stations grid
   - Nordic Highlights section

2. **Browse Page**
   - Search functionality
   - Country filter dropdown
   - Language filter
   - Stations grid with play controls

3. **Audio Player**
   - Play/pause controls
   - Volume slider
   - Station info display
   - Audio visualizer animation
   - Translate button

4. **Translation Modal**
   - Target language selector
   - Text input for translation
   - Real-time AI translation via OpenAI

5. **Favorites**
   - Add/remove stations
   - Persistent storage with device ID

6. **Premium Page**
   - 3 pricing tiers ($4.99, $9.99, $19.99)
   - Stripe checkout integration
   - One-time payment model

7. **Settings Page**
   - Language preference selection
   - Account status display

8. **Design System**
   - "Polar Night" Nordic theme
   - Aurora Borealis-inspired colors
   - Glassmorphism components
   - Custom fonts (Outfit, Manrope)

## API Endpoints
- `GET /api/stations/search` - Search stations
- `GET /api/stations/top` - Get top voted stations
- `GET /api/stations/nordic` - Get Nordic region stations
- `GET /api/stations/by-language/{lang}` - Filter by language
- `GET /api/stations/countries` - List countries
- `GET /api/stations/languages` - List languages
- `POST /api/translate` - Translate text
- `GET /api/settings/{device_id}` - Get user settings
- `PUT /api/settings/{device_id}` - Update settings
- `POST /api/favorites/{device_id}` - Add favorite
- `DELETE /api/favorites/{device_id}/{station_id}` - Remove favorite
- `GET /api/packages` - Get premium packages
- `POST /api/checkout/create` - Create Stripe session
- `GET /api/checkout/status/{session_id}` - Check payment

## Prioritized Backlog

### P0 - Critical (Next Session)
- None - MVP complete

### P1 - High Priority
- PayPal payment integration (backend ready, frontend integration needed)
- Mobile app wrapper (PWA support)
- Offline mode for premium users

### P2 - Medium Priority  
- TV station streaming
- User accounts with email auth
- Playlist creation
- Listening history

### P3 - Nice to Have
- Social sharing features
- Station reviews/ratings
- Podcast integration
- Voice commands

## Next Tasks
1. Add PayPal payment option to frontend
2. Implement PWA manifest for mobile installation
3. Add station voting/rating system
4. Implement news feed with auto-translation

## Testing Status
- Backend: 92.9% pass rate
- Frontend: 90% pass rate  
- Overall: 91% pass rate

---
## Update: Feb 21, 2026 (Session 2)

### New Feature: Share Station
- **Share Modal** with station preview card
- **Social Media Integration**:
  - Copy Link to clipboard
  - Twitter/X sharing
  - Facebook sharing  
  - WhatsApp sharing
  - Native share API (mobile)
- **Auto-generated share text** with emoji and station info
- **Shareable URLs** for viral distribution

---
## Update: Feb 22, 2026 (Session 3)

### Changes Implemented:

1. **Added African Countries to Station Selection**
   - Ghana (GH)
   - Nigeria (NG) 
   - Kenya (KE)
   - South Africa (ZA)
   - Featured Countries dropdown group in Browse filter
   - "African Vibes" section on Home page

2. **UI Density Improvement**
   - Reduced base font size from 16px to 14px
   - Better information density across all pages

3. **Demo Access / Free Tier Bypass**
   - Demo code: `NORDIC2026`
   - Located in Settings page
   - Grants full premium access for testing
   - Shows "Premium Member - Demo Access" when activated
   - API endpoints: `/api/demo-access` and `/api/demo-access/deactivate/{device_id}`

---
## Update: Feb 22, 2026 (Session 4)

### New Features Implemented:

1. **TV/Tube Mode Interface (Default View)**
   - Immersive full-screen streaming experience
   - Large album artwork with blurred background
   - Channel list sidebar with numbered stations
   - Skip/Previous/Next/Play controls
   - Volume slider and favorites button
   - Fullscreen toggle
   - Auto-hide controls (appear on mouse move)
   - Featured regions: Nordic + African countries

2. **Permanent Admin Access System**
   - Admin codes: `ADMIN2026`, `MASTERKEY`, `NORDIC2026`
   - Permanent premium access (never expires)
   - Admin badge displayed in TV mode
   - Cannot be deactivated via API
   - Stored in MongoDB with `is_admin: true` and `permanent_access: true`

3. **View Mode Persistence**
   - TV mode is default on first visit
   - User preference stored in localStorage
   - Toggle button to switch between TV/Standard modes

### Admin Codes Reference:
| Code | Type | Expiry |
|------|------|--------|
| ADMIN2026 | Admin | Never |
| MASTERKEY | Admin | Never |
| NORDIC2026 | Demo | Session |
