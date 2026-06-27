# ᯓ★ ProjectOrigin

An augmented reality app that helps you learn Mandarin Chinese by translating the cultural objects around you — in real time, through your camera.

Point your phone at mooncakes, lanterns, dragon boat decorations, or any Chinese cultural object, and ProjectOrigin identifies it, gives you the Mandarin translation, pinyin pronunciation, and cultural context. Special items unlock 3D folklore models (Chang'e, lion dancers, dragon boats) you can rotate and explore in AR.

---

## Features

- **Live AR scanning** — tap the camera view to identify any object in frame
- **Mandarin + pinyin** — instant translation with pronunciation, read aloud via TTS
- **Cultural context** — short write-ups on the item's role in Chinese culture
- **Familiarity tracking** — rate each item (Unfamiliar / Neutral / Familiar) to adjust how much Mandarin appears in future descriptions
- **Folklore mode** — special cultural items (mooncakes, lanterns, zongzi) reveal 3D models and the legends behind them
- **VR mode** — split-screen view for Google Cardboard
- **Onboarding** — proficiency, goals, and commitment screens to personalize the experience

---

## Tech Stack

- **Expo SDK 54** with Expo Router v6 (file-based routing)
- **React Native 0.81** (New Architecture enabled)
- **NativeWind v4** for Tailwind-style styling
- **expo-camera** for live capture
- **expo-av** for TTS audio playback
- **expo-gl + expo-three** for WebGL 3D model rendering (GLB/GLTF)
- **react-native-reanimated v4** for animations
- **Google Gemini API** (via backend) for object recognition and cultural context
- **Railway** backend for `/api/scan`, `/api/tts`, and `/api/definition` endpoints

---

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo`
- iOS: Xcode + a physical device (camera required — simulator won't work)
- Android: Android Studio emulator or physical device

### Install

```bash
npm install
```

### Run (Expo Go / development build)

```bash
npx expo start
```

> **Note:** Camera and 3D model features require a **development build**, not Expo Go. See below.

### Development Build (recommended)

```bash
# iOS
npx expo run:ios

# Android
npx expo run:android
```

A development build is required because the app uses native modules (`expo-camera`, `expo-gl`, `expo-av`, `react-native-reanimated`) that aren't bundled in Expo Go.

---

## Environment

The app talks to a backend at:

```
https://identitybackend-production-ebf0.up.railway.app
```

Endpoints used:
- `POST /api/scan` — send base64 image + familiarity level, receive translation + cultural context
- `POST /api/tts` — send Mandarin text, receive base64 MP3 audio
- `POST /api/definition` — send English word, receive dictionary definition

No `.env` file needed — the URL is hardcoded in `app/(tabs)/index.tsx` and `components/TranslationOverlay.tsx`.

---

## Project Structure

```
app/
  index.tsx              # Root redirect → onboarding
  _layout.tsx            # Root layout (theme, splash screen)
  (onboarding)/          # Welcome, proficiency, goals, commitment screens
  (tabs)/
    index.tsx            # Main camera + AR screen
    explore.tsx          # Explore tab (placeholder)
components/
  GlOverlay.tsx          # WebGL 3D model renderer (expo-three)
  TranslationOverlay.tsx # Translation card + familiarity buttons + folklore
  WelcomeOverlay.tsx     # First-run camera overlay with Sunny mascot
  SunnyChat.tsx          # AI chat with the Sunny mascot
constants/
  theme.ts               # Color palette
services/
  userPreferences.ts     # AsyncStorage-backed user prefs (proficiency, goals)
  srs.ts                 # Spaced repetition system for vocabulary
  analytics.ts           # Usage tracking
objects/                 # GLB/GLTF 3D model files + textures
assets/images/           # Icons, mascot images, button images
```

---

## Notes

- After any change to `babel.config.js` or `app.json`, clear the Metro cache: `npx expo start --clear`
- 3D models are in `objects/` — add new `.glb` files there and reference them in `(tabs)/index.tsx` under `FOLKLORE_CONTENT`
- Familiarity level resets to 0 on each app launch (intentional — session-based immersion ramp-up)
