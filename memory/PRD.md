# HumLyrics - Product Requirements Document

## Original Problem Statement
Build an app that identifies humming songs, search and provide the lyrics to support the songs in any language. Possible AI chosen voice to sing along. To also provide lyrics for any songs of choice by the user. User wants all features with freemium model (minimal amount to engage users).

## Architecture

### Tech Stack
- **Frontend**: React 19, TailwindCSS, Framer Motion, Shadcn/UI
- **Backend**: FastAPI, Python
- **Database**: MongoDB
- **AI**: OpenAI GPT-5.2 (song identification, lyrics), OpenAI TTS (sing-along)
- **Auth**: Emergent Google OAuth
- **Payments**: Stripe

### Key Integrations
- emergentintegrations library for LLM, TTS, and Stripe
- Emergent Universal Key for AI services

## User Personas
1. **Music Lovers** - Want to identify songs stuck in their head
2. **Karaoke Fans** - Want lyrics with AI sing-along
3. **Multi-language Users** - Need lyrics in their preferred language

## Core Requirements (Static)
- Song identification by melody description
- Lyrics search by song name/artist
- Multi-language lyrics support (50+ languages)
- AI sing-along with 9 voice options
- User favorites and history
- Credit-based freemium monetization

## What's Been Implemented (Feb 21, 2026)

### Backend APIs
- [x] Google OAuth authentication (Emergent Auth)
- [x] Song identification via GPT-5.2
- [x] Lyrics search with language selection
- [x] AI TTS sing-along generation (9 voices)
- [x] Favorites management (add/remove/list)
- [x] Usage history tracking
- [x] Stripe checkout for credit purchases
- [x] Credit packages (Starter $0.99, Popular $3.99, Pro $9.99)
- [x] **DEV_MODE** - Developer testing mode bypassing login & payments
- [x] **Demo endpoints** - /songs/identify-demo, /songs/search-demo work without auth
- [x] **Audio transcription** - Whisper integration for humming analysis
- [x] **NEW: /songs/identify-with-alternatives** - Confidence scoring with alternatives
- [x] **NEW: Mock Data Sandbox** - USE_MOCK_DATA=true bypasses API costs entirely
- [x] **NEW: /songs/confirm-selection** - User confirms correct song for sync

### Frontend Pages
- [x] Landing page with hero section + Dev Mode banner
- [x] Dashboard with quick actions
- [x] Hum/Identify page with **microphone recording** and text description
- [x] Lyrics search page with language selector
- [x] Song details with AI sing-along player
- [x] Favorites page
- [x] History page
- [x] Pricing page with 3 packages
- [x] Payment success/failure handling
- [x] **All pages accessible in dev mode without login**
- [x] **NEW: Selection List UI** - Shows top 3-5 matches when confidence < 80%
- [x] **NEW: Confirm Selection button** - User picks correct song for sing-along sync
- [x] **NEW: Try Again button** - Resets form if none of the options are correct

### Developer Sandbox Configuration
```env
DEV_MODE=true        # Bypass login/credits requirement
USE_MOCK_DATA=true   # Use mock data, avoid API costs entirely
```

### Design System
- Electric Karaoke theme (Midnight Velvet)
- Space Grotesk / Outfit typography
- Glassmorphism cards with neon accents
- Dark mode (#05050A base)

## Prioritized Backlog

### P0 (Critical) - ✅ Done
- User authentication
- Song identification
- Lyrics search
- Credit system

### P1 (High Priority) - Future
- Audio recording for actual humming input
- Lyrics highlighting during playback
- Social sharing features
- Multiple song results

### P2 (Nice to Have) - Future
- Playlist creation
- Offline lyrics caching
- Community translations
- Artist profiles

## Next Tasks
1. Add audio recording for real humming input (Web Audio API)
2. Implement lyrics highlighting sync with TTS playback
3. Add social sharing buttons (copy link, share to Twitter)
4. Analytics dashboard for usage metrics
